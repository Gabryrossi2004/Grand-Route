"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { loadAiRules } from "@/lib/aiRulesServer";
import { reserveAiCall } from "@/lib/aiQuota";
import { activityTypes } from "@/lib/activityTypes";
import { DAY_BLOCK_TITLE, parseMode } from "@/lib/itineraryMode";
import { SuggestionSchema, buildChecklist, describeActivities, photoQueries, pickBestPhotos, suggestForDay, type DescribeInput, type PhotoPickInput, type PhotoQueryInput, type Suggestion } from "@/lib/tripToolsAi";
import { candidatePhotos, hasUnsplash, libraryPhotos, photoFinder, placeKey, supabasePhotoCache, trackUnsplash, unsplashLimited, type FoundPhoto, type LibraryPhoto } from "@/lib/activityPhotoSearch";
import { companyIdOf } from "@/lib/team";
import { MAX_HOTEL_RULES_CHARS, MAX_STAYS, placesForStays, searchHotels, textKey, type HotelOptionFound, type HotelStayInput } from "@/lib/hotelSuggestAi";
import { createHash } from "node:crypto";
import { HotelPrefsSchema, type HotelPrefs } from "@/lib/hotelPrefs";
import { findArchivedDescriptions, libraryCandidates, type ArchiveCandidate, type ArchiveSource } from "@/lib/descriptionArchive";
import { librarySheet } from "@/lib/countrySheetLibrary";
import { getProLang } from "@/lib/i18n/server";
import { buildRuleChecklist } from "@/lib/tripChecklist";
import { romeToday } from "@/lib/destinationInfo";

type Act = {
  id: string;
  trip_day_id: string;
  start_time: string | null;
  activity_type: string;
  title: string;
  description: string | null;
  location: string | null;
  activity_order: number;
};
type DayRow = { id: string; day_date: string | null; title: string | null; activities: (Act & { activity_photos?: { id: string; file_path: string }[] })[] };

const strip = (html: string | null) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

async function load(tripId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") } as const;
  const companyId = await companyIdOf(user.id);
  const { data: trip } = await supabase.from("trips").select("*").eq("id", tripId).eq("owner_id", companyId).maybeSingle();
  if (!trip) return { error: await serverErr("Viaggio non trovato.") } as const;
  const { data: days } = await supabase
    .from("trip_days")
    .select("id, day_date, day_order, title, activities(id, trip_day_id, start_time, activity_type, title, description, location, activity_order, activity_photos(id, file_path))")
    .eq("trip_id", tripId)
    .order("day_order", { ascending: true });
  return { supabase, user, trip, days: (days ?? []) as unknown as DayRow[] };
}

async function loadStyle(supabase: Awaited<ReturnType<typeof createClient>>, styleId: string | null | undefined) {
  if (!styleId || !/^[0-9a-f-]{36}$/i.test(styleId)) return null;
  const { data } = await supabase.from("prompt_styles").select("prompt_text").eq("id", styleId).maybeSingle();
  return (data?.prompt_text as string | undefined) ?? null;
}

const WEEKDAYS = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
// «2027-02-18» → «giovedì 18/02/2027»: il giorno della settimana lo calcoliamo noi, l'AI non deve indovinarlo
function withWeekday(date: string | null) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const [y, m, d] = date.split("-");
  return `${WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]} ${d}/${m}/${y}`;
}

// Riassunto compatto del viaggio, dato in pasto all'AI
function summarize(trip: { title: string; destination: string | null; start_date: string | null; end_date: string | null }, days: DayRow[]) {
  const lines = days.map((d, i) => {
    const acts = [...d.activities]
      .sort((a, b) => a.activity_order - b.activity_order)
      .map((a) => (a.title === DAY_BLOCK_TITLE ? strip(a.description).slice(0, 300) : `${a.start_time ? a.start_time.slice(0, 5) + " " : ""}${a.title} (${a.activity_type})`))
      .join("; ");
    return `Giorno ${i + 1}${d.day_date ? ` (${withWeekday(d.day_date)})` : ""}${d.title ? ` — ${d.title}` : ""}: ${acts || "vuoto"}`;
  });
  return `VIAGGIO: ${trip.title}${trip.destination ? ` · ${trip.destination}` : ""}${trip.start_date ? ` · dal ${withWeekday(trip.start_date)}` : ""}${trip.end_date ? ` al ${withWeekday(trip.end_date)}` : ""} · ${days.length} giorni\n${lines.join("\n")}`;
}

// Chi viaggia e cosa ha chiesto: quello che l'agenzia ha già scritto nel viaggio
async function travellerContext(
  supabase: Awaited<ReturnType<typeof createClient>>,
  trip: { id: string; client_request_notes?: string | null; ai_notes?: string | null },
) {
  const { count } = await supabase.from("trip_people").select("id", { count: "exact", head: true }).eq("trip_id", trip.id);
  const parts = [
    count ? `Numero di viaggiatori indicato: ${count}` : "",
    trip.client_request_notes ? `Richiesta del cliente: ${strip(trip.client_request_notes).slice(0, 1500)}` : "",
    trip.ai_notes ? `Note dell'agenzia per Zefiro: ${strip(trip.ai_notes).slice(0, 1500)}` : "",
  ].filter(Boolean);
  return parts.length ? parts.join("\n") : "(nessuna informazione sui viaggiatori: proponi cose adatte a un pubblico ampio)";
}

// ── Completa le descrizioni ─────────────────────────────────────────────

