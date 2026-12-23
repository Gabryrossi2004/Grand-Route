"use server";

import { revalidatePath } from "next/cache";
import { serverErr } from "@/lib/i18n/serverErrors";
import { detailFields } from "@/lib/activityTypes";
import { romeToday } from "@/lib/destinationInfo";
import { fetchAll } from "@/lib/fetchAll";
import { EMAIL_RE, nameKey } from "@/lib/import/clients";
import { isoIfReal, norm } from "@/lib/import/table";
import { addDays, countriesIn, MAX_TRIP_DAYS, MAX_TRIPS, type ImportTrip } from "@/lib/import/trips";
import { DAY_BLOCK_TITLE } from "@/lib/itineraryMode";
import { sanitizeHtml } from "@/lib/sanitize";
import { generatePublicSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

// Importazione dei viaggi da file. Il browser legge il file; qui si ricontrolla tutto prima di salvare.

const MAX_PER_CALL = 25;
const UUID = /^[0-9a-f-]{36}$/i;
type Db = Awaited<ReturnType<typeof createClient>>;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null);
const day = (v: unknown) => {
  const m = typeof v === "string" ? v.match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  return m ? isoIfReal(Number(m[1]), Number(m[2]), Number(m[3])) : null;
};
const mail = (v: unknown) => {
  const e = text(v, 200)?.toLowerCase();
  return e && EMAIL_RE.test(e) ? e : null;
};

export type TripCheckInput = { title: string; start: string | null; client: string | null; email: string | null };
export type TripClient = { kind: "none" | "new" | "many" } | { kind: "known"; id: string; name: string; account: boolean };
export type TripCheck = { client: TripClient; duplicate: "saved" | "file" | null };

type KnownClient = { id: string; full_name: string; email: string | null; user_id: string | null };

/** Trova il cliente per nome; tra omonimi decide l'email. Nel dubbio non sceglie. */
async function clientFinder(supabase: Db, companyId: string) {
  const known = await fetchAll<KnownClient>((from, to) => supabase.from("clients").select("id, full_name, email, user_id").eq("owner_id", companyId).order("id").range(from, to));
  const byName = new Map<string, KnownClient[]>();
  for (const k of known) byName.set(nameKey(k.full_name), [...(byName.get(nameKey(k.full_name)) ?? []), k]);
  return (name: string | null, email: string | null): TripClient => {
    if (!name) {
      const same = email ? known.filter((k) => k.email?.trim().toLowerCase() === email) : [];
      return same.length === 1 ? { kind: "known", id: same[0].id, name: same[0].full_name, account: Boolean(same[0].user_id) } : { kind: "none" };
    }
    const all = byName.get(nameKey(name)) ?? [];
    const exact = email ? all.filter((k) => k.email?.trim().toLowerCase() === email) : [];
    const hit = exact.length === 1 ? exact[0] : all.length === 1 ? all[0] : null;
    return hit ? { kind: "known", id: hit.id, name: hit.full_name, account: Boolean(hit.user_id) } : { kind: all.length ? "many" : "new" };
  };
}

/** Per ogni viaggio del file: di quale cliente è e se c'è già. */
export async function checkTripRows(rows: TripCheckInput[]): Promise<{ checks: TripCheck[] } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(rows) || rows.length > MAX_TRIPS) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  const supabase = await createClient();
  try {
    const [find, saved] = await Promise.all([
      clientFinder(supabase, team.companyId),
      fetchAll<{ title: string; start_date: string | null; client_id: string | null }>((from, to) =>
        supabase.from("trips").select("title, start_date, client_id").eq("owner_id", team.companyId).order("id").range(from, to),
      ),
    ]);
    // stesso titolo e partenza con clienti diversi: è un tour con più famiglie, non un doppione
    const byTitle = new Map<string, (string | null)[]>();
    const byClient = new Set<string>();
    for (const s of saved) {
      const key = `${s.start_date}|${norm(s.title)}`;
      byTitle.set(key, [...(byTitle.get(key) ?? []), s.client_id]);
      if (s.start_date && s.client_id) byClient.add(`${s.start_date}|${s.client_id}`);
    }
    const inFile = new Set<string>();
    const checks = rows.map((r): TripCheck => {
      const title = text(r?.title, 200) ?? "";
      const start = day(r?.start);
      const name = text(r?.client, 200);
      const client = find(name, mail(r?.email));
      const who = client.kind === "known" ? client.id : null;
      const key = `${start}|${norm(title)}`;
      const row = `${key}|${who ?? (name ? nameKey(name) : "")}`;
      const unsure = client.kind === "none" || client.kind === "many";
      const same = (byTitle.get(key) ?? []).some((c) => unsure || c === null || c === who) || Boolean(start && who && byClient.has(`${start}|${who}`));
      const duplicate = same ? "saved" : inFile.has(row) ? "file" : null;
      inFile.add(row);
      return { client, duplicate };
    });
    return { checks };
  } catch (error) {
    console.error("[importa] controllo viaggi", error);
    return { error: await serverErr("Non sono riuscito a leggere i tuoi viaggi. Riprova.") };
  }
}