// source: da dove viene la descrizione — "ai" se l'ha scritta Zefiro, altrimenti l'archivio (gratis)
export type DescribeProposal = { id: string; day: number; title: string; description: string; source: ArchiveSource | "ai" };

// Descrizioni già scritte che si possono riusare: Libreria attività dell'agenzia, altri viaggi
// dell'agenzia (i più recenti), luoghi ed esperienze della Libreria paesi dei paesi del viaggio.
async function archiveCandidates(
  supabase: Awaited<ReturnType<typeof createClient>>,
  companyId: string,
  tripId: string,
  countries: string[],
): Promise<ArchiveCandidate[]> {
  const [templates, past] = await Promise.all([
    supabase.from("activity_templates").select("title, location, activity_type, description").eq("owner_id", companyId).not("description", "is", null).limit(1000),
    supabase
      .from("activities")
      .select("title, location, activity_type, description, trip_days!inner(trip_id, trips!inner(owner_id))")
      .eq("trip_days.trips.owner_id", companyId)
      .neq("trip_days.trip_id", tripId)
      .not("description", "is", null)
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);
  type Row = { title: string; location: string | null; activity_type: string; description: string | null };
  const out: ArchiveCandidate[] = [];
  for (const r of (templates.data ?? []) as Row[]) out.push({ title: r.title, location: r.location, type: r.activity_type, description: r.description ?? "", source: "modello" });
  for (const r of (past.data ?? []) as unknown as Row[]) out.push({ title: r.title, location: r.location, type: r.activity_type, description: r.description ?? "", source: "agenzia" });
  if (past.error) console.error("[archiveCandidates]", past.error.message);
  const lang = await getProLang();
  const sheets = [...new Set(countries)].map((c) => librarySheet(c, lang === "en" ? "en" : "it")?.content).filter((c) => !!c);
  out.push(...libraryCandidates(sheets as Parameters<typeof libraryCandidates>[0]));
  return out;
}

export async function proposeDescriptions(tripId: string, styleId?: string | null): Promise<{ error: string } | { items: DescribeProposal[]; capped: boolean; aiError?: string }> {
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, user, trip, days } = loaded;
  if (parseMode(trip.itinerary_mode) === "days") return { error: await serverErr("Nel viaggio per giornata intera il programma è un unico blocco di testo: qui non ci sono descrizioni singole.") };

  const missing: (DescribeInput & { order: number })[] = [];
  days.forEach((d, i) =>
    [...d.activities]
      .sort((a, b) => a.activity_order - b.activity_order)
      .forEach((a) => {
        if (strip(a.description).length < 3) missing.push({ id: a.id, day: i + 1, type: a.activity_type, title: a.title, location: a.location, time: a.start_time?.slice(0, 5) ?? null, order: a.activity_order });
      }),
  );
  if (missing.length === 0) return { error: await serverErr("Tutte le attività hanno già una descrizione.") };

  // 1) Archivio, gratis: descrizioni già scritte per la stessa attività
  const countries = [...((trip.countries as string[] | null) ?? []), ...((trip.auto_countries as string[] | null) ?? [])];
  let archived = new Map<string, { description: string; source: ArchiveSource }>();
  try {
    archived = findArchivedDescriptions(missing, await archiveCandidates(supabase, await companyIdOf(user.id), tripId, countries));
  } catch (error) {
    console.error("[proposeDescriptions archive]", (error as Error).message);
  }
  const fromArchive: DescribeProposal[] = missing
    .filter((m) => archived.has(m.id))
    .map((m) => ({ id: m.id, day: m.day, title: m.title, description: archived.get(m.id)!.description, source: archived.get(m.id)!.source }));

  // 2) Solo le attività rimaste vanno all'AI
  const rest = missing.filter((m) => !archived.has(m.id));
  const capped = rest.length > 60;
  const batch = rest.slice(0, 60);
  if (batch.length === 0) return { items: fromArchive, capped: false };

  const quota = await reserveAiCall("itinerary");
  if (!quota.ok) return fromArchive.length ? { items: fromArchive, capped: false, aiError: await serverErr(quota.error) } : { error: await serverErr(quota.error) };
  const rules = await loadAiRules();
  const styleInstructions = await loadStyle(supabase, styleId);

  try {
    // Blocchi da 30 attività, in parallelo
    const chunks: (typeof batch)[] = [];
    for (let i = 0; i < batch.length; i += 30) chunks.push(batch.slice(i, i + 30));
    const results = await Promise.all(
      chunks.map((chunk) =>
        describeActivities({
          tripTitle: trip.title,
          destination: trip.destination,
          items: chunk.map(({ order: _order, ...rest }) => rest),
          rulesBlock: rules.text,
          styleInstructions,
        }),
      ),
    );
    const byId = new Map(batch.map((m) => [m.id, m]));
    const fromAi: DescribeProposal[] = [];
    for (const r of results.flat()) {
      const m = byId.get(r.id);
      const text = r.description.trim();
      if (m && text) fromAi.push({ id: m.id, day: m.day, title: m.title, description: text.slice(0, 600), source: "ai" });
    }
    const items = sortByPlace(missing, [...fromArchive, ...fromAi]);
    if (items.length === 0) return { error: await serverErr("Non ho trovato nulla di utile da scrivere. Aggiungi qualche dettaglio ai titoli e riprova.") };
    return { items, capped };
  } catch (error) {
    console.error("[proposeDescriptions]", (error as Error).message);
    if (fromArchive.length) return { items: fromArchive, capped: false, aiError: await serverErr("Non è stato possibile scrivere le descrizioni. Riprova tra poco.") };
    return { error: await serverErr("Non è stato possibile scrivere le descrizioni. Riprova tra poco.") };
  }
}

// Le proposte nell'ordine del programma (giorno, poi posizione nel giorno)
function sortByPlace(order: { id: string }[], items: DescribeProposal[]) {
  const pos = new Map(order.map((m, i) => [m.id, i]));
  return [...items].sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
}

export async function applyDescriptions(tripId: string, items: { id: string; description: string }[]): Promise<{ ok: true; applied: number } | { error: string }> {
  const parsed = z.array(z.object({ id: z.string().uuid(), description: z.string().min(1).max(1000) })).min(1).max(80).safeParse(items);
  if (!parsed.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, days } = loaded;

  const current = new Map<string, Act>();
  days.forEach((d) => d.activities.forEach((a) => current.set(a.id, a)));
  let applied = 0;
  for (const item of parsed.data) {
    const act = current.get(item.id);
    // Solo attività di questo viaggio che sono ancora senza descrizione
    if (!act || strip(act.description).length >= 3) continue;
    const { error } = await supabase.from("activities").update({ description: item.description }).eq("id", act.id);
    if (!error) applied++;
  }
  revalidatePath(`/dashboard/trips/${tripId}`);
  return applied > 0 ? { ok: true, applied } : { error: await serverErr("Non è stato possibile salvare le descrizioni.") };
}

// ── Checklist ───────────────────────────────────────────────────────────

export async function proposeChecklist(tripId: string): Promise<{ error: string } | { items: string[] }> {
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, trip, days } = loaded;
  if (days.every((d) => d.activities.length === 0)) return { error: await serverErr("L'itinerario è ancora vuoto: scrivi prima qualche giorno, poi preparo la checklist.") };

  const [{ data: existingRows }, { data: details }, { data: services }, { data: payments }, lang] = await Promise.all([
    supabase.from("trip_checklist_items").select("label").eq("trip_id", tripId),
    supabase.from("activities").select("id, details, trip_days!inner(trip_id)").eq("trip_days.trip_id", tripId),
    supabase.from("trip_services").select("activity_id, status").eq("trip_id", tripId),
    supabase.from("trip_payments").select("direction, amount, due_date, paid_date").eq("trip_id", tripId),
    getProLang(),
  ]);
  const detailsOf = new Map((details ?? []).map((a) => [String(a.id), a.details as Record<string, unknown> | null]));
  // Confermata solo se tutti i servizi collegati (non cancellati) lo sono
  const statuses = new Map<string, string[]>();
  for (const s of services ?? []) if (s.activity_id && s.status !== "cancellato") statuses.set(s.activity_id, [...(statuses.get(s.activity_id) ?? []), String(s.status)]);

  const items = buildRuleChecklist({
    days: days.map((d) => ({
      day_date: d.day_date,
      activities: [...d.activities]
        .sort((a, b) => a.activity_order - b.activity_order)
        .map((a) => ({ ...a, details: detailsOf.get(a.id) ?? null, confirmed: statuses.get(a.id)?.every((s) => s === "confermato") ?? false })),
    })),
    payments: (payments ?? []).map((p) => ({ direction: String(p.direction), amount: Number(p.amount) || 0, due_date: p.due_date, paid_date: p.paid_date })),
    countries: [...((trip.countries as string[] | null) ?? []), ...((trip.auto_countries as string[] | null) ?? [])],
    startDate: trip.start_date,
    today: romeToday(),
    existing: (existingRows ?? []).map((r) => String(r.label)),
    lang,
  });
  return { items };
}

/** Altre idee per la checklist scritte dall'AI, solo se l'agente le chiede. «current»: le voci già proposte. */
export async function proposeMoreChecklist(tripId: string, current: string[]): Promise<{ error: string } | { items: string[] }> {
  const shown = z.array(z.string().max(300)).max(100).safeParse(current);
  if (!shown.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, trip, days } = loaded;
  const { data: existingRows } = await supabase.from("trip_checklist_items").select("label").eq("trip_id", tripId);
  const existing = [...(existingRows ?? []).map((r) => String(r.label)), ...shown.data];

  const quota = await reserveAiCall("itinerary");
  if (!quota.ok) return { error: await serverErr(quota.error) };
  const rules = await loadAiRules();
  try {
    const items = await buildChecklist({ summary: summarize(trip, days), existing, rulesBlock: rules.text });
    const seen = new Set(existing.map((e) => e.toLowerCase().trim()));
    const fresh = items.map((i) => i.trim()).filter((i) => i && !seen.has(i.toLowerCase()));
    if (fresh.length === 0) return { error: await serverErr("La checklist è già completa: non ho altro da aggiungere.") };
    return { items: fresh };
  } catch (error) {
    console.error("[proposeMoreChecklist]", (error as Error).message);
    return { error: await serverErr("Non è stato possibile preparare la checklist. Riprova tra poco.") };
  }
}