/** Crea in rubrica i clienti che mancano (uno solo per nome ed email) e dice a quale scheda va ogni nome. */
export async function createTripClients(rows: { name: string; email: string | null }[]): Promise<{ found: (string | null)[]; created: string[] } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(rows) || rows.length > MAX_TRIPS) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  const supabase = await createClient();
  const created: string[] = [];
  try {
    const find = await clientFinder(supabase, team.companyId);
    const fresh = new Map<string, { full_name: string; email: string | null }>();
    for (const r of rows) {
      const name = text(r?.name, 200);
      if (!name || find(name, mail(r.email)).kind !== "new") continue;
      const now = fresh.get(nameKey(name));
      if (!now) fresh.set(nameKey(name), { full_name: name, email: mail(r.email) });
      else now.email ??= mail(r.email);
    }
    const list = [...fresh.values()];
    for (let i = 0; i < list.length; i += 200) {
      const { data, error } = await supabase.from("clients").insert(list.slice(i, i + 200).map((c) => ({ ...c, owner_id: team.companyId }))).select("id");
      if (error) throw new Error(error.message);
      created.push(...(data ?? []).map((d) => d.id as string));
    }
    const again = await clientFinder(supabase, team.companyId);
    return {
      created,
      found: rows.map((r) => {
        const c = again(text(r?.name, 200), mail(r?.email));
        return c.kind === "known" ? c.id : null;
      }),
    };
  } catch (error) {
    console.error("[importa] clienti dei viaggi", error);
    // niente resti a metà: senza i viaggi queste schede non servono
    if (created.length) await supabase.from("clients").delete().eq("owner_id", team.companyId).in("id", created.slice(0, 200));
    return { error: await serverErr("Non è stato possibile salvare i clienti. Riprova.") };
  }
}

function activityRows(trip: ImportTrip, index: number) {
  const d = trip.days[index];
  if (!d) return [];
  if (trip.mode === "days") {
    const html = sanitizeHtml(String(d.html ?? "").slice(0, 40_000));
    return html.trim() ? [{ title: DAY_BLOCK_TITLE, start_time: null, description: html, location: null, activity_type: "attivita", details: {}, activity_order: 0 }] : [];
  }
  return (Array.isArray(d.activities) ? d.activities : []).slice(0, 100).flatMap((a, order) => {
    const type = a?.type in detailFields ? a.type : "attivita";
    const title = text(a?.title, 200);
    if (!title) return [];
    const allowed = new Set(detailFields[type].map((f) => f.key));
    const details = Object.fromEntries(Object.entries(a.details ?? {}).flatMap(([k, v]) => (allowed.has(k) && text(v, 300) ? [[k, text(v, 300)!]] : [])));
    return [{ title, start_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(a.time ?? "") ? a.time : null, description: text(a.description, 10_000), location: text(a.location, 200), activity_type: type, details, activity_order: order }];
  });
}