export async function applyChecklist(tripId: string, labels: string[]): Promise<{ ok: true; added: number } | { error: string }> {
  const parsed = z.array(z.string().trim().min(1).max(200)).min(1).max(80).safeParse(labels);
  if (!parsed.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase } = loaded;

  const { data: existing } = await supabase.from("trip_checklist_items").select("label, item_order").eq("trip_id", tripId);
  const seen = new Set((existing ?? []).map((r) => String(r.label).toLowerCase().trim()));
  let order = Math.max(-1, ...(existing ?? []).map((r) => Number(r.item_order) || 0)) + 1;
  const rows = parsed.data.filter((l) => !seen.has(l.toLowerCase())).map((label) => ({ trip_id: tripId, label, item_order: order++ }));
  if (rows.length === 0) return { error: await serverErr("Queste voci sono già nella checklist.") };
  const { error } = await supabase.from("trip_checklist_items").insert(rows);
  if (error) return { error: await serverErr("Non è stato possibile aggiungere le voci.") };
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true, added: rows.length };
}

// ── Suggerisci attività ─────────────────────────────────────────────────

export async function proposeSuggestions(tripId: string, dayId: string, preference: string, styleId?: string | null): Promise<{ error: string } | { suggestions: Suggestion[] }> {
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, trip, days } = loaded;
  const index = days.findIndex((d) => d.id === dayId);
  if (index < 0) return { error: await serverErr("Giorno non trovato.") };
  const day = days[index];

  const quota = await reserveAiCall("itinerary");
  if (!quota.ok) return { error: await serverErr(quota.error) };
  const rules = await loadAiRules();
  const styleInstructions = await loadStyle(supabase, styleId);
  const dayContent = [...day.activities]
    .sort((a, b) => a.activity_order - b.activity_order)
    .map((a) => (a.title === DAY_BLOCK_TITLE ? strip(a.description) : `${a.start_time ? a.start_time.slice(0, 5) + " " : ""}${a.title}${a.location ? ` (${a.location})` : ""}`))
    .join("\n");
  try {
    const suggestions = await suggestForDay({
      summary: summarize(trip, days),
      travellers: await travellerContext(supabase, trip),
      dayN: index + 1,
      dayDate: withWeekday(day.day_date),
      dayContent,
      preference: String(preference ?? "").trim().slice(0, 500),
      rulesBlock: rules.text,
      styleInstructions,
    });
    if (suggestions.length === 0) return { error: await serverErr("Non ho idee da proporre. Prova a dare una preferenza.") };
    return { suggestions };
  } catch (error) {
    console.error("[proposeSuggestions]", (error as Error).message);
    return { error: await serverErr("Non è stato possibile preparare i suggerimenti. Riprova tra poco.") };
  }
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function applySuggestions(tripId: string, dayId: string, suggestions: Suggestion[]): Promise<{ ok: true; added: number } | { error: string }> {
  const parsed = z.array(SuggestionSchema).min(1).max(5).safeParse(suggestions);
  if (!parsed.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, trip, days } = loaded;
  const day = days.find((d) => d.id === dayId);
  if (!day) return { error: await serverErr("Giorno non trovato.") };

  const time = (v: string | null) => (v && /^\d{1,2}:\d{2}$/.test(v.trim()) ? v.trim() : null);

  if (parseMode(trip.itinerary_mode) === "days") {
    // Giornata intera: le idee diventano righe dell'elenco del blocco
    const items = parsed.data
      .map((s) => `<li>${s.start_time && time(s.start_time) ? `<strong>${esc(time(s.start_time)!)}</strong> ` : ""}<strong>${esc(s.title)}</strong>${s.location ? ` <em>(${esc(s.location)})</em>` : ""} — ${esc(s.description)}</li>`)
      .join("");
    const first = [...day.activities].sort((a, b) => a.activity_order - b.activity_order)[0];
    if (first) {
      const html = first.description ?? "";
      const next = /<\/ul>\s*$/i.test(html) ? html.replace(/<\/ul>\s*$/i, `${items}</ul>`) : `${html}<ul>${items}</ul>`;
      const { error } = await supabase.from("activities").update({ description: next }).eq("id", first.id);
      if (error) return { error: await serverErr("Non è stato possibile aggiungere le attività.") };
    } else {
      const { error } = await supabase.from("activities").insert({ trip_day_id: dayId, title: DAY_BLOCK_TITLE, activity_type: "attivita", description: `<ul>${items}</ul>`, details: {}, activity_order: 0 });
      if (error) return { error: await serverErr("Non è stato possibile aggiungere le attività.") };
    }
  } else {
    let order = Math.max(-1, ...day.activities.map((a) => a.activity_order)) + 1;
    const rows = parsed.data
      .filter((s) => s.activity_type in activityTypes)
      .map((s) => ({
        trip_day_id: dayId,
        title: s.title.slice(0, 200),
        activity_type: s.activity_type,
        start_time: time(s.start_time),
        description: s.description.slice(0, 1000),
        location: s.location?.slice(0, 200) ?? null,
        details: {},
        activity_order: order++,
      }));
    const { error } = await supabase.from("activities").insert(rows);
    if (error) return { error: await serverErr("Non è stato possibile aggiungere le attività.") };
  }
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true, added: parsed.data.length };
}

// ── Foto delle attività ─────────────────────────────────────────────────

const EXTERNAL = /^(wikimedia|pexels|unsplash):/;

// places: i posti cercati per l'attività, sotto cui le foto tenute entrano nell'archivio Grand Route
export type PhotoProposal = { id: string; day: number; title: string; type: string; photos: FoundPhoto[]; places: string[] };
const MAX_PHOTO_ACTIVITIES = 20;

// Zefiro sceglie cosa cercare per ogni attività senza foto, poi si cercano 4 foto grandi su Wikimedia Commons.
// Non salva nulla: l'agente sceglie quali tenere.
export async function proposeActivityPhotos(tripId: string, redo = false): Promise<{ error: string } | { items: PhotoProposal[]; remaining: number; limited: boolean }> {
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, trip, days } = loaded;

  const todo: (PhotoQueryInput & { order: number })[] = [];
  days.forEach((d, i) =>
    [...d.activities]
      .sort((a, b) => a.activity_order - b.activity_order)
      .forEach((a) => {
        const photos = a.activity_photos ?? [];
        // «rifai»: anche le attività che hanno solo foto messe da Zefiro (quelle caricate dall'agenzia non si toccano)
        if (photos.length > 0 && !(redo && photos.every((p) => EXTERNAL.test(p.file_path)))) return;
        // giornata intera: il programma del giorno è nel testo del blocco
        const block = a.title === DAY_BLOCK_TITLE;
        todo.push({
          id: a.id,
          day: i + 1,
          type: a.activity_type,
          title: block ? d.title || `Giorno ${i + 1}` : a.title,
          location: block ? strip(a.description).slice(0, 300) : a.location,
          dayTitle: d.title,
          order: a.activity_order,
        });
      }),
  );
  if (todo.length === 0) return { error: await serverErr("Tutte le attività hanno già delle foto.") };
  const batch = todo.slice(0, MAX_PHOTO_ACTIVITIES);

  const quota = await reserveAiCall("itinerary");
  if (!quota.ok) return { error: await serverErr(quota.error) };
  try {
    const queries = await photoQueries({ tripTitle: trip.title, destination: trip.destination, items: batch.map(({ order: _o, ...rest }) => rest) });
    const byId = new Map(queries.map((q) => [q.id, q.queries.map((x) => x.trim()).filter(Boolean)]));
    // il titolo del viaggio («Thailandia 2027») non è una buona ricerca: solo la destinazione
    const fallback = [trip.destination].filter((x): x is string => Boolean(x && x.trim()));
    // le ricerche su Unsplash già fatte dall'agenzia negli ultimi 7 giorni non consumano il limite orario
    const find = photoFinder(supabasePhotoCache(supabase));
    const used = new Set<string>();

    // 0. l'archivio Grand Route: foto già tenute da un agente per gli stessi posti (gratis: niente Unsplash)
    const placesOf = new Map(batch.map((a) => [a.id, [...new Set((byId.get(a.id) ?? []).map(placeKey).filter(Boolean))]]));
    const library = await libraryPhotos(supabase, [...placesOf.values()].flat());
    const libraryFor = (id: string): LibraryPhoto[] => {
      const seen = new Set<string>();
      // dal posto più preciso al più generale, poi dalle più scelte
      return (placesOf.get(id) ?? []).flatMap((k) => library.filter((p) => p.place === k)).filter((p) => !used.has(p.file) && !seen.has(p.file) && seen.add(p.file));
    };
    // con almeno 4 foto sicure (voto alto o scelte da più agenzie) Zefiro non le riguarda: costo AI zero.
    // «Rifai» chiede foto diverse: si cerca di nuovo, con quelle dell'archivio tra le candidate.
    const direct = new Map<string, FoundPhoto[]>();
    if (!redo) {
      for (const a of batch) {
        const sure = libraryFor(a.id).filter((p) => (p.score ?? 0) >= 7 || p.chosen >= 2);
        if (sure.length < 4) continue;
        const four = sure.slice(0, 4).map(({ place: _p, chosen: _c, ...photo }) => photo);
        four.forEach((p) => used.add(p.file));
        direct.set(a.id, four);
      }
    }
    const toSearch = batch.filter((a) => !direct.has(a.id));

    // 1. le candidate (una decina per attività), a gruppi di 4 attività per non chiedere troppo insieme agli archivi
    const candidates: PhotoPickInput[] = [];
    for (let i = 0; i < toSearch.length; i += 4) {
      const group = toSearch.slice(i, i + 4);
      // Unsplash (poche ricerche all'ora) solo per la ricerca più precisa, la città dell'attività e la destinazione;
      // le altre solo su Commons. Le ricerche ripetute tra attività costano una volta sola.
      await Promise.all(
        group.flatMap((a) => {
          const own = byId.get(a.id) ?? [];
          return [...own.map((q, n) => find(q, n === 0 || n === own.length - 1)), ...fallback.map((q) => find(q, true))];
        }),
      );
      for (const a of group) {
        const queries = [...(byId.get(a.id) ?? []), ...fallback];
        // prima fino a 6 foto dell'archivio, poi quelle trovate adesso
        const fromLibrary = libraryFor(a.id)
          .slice(0, 6)
          .map(({ place: _p, chosen: _c, ...photo }) => photo);
        const found = await candidatePhotos(queries, find, used, 14);
        const photos = [...fromLibrary, ...found.filter((p) => !fromLibrary.some((l) => l.file === p.file))].slice(0, 14);
        photos.slice(0, 4).forEach((p) => used.add(p.file));
        if (photos.length > 0) candidates.push({ id: a.id, day: a.day, title: a.title, type: a.type, place: queries.join(" / "), photos });
      }
    }

    // 2. Zefiro le guarda e tiene le 4 più belle e pertinenti
    const best = candidates.length ? await pickBestPhotos(candidates, 4, new Set([...direct.values()].flat().map((p) => p.file))) : new Map<string, FoundPhoto[]>();
    const items: PhotoProposal[] = [];
    for (const a of batch) {
      const photos = direct.get(a.id) ?? best.get(a.id);
      if (photos?.length) items.push({ id: a.id, day: a.day, title: a.title, type: a.type, photos, places: placesOf.get(a.id) ?? [] });
    }
    if (items.length === 0) return { error: await serverErr("Non ho trovato foto adatte. Riprova tra poco.") };
    return { items, remaining: todo.length - batch.length, limited: hasUnsplash() && unsplashLimited() };
  } catch (error) {
    console.error("[proposeActivityPhotos]", (error as Error).message);
    return { error: await serverErr("Non è stato possibile cercare le foto. Riprova tra poco.") };
  }
}