/** Salva un gruppo di viaggi con giorni e attività. Restano privati: niente pubblicazione, niente messaggi ai clienti. */
export async function importTripRows(rows: { trip: ImportTrip; clientId: string | null }[]): Promise<{ ids: string[] } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(rows) || rows.length > MAX_PER_CALL) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  const supabase = await createClient();
  const ids: string[] = [];
  try {
    const wanted = [...new Set(rows.flatMap((r) => (r?.clientId && UUID.test(r.clientId) ? [r.clientId] : [])))];
    const mine = new Set<string>();
    if (wanted.length) {
      const { data, error } = await supabase.from("clients").select("id").eq("owner_id", team.companyId).in("id", wanted);
      if (error) throw new Error(error.message);
      for (const c of data ?? []) mine.add(c.id as string);
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const assigned = user && (team.isMember || team.accountMode === "azienda") ? user.id : null;
    const today = romeToday();

    const list = rows.flatMap(({ trip, clientId }) => {
      const title = text(trip?.title, 200);
      if (!title || !Array.isArray(trip.days)) return [];
      const start = day(trip.start);
      let end = day(trip.end);
      if (!start || (end && end < start)) end = null;
      const length = Math.min(MAX_TRIP_DAYS, Math.max(trip.days.length, start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1 : 0));
      if (start && length && !end) end = addDays(start, length - 1);
      const price = typeof trip.price === "number" && trip.price > 0 && trip.price < 10_000_000 ? trip.price : null;
      const destination = text(trip.destination, 200);
      return [
        {
          trip,
          start,
          length,
          row: {
            id: crypto.randomUUID(),
            owner_id: team.companyId,
            title,
            destination,
            start_date: start,
            end_date: end,
            client_id: clientId && mine.has(clientId) ? clientId : null,
            public_slug: generatePublicSlug(),
            itinerary_mode: trip.mode === "days" ? "days" : "activities",
            // un viaggio già concluso non aspetta più l'itinerario definitivo
            itinerary_stage: end && end < today ? "finale" : "preliminare",
            price_mode: price ? "lordo" : "nessuno",
            price_amount: price,
            rate_includes: text(trip.includes, 8000),
            rate_excludes: text(trip.excludes, 8000),
            ai_notes: text(trip.notes, 20_000),
            ...(assigned ? { assigned_to: assigned } : {}),
          },
        },
      ];
    });
    if (list.length === 0) return { ids };

    const { error: tripError } = await supabase.from("trips").insert(list.map((l) => l.row));
    if (tripError) throw new Error(tripError.message);
    ids.push(...list.map((l) => l.row.id));

    const days: Record<string, unknown>[] = [];
    const activities: Record<string, unknown>[] = [];
    for (const { trip, start, length, row } of list)
      for (let i = 0; i < length; i++) {
        const id = crypto.randomUUID();
        days.push({ id, trip_id: row.id, day_order: i, day_date: start ? addDays(start, i) : null, title: text(trip.days[i]?.title, 200) });
        activities.push(...activityRows(trip, i).map((a) => ({ ...a, trip_day_id: id })));
      }
    for (const [table, all] of [["trip_days", days], ["activities", activities]] as const)
      for (let i = 0; i < all.length; i += 500) {
        const { error } = await supabase.from(table).insert(all.slice(i, i + 500));
        if (error) throw new Error(`${table}: ${error.message}`);
      }
    // paesi per mappamondo e statistiche: se le attività non hanno un luogo basta il nome scritto nella destinazione
    // (gli altri si ricavano dai luoghi, come sempre, alla prima apertura del mappamondo)
    const byCountry = new Map<string, { codes: string[]; ids: string[] }>();
    for (const { trip, row } of list) {
      const codes = countriesIn(row.destination ?? "");
      if (codes.length === 0 || (trip.mode !== "days" && trip.days.some((d) => d.activities?.some((a) => a.location)))) continue;
      const group = byCountry.get(codes.join()) ?? { codes, ids: [] };
      group.ids.push(row.id);
      byCountry.set(codes.join(), group);
    }
    await Promise.all([...byCountry.values()].map((g) => supabase.from("trips").update({ auto_countries: g.codes }).in("id", g.ids)));
    return { ids };
  } catch (error) {
    console.error("[importa] salvataggio viaggi", error);
    // il gruppo si salva tutto o per niente, così riprovando non nascono doppioni
    if (ids.length) await supabase.from("trips").delete().eq("owner_id", team.companyId).in("id", ids);
    return { error: await serverErr("Non è stato possibile salvare i viaggi. Riprova.") };
  }
}

export async function refreshTrips() {
  revalidatePath("/dashboard/trips");
  revalidatePath("/dashboard/clients");
}

/** Annulla l'importazione appena fatta: toglie solo viaggi creati nelle ultime ore. */
export async function undoTripImport(ids: string[]): Promise<{ removed: number } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  const valid = (Array.isArray(ids) ? ids : []).filter((i) => UUID.test(i)).slice(0, MAX_TRIPS);
  const supabase = await createClient();
  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
  let removed = 0;
  for (let i = 0; i < valid.length; i += 50) {
    const { count, error } = await supabase
      .from("trips")
      .delete({ count: "exact" })
      .eq("owner_id", team.companyId)
      .gte("created_at", since)
      .in("id", valid.slice(i, i + 50));
    if (error) {
      console.error("[importa] annullamento viaggi", error.message);
      return { error: await serverErr("Non è stato possibile annullare tutto. Riprova.") };
    }
    removed += count ?? 0;
  }
  revalidatePath("/dashboard/trips");
  return { removed };
}