const PhotoSchema = z.object({
  url: z.string().max(2000).regex(/^https:\/\/(upload\.wikimedia\.org\/wikipedia\/commons\/|images\.pexels\.com\/photos\/|images\.unsplash\.com\/)/),
  file: z.string().min(1).max(400),
  credit: z.string().max(300).catch(""),
  license: z.string().max(120).catch(""),
  source: z.string().max(2000).regex(/^https:\/\/(commons\.wikimedia\.org|www\.pexels\.com|unsplash\.com)\//).catch(""),
  track: z.string().max(1000).regex(/^https:\/\/api\.unsplash\.com\/photos\//).optional().catch(undefined),
  score: z.number().int().min(0).max(10).optional().catch(undefined),
});
const PhotoPickSchema = z
  .array(z.object({ id: z.string().min(1).max(64), photos: z.array(z.unknown()).max(8), places: z.array(z.string().max(200)).max(4).optional().catch(undefined) }))
  .min(1)
  .max(MAX_PHOTO_ACTIVITIES);

export async function applyActivityPhotos(tripId: string, picks: { id: string; photos: FoundPhoto[]; places?: string[] }[], redo = false): Promise<{ ok: true; added: number } | { error: string }> {
  const shape = PhotoPickSchema.safeParse(picks);
  if (!shape.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  // una foto con un dato strano si scarta, senza bloccare tutte le altre
  const parsed = {
    data: shape.data.map((p) => ({
      id: p.id,
      places: (p.places ?? []).map(placeKey).filter(Boolean),
      photos: p.photos.flatMap((photo) => {
        const r = PhotoSchema.safeParse(photo);
        if (!r.success) console.warn("[applyActivityPhotos] foto scartata:", r.error.issues[0]?.message);
        return r.success ? [r.data] : [];
      }).slice(0, 4),
    })),
  };
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, days } = loaded;

  const ids = new Set(days.flatMap((d) => d.activities.map((a) => a.id)));
  const rows = parsed.data
    .filter((p) => ids.has(p.id))
    .flatMap((p) =>
      p.photos.map((photo) => ({
        activity_id: p.id,
        url: photo.url,
        // non è un file del nostro archivio: il prefisso lo tiene fuori dalla pulizia dei file
        file_path: /^(pexels|unsplash):/.test(photo.file) ? photo.file : `wikimedia:${photo.file}`,
        credit: !photo.credit ? null : photo.file.startsWith("unsplash:") ? photo.credit : `${photo.credit} · ${photo.license} · Wikimedia Commons`,
        source_url: photo.source || null,
      })),
    );
  if (rows.length === 0) return { error: await serverErr("Scegli almeno una foto.") };

  // «rifai»: tolte le foto messe prima da Zefiro nelle attività che ricevono le nuove
  if (redo) {
    const replaced = new Set(rows.map((r) => r.activity_id));
    const old = days.flatMap((d) => d.activities).filter((a) => replaced.has(a.id)).flatMap((a) => (a.activity_photos ?? []).filter((p) => EXTERNAL.test(p.file_path)).map((p) => p.id));
    if (old.length) await supabase.from("activity_photos").delete().in("id", old);
  }

  let { error } = await supabase.from("activity_photos").insert(rows);
  // migrazione 0099 non ancora eseguita: si salvano le foto senza autore
  if (error && /credit|source_url/.test(error.message)) {
    ({ error } = await supabase.from("activity_photos").insert(rows.map(({ credit: _c, source_url: _s, ...r }) => r)));
  }
  if (error) {
    console.error("[applyActivityPhotos]", error.message);
    return { error: await serverErr("Non è stato possibile salvare le foto.") };
  }
  await trackUnsplash(parsed.data.flatMap((p) => p.photos.map((x) => x.track ?? "")));
  // le foto tenute entrano nell'archivio Grand Route sotto i posti dell'attività (se la 0101 non c'è, pazienza)
  await Promise.all(
    parsed.data
      .filter((p) => ids.has(p.id) && p.places.length > 0)
      .flatMap((p) =>
        p.photos.map(({ score, ...photo }) =>
          supabase
            .rpc("photo_library_add", { p_places: p.places, p_photo: photo, p_score: score ?? null })
            .then(({ error: e }: { error: { message: string } | null }) => e && console.warn("[photo_library_add]", e.message)),
        ),
      ),
  );
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true, added: rows.length };
}

// ── Strutture ricettive (viaggio già creato) ────────────────────────────

export type HotelSource = "web" | "archive" | "memory";
export type HotelProposalStay = {
  activityId: string;
  day: number;
  title: string;
  location: string | null;
  place: string;
  source: HotelSource;
  options: HotelOptionFound[];
};

const HotelOptionsSchema = z.array(
  z.object({ name: z.string(), area: z.string(), why: z.string(), url: z.string().nullable(), bookingUrl: z.string().nullish(), rating: z.string().optional() }),
);
const CACHE_DAYS = 7;

// Regole fisse dell'agenzia per gli hotel (profiles.ai_preferences.hotel_rules): si scrivono nella finestra delle strutture.
export async function getHotelRules(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "";
  const { data } = await supabase.from("profiles").select("ai_preferences").eq("id", await companyIdOf(user.id)).maybeSingle();
  const prefs = (data?.ai_preferences as Record<string, string> | null) ?? {};
  return typeof prefs.hotel_rules === "string" ? prefs.hotel_rules : "";
}

// Cerca le 3 strutture migliori per ogni località del viaggio. Prima l'archivio degli hotel già scelti
// dall'agenzia e le ricerche degli ultimi 7 giorni (gratis), poi una sola ricerca web per le località rimaste.
export async function proposeHotels(
  tripId: string,
  prefsInput?: HotelPrefs | null,
  optsInput?: { rules?: string | null; useMemory?: boolean },
): Promise<{ error: string } | { searchedOn: string; stays: HotelProposalStay[] }> {
  const prefsParsed = HotelPrefsSchema.nullish().safeParse(prefsInput);
  const optsParsed = z.object({ rules: z.string().max(MAX_HOTEL_RULES_CHARS).nullish(), useMemory: z.boolean().default(true) }).safeParse(optsInput ?? {});
  if (!prefsParsed.success || !optsParsed.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const prefs = prefsParsed.data ?? null;
  const { useMemory } = optsParsed.data;
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, user, trip, days } = loaded;
  if (parseMode(trip.itinerary_mode) === "days") return { error: await serverErr("Nel viaggio per giornata intera le sistemazioni sono dentro il testo del giorno: aggiungile come attività «Alloggio» e poi chiedimi le strutture.") };

  const found: (HotelStayInput & { activityId: string })[] = [];
  days.forEach((d, index) => {
    for (const a of [...d.activities].sort((x, y) => x.activity_order - y.activity_order)) {
      if (a.activity_type !== "alloggio" || found.length >= MAX_STAYS) continue;
      found.push({ n: found.length + 1, day: index + 1, title: a.title, location: a.location, description: a.description ? strip(a.description).slice(0, 300) : null, activityId: a.id });
    }
  });
  if (found.length === 0) return { error: await serverErr("Nel viaggio non ci sono sistemazioni: aggiungi prima almeno un'attività «Alloggio».") };

  // Regole fisse: se l'agenzia le ha cambiate nella finestra si salvano, altrimenti si usano quelle salvate.
  const companyId = await companyIdOf(user.id);
  let agencyRules = "";
  {
    const { data } = await supabase.from("profiles").select("ai_preferences").eq("id", companyId).maybeSingle();
    const saved = (data?.ai_preferences as Record<string, string> | null) ?? {};
    agencyRules = typeof saved.hotel_rules === "string" ? saved.hotel_rules : "";
    const wanted = optsParsed.data.rules;
    if (wanted !== undefined && wanted !== null && wanted.trim() !== agencyRules.trim()) {
      agencyRules = wanted.trim();
      await supabase.from("profiles").update({ ai_preferences: { ...saved, hotel_rules: agencyRules } }).eq("id", companyId);
    }
  }

  const quota = await reserveAiCall("itinerary", { record: false });
  if (!quota.ok) return { error: await serverErr(quota.error) };
  try {
    const tripText = summarize(trip, days);
    // 1. località di ogni sistemazione (Haiku, quasi gratis); se non riesce si usa il luogo scritto nell'attività
    const placeOf = await placesForStays(found, tripText).catch((error) => {
      console.error("[proposeHotels] località:", (error as Error).message);
      return new Map<number, string>();
    });
    const groups = new Map<string, { place: string; stays: typeof found }>();
    for (const stay of found) {
      const place = placeOf.get(stay.n) || stay.location || stay.title;
      const key = textKey(place) || `stay-${stay.n}`;
      const group = groups.get(key) ?? { place, stays: [] };
      group.stays.push(stay);
      groups.set(key, group);
    }

    // 2. archivio e memoria (se le tabelle della migrazione 0105 non ci sono ancora, si passa oltre)
    const optionsOf = new Map<string, { source: HotelSource; options: HotelOptionFound[] }>();
    const fingerprint = (key: string) => `h:${createHash("sha1").update(JSON.stringify([key, prefs, agencyRules.trim(), "booking8-ta4"])).digest("hex")}`;
    if (useMemory) {
      for (const key of groups.keys()) {
        try {
          let query = supabase.from("hotel_library").select("name, area, why, rating, booking_url").eq("place_key", key);
          if (prefs?.budget) query = query.or(`budget.is.null,budget.eq.${prefs.budget}`);
          const { data: archived } = await query.order("times_chosen", { ascending: false }).order("last_chosen_at", { ascending: false }).limit(3);
          if (archived && archived.length >= 3) {
            optionsOf.set(key, {
              source: "archive",
              options: archived.map((h) => ({ name: h.name, area: h.area ?? "", why: h.why ?? "", url: null, bookingUrl: h.booking_url ?? null, rating: h.rating ?? "" })),
            });
            continue;
          }
          const { data: cached } = await supabase
            .from("hotel_search_cache")
            .select("results")
            .eq("cache_key", fingerprint(key))
            .gte("created_at", new Date(Date.now() - CACHE_DAYS * 86_400_000).toISOString())
            .maybeSingle();
          const parsed = HotelOptionsSchema.safeParse(cached?.results);
          if (parsed.success && parsed.data.length > 0) optionsOf.set(key, { source: "memory", options: parsed.data });
        } catch {
          // niente archivio né memoria: si cerca sul web
        }
      }
    }

    // 3. una sola ricerca web per tutte le località rimaste (una o due ricerche per località)
    const toSearch = [...groups.entries()].filter(([key]) => !optionsOf.has(key));
    let searchedOn = new Date().toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric" });
    if (toSearch.length > 0) {
      const brief = `${tripText}\n${await travellerContext(supabase, { id: tripId, client_request_notes: trip.client_request_notes })}`;
      const inputs: HotelStayInput[] = toSearch.map(([, group], index) => ({
        n: index + 1,
        day: group.stays[0].day,
        title: group.place,
        location: null,
        description: group.stays.map((st) => `giorno ${st.day}: ${st.title}`).join("; "),
      }));
      const result = await searchHotels({ brief, stays: inputs, prefs, agencyRules });
      searchedOn = result.searchedOn;
      const byN = new Map(result.stays.map((st) => [st.n, st.options]));
      for (const [index, [key]] of toSearch.entries()) {
        const options = byN.get(index + 1) ?? [];
        optionsOf.set(key, { source: "web", options });
        if (options.length > 0) {
          // senza la tabella (0105) l'errore torna nel risultato e si ignora
          await supabase.from("hotel_search_cache").upsert({ cache_key: fingerprint(key), results: options, created_at: new Date().toISOString() }, { onConflict: "company_id,cache_key" });
        }
      }
    }

    const stays: HotelProposalStay[] = [];
    for (const [key, group] of groups) {
      const got = optionsOf.get(key) ?? { source: "web" as const, options: [] };
      for (const stay of group.stays) {
        stays.push({ activityId: stay.activityId, day: stay.day, title: stay.title, location: stay.location, place: group.place, source: got.source, options: got.options });
      }
    }
    stays.sort((a, b) => a.day - b.day);
    return { searchedOn, stays };
  } catch (error) {
    const detail = (error as Error).message ?? "";
    console.error("[proposeHotels]", detail);
    return { error: await serverErr("Non sono riuscito a cercare le strutture. Riprova tra poco.") };
  }
}

const HotelChoiceSchema = z.object({
  activityId: z.string().uuid(),
  name: z.string().trim().min(1).max(160),
  area: z.string().trim().max(200).default(""),
  why: z.string().trim().max(400).default(""),
  place: z.string().trim().max(160).default(""),
  rating: z.string().trim().max(40).default(""),
  bookingUrl: z.string().trim().max(300).nullish(),
});

// La struttura scelta diventa l'attività «Alloggio»: titolo = nome, luogo = nome e zona (per la mappa),
// descrizione = il perché, solo se l'attività non ne aveva già una. E finisce nell'archivio dell'agenzia.
export async function applyHotelChoices(
  tripId: string,
  input: z.input<typeof HotelChoiceSchema>[],
  budgetInput?: string | null,
): Promise<{ ok: true; applied: number } | { error: string }> {
  const parsed = z.array(HotelChoiceSchema).min(1).max(MAX_STAYS).safeParse(input);
  if (!parsed.success) return { error: await serverErr("I dati non sono validi. Riprova.") };
  const budget = HotelPrefsSchema.shape.budget.safeParse(budgetInput).data ?? null;
  const loaded = await load(tripId);
  if ("error" in loaded) return { error: await serverErr(loaded.error as string) };
  const { supabase, days } = loaded;
  const acts = new Map(days.flatMap((d) => d.activities).map((a) => [a.id, a]));
  let applied = 0;
  for (const choice of parsed.data) {
    const act = acts.get(choice.activityId);
    if (!act || act.activity_type !== "alloggio") continue;
    const place = choice.area || act.location || "";
    const update: { title: string; location: string; description?: string } = {
      title: choice.name,
      location: place && !plainIncludes(choice.name, place) ? `${choice.name}, ${place}` : choice.name,
    };
    if (choice.why && strip(act.description).length < 3) update.description = choice.why;
    const { error } = await supabase.from("activities").update(update).eq("id", act.id);
    if (error) continue;
    applied++;
    if (choice.place) await rememberHotel(supabase, choice, budget).catch(() => undefined);
  }
  if (applied === 0) return { error: await serverErr("Non è stato possibile salvare le strutture. Riprova.") };
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true, applied };
}

// Archivio degli hotel scelti (0105): +1 se c'era già, altrimenti nuovo. Senza la tabella non fa nulla.
async function rememberHotel(supabase: Awaited<ReturnType<typeof createClient>>, choice: z.output<typeof HotelChoiceSchema>, budget: string | null) {
  const placeKeyText = textKey(choice.place);
  const nameKey = textKey(choice.name);
  if (!placeKeyText || !nameKey) return;
  const bookingUrl = choice.bookingUrl && choice.bookingUrl.startsWith("https://www.booking.com/hotel/") ? choice.bookingUrl : null;
  const { data: existing, error } = await supabase.from("hotel_library").select("id, times_chosen").eq("place_key", placeKeyText).eq("name_key", nameKey).maybeSingle();
  if (error) return;
  const fields = { name: choice.name, area: choice.area, why: choice.why, rating: choice.rating, booking_url: bookingUrl, budget, last_chosen_at: new Date().toISOString() };
  if (existing) await supabase.from("hotel_library").update({ ...fields, times_chosen: (existing.times_chosen ?? 1) + 1 }).eq("id", existing.id);
  else await supabase.from("hotel_library").insert({ ...fields, place_key: placeKeyText, place: choice.place, name_key: nameKey });
}

function plainIncludes(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}
