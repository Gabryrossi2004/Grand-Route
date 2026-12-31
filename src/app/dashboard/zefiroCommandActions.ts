"use server";

import { aboutZefiro } from "@/lib/zefiroIdentity";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { areaHosts, areaHref } from "@/lib/areas";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { getProLang, getProTexts } from "@/lib/i18n/server";
import { flightAnswer } from "@/lib/zefiroFlights";
import { tradeAnswer } from "@/lib/zefiroTradeAnswer";
import { countryAnswer } from "@/lib/mappamondoAnswer";
import { isKept } from "@/lib/webKept";
import { decryptField } from "@/lib/encryption";
import { romeToday } from "@/lib/destinationInfo";
import { countryNameIn, nameItOfCode } from "@/lib/geo/countryCodes";
import { agencyClients, agencyTrips } from "@/lib/fetchAll";
import { ZCMD_TEXTS } from "@/components/zefiroCommand.texts";
import type { Choice, CommandResult, ConfirmPayload, PersonCard } from "@/lib/zefiroTypes";
import { isAddress, mailText } from "@/lib/zefiroMail";
import { APPROX_MIN, matchScore, norm, parseCommand, type ContactField, type EntityHint, type Intent } from "@/lib/zefiroCommand";
import { pickTrip, runQuery, tripActivities, type QueryCtx } from "@/lib/zefiroQueries";
import { missed } from "@/lib/zefiroLearn";
import { gmailOffered, linkedAddress } from "@/lib/gmailLink";
import { learnedRows, mailStyles, sharePhrase } from "@/lib/zefiroLearnServer";
import { askZefiroAgent } from "@/lib/zefiroAgent";
import { askHelp } from "@/lib/actions/help";
import { excelHref, quoteWordHref, tripWordHref } from "@/lib/office/links";
import { setOpsStatus } from "@/lib/actions/opsSheet";
import { duplicateTripAsVariant } from "@/app/dashboard/trips/[id]/actions";

// La barra di Zefiro, lato dati: cerca nelle anagrafiche e nei viaggi dell'agenzia.
// NESSUNA intelligenza artificiale: solo letture del database (con i permessi dell'utente), quindi costo AI zero.

export type { PersonCard, Choice, CommandResult, ListRow, ConfirmPayload } from "@/lib/zefiroTypes";

type TripRow = { id: string; title: string; destination: string | null; start_date: string | null; client_id: string | null };

const MAX_ITEMS = 6;

// Prima i risultati completi (tutte le parole trovate); se non ce ne sono, quelli «quasi» (metà delle parole)
function rank<T>(rows: T[], query: string, haystack: (row: T) => string, approx = false): { row: T; score: number }[] {
  return rows
    .map((row) => ({ row, ...matchScore(query, haystack(row)) }))
    .filter((r) => (approx ? !r.full && r.score >= APPROX_MIN : r.full))
    .sort((a, b) => b.score - a.score)
    .map(({ row, score }) => ({ row, score }));
}
const ALL_FIELDS: ContactField[] = ["phone", "email", "address", "birth", "fiscal", "passport", "idcard", "notes"];

async function loadTrips(supabase: Awaited<ReturnType<typeof createClient>>, companyId: string) {
  const [{ data: trips }, { data: clients }] = await Promise.all([
    agencyTrips<TripRow>(supabase, companyId, "id, title, destination, start_date, client_id"),
    agencyClients(supabase, companyId, "id, full_name"),
  ]);
  const clientName = new Map(((clients as { id: string; full_name: string }[]) ?? []).map((c) => [c.id, c.full_name]));
  return { trips: trips.map((t) => ({ ...t, clientName: t.client_id ? clientName.get(t.client_id) ?? "" : "" })) };
}

// I campi sensibili dei clienti sono cifrati nel database: si leggono sempre decifrati (e mai nella parte AI).
const plain = (value: string | null | undefined): string | null => {
  if (!value) return null;
  try {
    return decryptField(value) || null;
  } catch {
    return null;
  }
};

type Supa = Awaited<ReturnType<typeof createClient>>;

// Le ricerche «classiche» (pagine, giorno di un viaggio, contatti, ricerca per nome): nessuna AI
async function basic(intent: Intent, supabase: Supa, companyId: string, currentTripId: string | null): Promise<CommandResult> {
  {
    // ——— Un giorno di un viaggio ———
    if (intent.kind === "trip") {
      let candidates: { id: string; title: string; start_date: string | null; ambiguous?: boolean }[] = [];
      if (!intent.tripQuery) {
        if (!currentTripId) return { kind: "none", reason: "noTrip" };
        const { data } = await supabase.from("trips").select("id, title, start_date").eq("id", currentTripId).eq("owner_id", companyId).maybeSingle();
        if (data) candidates = [data as { id: string; title: string; start_date: string | null }];
      } else {
        const { trips } = await loadTrips(supabase, companyId);
        const ranked = rank(trips, intent.tripQuery, (t) => `${t.title} ${t.destination ?? ""} ${t.clientName}`);
        candidates = ranked.slice(0, MAX_ITEMS).map((r) => r.row);
        // più viaggi ugualmente adatti: si chiede quale
        if (ranked.length > 1 && ranked[1].score >= ranked[0].score - 0.001) candidates = candidates.map((c) => ({ ...c, ambiguous: true }));
      }
      if (!candidates.length) return { kind: "none", reason: "noTrip" };

      const dayHref = (tripId: string, n: number) => `/dashboard/trips/${tripId}?giorno=${n}#itinerario`;
      const dayOf = async (tripId: string): Promise<{ n: number | null; total: number }> => {
        const { data } = await supabase.from("trip_days").select("id, day_date, day_order").eq("trip_id", tripId).order("day_order", { ascending: true });
        const days = (data as { id: string; day_date: string | null; day_order: number }[]) ?? [];
        const ref = intent.day!;
        if ("n" in ref) return { n: ref.n >= 1 && ref.n <= days.length ? ref.n : null, total: days.length };
        if ("last" in ref) return { n: days.length ? days.length : null, total: days.length };
        const index = days.findIndex((d) => d.day_date && Number(d.day_date.slice(5, 7)) === ref.month && Number(d.day_date.slice(8, 10)) === ref.day);
        return { n: index >= 0 ? index + 1 : null, total: days.length };
      };

      if (candidates.length === 1 || !candidates[0].ambiguous) {
        const pick = candidates[0];
        const { n, total } = await dayOf(pick.id);
        if (n === null) return { kind: "none", reason: "dayOutOfRange", days: total };
        return { kind: "go", href: dayHref(pick.id, n), label: pick.title, day: n };
      }
      // più viaggi: li elenco, ognuno porta già al giorno chiesto
      const items: Choice[] = [];
      for (const c of candidates) {
        const { n } = await dayOf(c.id);
        if (n !== null) items.push({ type: "trip", label: c.title, href: dayHref(c.id, n), date: c.start_date });
      }
      if (!items.length) return { kind: "none", reason: "dayOutOfRange" };
      return { kind: "choices", items, day: "n" in intent.day! ? intent.day.n : undefined };
    }

    // ——— Un dato (o tutta l'anagrafica) di una persona ———
    if (intent.kind === "contact") {
      const wanted: ContactField[] = intent.field === "all" ? ALL_FIELDS : intent.field ? [intent.field] : ["phone", "email"];
      const [{ data: clientRows }, { data: supplierRows }] = await Promise.all([
        intent.hint !== "supplier"
          ? agencyClients(supabase, companyId, "id, full_name, phone, email, residence_address, date_of_birth, fiscal_code, passport_number, id_card_number, notes")
          : Promise.resolve({ data: [] }),
        intent.hint !== "client" ? supabase.from("suppliers").select("id, full_name, phone, email, notes").eq("owner_id", companyId).limit(3000) : Promise.resolve({ data: [] }),
      ]);
      const collect = (approx: boolean) => {
        const people: { score: number; card: PersonCard }[] = [];
        for (const { row, score } of rank((clientRows as Record<string, string | null>[]) ?? [], intent.who, (c) => c.full_name ?? "", approx)) {
          const all: Record<ContactField, string | null> = {
            phone: row.phone, email: row.email, address: plain(row.residence_address), birth: plain(row.date_of_birth),
            fiscal: plain(row.fiscal_code), passport: plain(row.passport_number), idcard: plain(row.id_card_number), notes: row.notes,
          };
          // tutta l'anagrafica: si mostrano i dati presenti (telefono ed email sempre)
          const fields = wanted.filter((f) => intent.field !== "all" || all[f] || f === "phone" || f === "email");
          people.push({ score, card: { id: row.id as string, type: "client", name: row.full_name as string, href: `/dashboard/clients/${row.id}`, values: Object.fromEntries(fields.map((f) => [f, all[f]])) } });
        }
        for (const { row, score } of rank((supplierRows as Record<string, string | null>[]) ?? [], intent.who, (s) => s.full_name ?? "", approx)) {
          const all: Partial<Record<ContactField, string | null>> = { phone: row.phone, email: row.email, notes: row.notes };
          const fields = wanted.filter((f) => intent.field !== "all" || all[f] || f === "phone" || f === "email");
          people.push({ score, card: { id: row.id as string, type: "supplier", name: row.full_name as string, href: "/dashboard/suppliers", values: Object.fromEntries(fields.map((f) => [f, all[f] ?? null])) } });
        }
        return people.sort((a, b) => b.score - a.score);
      };
      let people = collect(false);
      let approx = false;
      if (!people.length) {
        people = collect(true);
        approx = people.length > 0;
      }
      if (!people.length) return { kind: "none", reason: "noPerson" };
      return { kind: "people", field: intent.field, people: people.slice(0, 4).map((p) => p.card), approx };
    }

    // ——— Ricerca per nome ———
    if (intent.kind === "search") {
      const hint: EntityHint = intent.hint;
      const tripData = hint !== "client" && hint !== "supplier" ? (await loadTrips(supabase, companyId)).trips : [];
      const [{ data: clientRows }, { data: supplierRows }] = await Promise.all([
        hint !== "trip" && hint !== "supplier" ? agencyClients(supabase, companyId, "id, full_name, phone, email") : Promise.resolve({ data: [] }),
        hint !== "trip" && hint !== "client"
          ? supabase.from("suppliers").select("id, full_name, phone, email, category, countries").eq("owner_id", companyId).limit(3000)
          : Promise.resolve({ data: [] }),
      ]);
      type SupplierRow = { id: string; full_name: string; phone: string | null; email: string | null; category?: string | null; countries?: string[] | null };
      // nome + paesi (in italiano e in inglese): «fornitori in Giappone» trova anche chi lavora lì
      const supplierHay = (row: SupplierRow) => `${row.full_name} ${(row.countries ?? []).map((c) => `${nameItOfCode(c)} ${countryNameIn(c, "en")}`).join(" ")}`;
      const collect = (approx: boolean) => {
        const found: { score: number; item: Choice; date?: string | null }[] = [];
        for (const { row, score } of rank(tripData, intent.query, (t) => `${t.title} ${t.destination ?? ""} ${t.clientName}`, approx)) {
          found.push({ score, date: row.start_date, item: { type: "trip", label: row.title, href: `/dashboard/trips/${row.id}`, sub: row.clientName || row.destination || undefined, date: row.start_date } });
        }
        for (const { row, score } of rank((clientRows as Record<string, string | null>[]) ?? [], intent.query, (c) => c.full_name ?? "", approx)) {
          found.push({ score, item: { type: "client", label: row.full_name as string, href: `/dashboard/clients/${row.id}`, sub: row.phone || row.email || undefined } });
        }
        let suppliers = (supplierRows as SupplierRow[]) ?? [];
        if (intent.category) suppliers = suppliers.filter((s) => s.category === intent.category);
        const ranked = intent.query
          ? rank(suppliers, intent.query, supplierHay, approx)
          : approx
            ? []
            : suppliers.map((row) => ({ row, score: 1 }));
        for (const { row, score } of ranked) {
          found.push({ score, item: { type: "supplier", label: row.full_name, href: "/dashboard/suppliers", sub: row.phone || row.email || undefined } });
        }
        found.sort((a, b) => b.score - a.score);
        // «l'ultimo viaggio di…»: solo il viaggio più recente tra quelli trovati
        if (intent.latest) {
          const trips = found.filter((f) => f.item.type === "trip").sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
          return trips.slice(0, 1).map((f) => f.item);
        }
        return found.slice(0, MAX_ITEMS).map((f) => f.item);
      };
      let items = collect(false);
      let approx = false;
      if (!items.length) {
        items = collect(true);
        approx = items.length > 0;
      }
      if (!items.length) return { kind: "none", reason: "noMatch" };
      // un solo risultato e un «vai a…» esplicito (o «l'ultimo viaggio di…»): ci si porta subito
      if (items.length === 1 && (intent.go || intent.latest) && !approx) return { kind: "go", href: items[0].href, label: items[0].label };
      return { kind: "choices", items, approx };
    }

    return { kind: "none", reason: "noMatch" };
  }
}


// ——— Il punto d'ingresso della barra ———
const TRIP_TOOL_PATH = (id: string, tool: string) => `/dashboard/trips/${id}?zefiro=${tool}`;

export async function runZefiroCommand(text: string, currentTripId: string | null): Promise<CommandResult> {
  const result = await answerCommand(text, currentTripId);
  // non ha capito: se la persona ha visto l'avviso e non l'ha spento, la frase senza nomi serve a migliorare Zefiro per tutti
  if (missed(result) === "yes") after(() => shareMissed(text).catch((error) => console.error("[zefiro impara]", error)));
  return result;
}

async function shareMissed(text: string) {
  const user = await getCachedUser();
  if (user) await sharePhrase(await createClient(), { userId: user.id, companyId: await companyIdOf(user.id) }, text);
}

async function answerCommand(text: string, currentTripId: string | null): Promise<CommandResult> {
  try {
    const user = await getCachedUser();
    if (!user) return { kind: "none", reason: "signedOut" };
    const supabase = await createClient();
    const companyId = await companyIdOf(user.id);
    const { t, lang, locale } = await getProTexts(ZCMD_TEXTS);
    const ctx: QueryCtx = { supabase, companyId, lang, locale, t, currentTripId };
    const self = aboutZefiro(norm(text), lang, "agency");
    if (self) return { kind: "answer", text: self };
    const today = romeToday();
    let intent = parseCommand(text);
    if (intent.kind === "flight") {
      // chi vola, scali, alleanze e bagagli: dai nostri elenchi, senza AI; se lì non c'è, si fa come sempre
      const flight = flightAnswer(intent.question, lang, today);
      if (flight) return { kind: "answer", ...flight };
      intent = intent.or;
    }
    if (intent.kind === "trade") {
      // le domande del mestiere: risposte scritte da noi più le schede dei paesi, senza AI (docs/ZEFIRO-MESTIERE.md)
      const { or } = intent;
      // con un viaggio aperto «controlla se regge» o «traducilo» parlano di quello
      if (lang === "it" && !(or.kind === "tripTool" && currentTripId)) {
        // una risposta approvata da lui viene prima
        if ((or.kind === "web" || or.kind === "ai") && (await isKept(supabase, companyId, intent.question, lang))) return { kind: "web", q: intent.question.slice(0, 300) };
        const trade = tradeAnswer(intent.id, intent.question, today);
        if (trade) return { kind: "answer", ...trade, askWeb: true };
      }
      intent = or;
    }

    switch (intent.kind) {
      case "query":
        return await runQuery(ctx, intent);

      case "trip":
        if (intent.list) return await tripActivities(ctx, intent.tripQuery, { day: intent.day });
        return await basic(intent, supabase, companyId, currentTripId);

      // ——— azioni che modificano i dati: si mostra cosa succederà e si aspetta il consenso ———
      case "newClient": {
        const name = intent.name.trim();
        if (!name) return { kind: "none", reason: "noMatch" };
        const { data } = await agencyClients(supabase, companyId, "id, full_name");
        const similar = ((data as { id: string; full_name: string }[]) ?? [])
          .map((c) => ({ c, ...matchScore(name, c.full_name) }))
          .filter((r) => r.full)
          .slice(0, 3)
          .map((r) => r.c.full_name);
        const lines = [t("cName", { v: name }), ...(intent.phone ? [t("cPhone", { v: intent.phone })] : []), ...(intent.email ? [t("cEmail", { v: intent.email })] : []), ...(similar.length ? [t("cSimilar", { names: similar.join(", ") })] : [])];
        return { kind: "confirm", payload: { type: "newClient", name, phone: intent.phone, email: intent.email }, title: t("cNewClientTitle"), lines, confirmLabel: t("cNewClientBtn") };
      }
      case "duplicate": {
        const picked = await pickTrip(ctx, intent.tripQuery);
        if ("choices" in picked) return { kind: "choices", items: picked.choices };
        if ("none" in picked) return { kind: "none", reason: "noTrip" };
        return { kind: "confirm", payload: { type: "duplicate", tripId: picked.trip.id }, title: t("cDuplicateTitle", { trip: picked.trip.title }), lines: [t("cDuplicateLine", { trip: picked.trip.title })], confirmLabel: t("cDuplicateBtn") };
      }
      case "confirmService": {
        const { data } = await supabase.from("ops_rows").select("id, service_date, client, supplier, service").eq("owner_id", companyId).eq("status", "da_confermare").gte("service_date", today).order("service_date", { ascending: true }).limit(200);
        const rows = ((data as { id: string; service_date: string; client: string; supplier: string; service: string }[]) ?? [])
          .map((r) => ({ r, ...matchScore(intent.query, `${r.service} ${r.supplier} ${r.client}`) }))
          .filter((x) => !intent.query || x.full)
          .slice(0, 20);
        if (!rows.length) return { kind: "none", reason: "noMatch", message: t("noService") };
        return {
          kind: "confirm",
          payload: { type: "confirmService", ids: rows.map((x) => x.r.id) },
          title: t("cServiceTitle", { n: rows.length }),
          lines: rows.slice(0, 6).map((x) => [x.r.service || x.r.supplier, x.r.service_date, x.r.client].filter(Boolean).join(" · ")),
          confirmLabel: t("cServiceBtn"),
        };
      }
      case "tripLink": {
        const picked = await pickTrip(ctx, intent.tripQuery);
        if ("choices" in picked) return { kind: "choices", items: picked.choices };
        if ("none" in picked) return { kind: "none", reason: "noTrip" };
        const slug = (picked.trip as { public_slug?: string | null }).public_slug;
        if (!slug) return { kind: "none", reason: "noTrip" };
        const host = (await headers()).get("host");
        const url = areaHosts() ? areaHref("client", `/t/${slug}`) : `${host?.includes("localhost") ? "http" : "https"}://${host}/t/${slug}`;
        return { kind: "copy", label: t("tripLinkTitle", { trip: picked.trip.title }), path: url, note: picked.trip.is_published ? undefined : t("tripLinkDraft") };
      }

      // ——— file Word ed Excel: pronti senza AI ———
      case "word": {
        if (intent.what === "quote" && intent.query) {
          const { data } = await supabase.from("quick_quotes").select("id, title, client_name").eq("owner_id", companyId).order("updated_at", { ascending: false }).limit(1000);
          const found = rank((data as { id: string; title: string; client_name: string }[]) ?? [], intent.query, (q) => `${q.title} ${q.client_name}`);
          const href = (id: string) => quoteWordHref(id, { internal: intent.internal });
          if (found.length === 1 || (found.length > 1 && found[1].score < found[0].score - 0.001))
            return { kind: "file", label: t("fileWordQuote", { quote: found[0].row.title || found[0].row.client_name }), href: href(found[0].row.id), note: t(intent.internal ? "fileQuoteInternal" : "fileQuoteClient") };
          if (found.length) return { kind: "choices", items: found.slice(0, MAX_ITEMS).map(({ row }) => ({ type: "trip", label: row.title || row.client_name, href: href(row.id), sub: row.client_name || undefined })) };
        }
        const picked = await pickTrip(ctx, intent.query);
        if ("choices" in picked) return { kind: "choices", items: picked.choices.map((c) => ({ ...c, href: tripWordHref(c.href.split("/").pop()!) })) };
        if ("none" in picked) return { kind: "none", reason: "noTrip" };
        return { kind: "file", label: t("fileWordTrip", { trip: picked.trip.title }), href: tripWordHref(picked.trip.id), note: t("fileWordNote") };
      }
      // ——— un'email: Zefiro la scrive, chi l'ha chiesta la rilegge e la invia dalla sua casella ———
      case "mail": {
        const { mail } = intent;
        const [{ data: names }, clients, suppliers, mine, gmail, canLink] = await Promise.all([
          supabase.from("profiles").select("id, full_name, agency_name").in("id", [...new Set([user.id, companyId])]),
          mail.who ? agencyClients(supabase, companyId, "id, full_name, email") : null,
          mail.who ? supabase.from("suppliers").select("id, full_name, email").eq("owner_id", companyId).limit(3000) : null,
          learnedRows(supabase, user.id),
          linkedAddress(supabase, user.id),
          gmailOffered(supabase),
        ]);
        const profile = (id: string) => (names as { id: string; full_name: string | null; agency_name: string | null }[] | null)?.find((p) => p.id === id);
        const signature = [profile(user.id)?.full_name ?? "", profile(companyId)?.agency_name ?? ""];
        type Person = { full_name: string; email: string | null; client: boolean };
        const book: Person[] = [...((clients?.data as Omit<Person, "client">[]) ?? []).map((p) => ({ ...p, client: true })), ...((suppliers?.data as Omit<Person, "client">[]) ?? []).map((p) => ({ ...p, client: false }))].filter((p) => isAddress(p.email?.trim() ?? ""));
        const found = mail.who ? rank(book, mail.who, (p) => p.full_name) : [];
        // uno solo, o uno che corrisponde meglio degli altri
        const one = found.length === 1 || (found.length > 1 && found[1].score < found[0].score - 0.001) ? found[0].row : null;
        const style = mine?.learn ? mailStyles(mine.rows)[mail.lang] : undefined;
        const text = mailText(mail, { client: one?.client ? one.full_name.trim() : undefined, signature, style });
        return {
          kind: "mail",
          mail: {
            gmail: gmail ?? (canLink ? "" : undefined),
            to: one ? one.email!.trim() : mail.to.join(", "),
            subject: mail.subject,
            text,
            drafted: { text, lang: mail.lang },
            people: !one && found.length ? found.slice(0, MAX_ITEMS).map(({ row }) => ({ name: row.full_name, email: row.email!.trim() })) : undefined,
            unknown: mail.who && !found.length ? mail.who : undefined,
          },
        };
      }
      case "excel": {
        if (intent.list) return { kind: "file", label: t(`fileExcel_${intent.list}`), href: excelHref(intent.list), note: intent.list === "clienti" ? t("fileExcelClients") : undefined };
        return { kind: "answer", text: t("fileExcelWhich"), rows: (["clienti", "viaggi", "preventivi", "pagamenti"] as const).map((l) => ({ label: t(`fileExcel_${l}`), href: excelHref(l) })) };
      }

      // ——— strumenti di Zefiro (AI): si apre la schermata giusta, la stellina avvisa che userà l'AI ———
      case "tripTool": {
        const picked = await pickTrip(ctx, intent.tripQuery);
        if ("choices" in picked) return { kind: "choices", items: picked.choices.map((c) => ({ ...c, href: `${c.href}?zefiro=${intent.tool}` })) };
        if ("none" in picked) return { kind: "none", reason: "noTrip" };
        return { kind: "go", href: TRIP_TOOL_PATH(picked.trip.id, intent.tool), label: t("aiOpenTool", { trip: picked.trip.title }), ai: true };
      }
      case "newTripAi":
        return { kind: "go", href: `/dashboard/trips/new?zefiro=genera&brief=${encodeURIComponent(intent.brief)}`, label: t("aiOpenNewTrip"), ai: true };

      // ——— «come si fa…?»: prima le risposte già date dal team, poi il manuale con l'AI ———
      case "help": {
        if (await isKept(supabase, companyId, intent.question, lang)) return { kind: "web", q: intent.question };
        const res = await askHelp({ question: intent.question, page: null, context: "zefiro-bar" });
        if (!res.ok) return { kind: "none", reason: "error" };
        if (res.answer) return { kind: "answer", text: res.answer, ai: res.source === "ai" };
        return { kind: "answer", text: t("helpForwarded"), askWeb: true };
      }

      // ——— una domanda sul mondo: prima quelle approvate, poi le schede dei paesi (gratis), poi internet ———
      case "web": {
        const guide = intent.sure || (await isKept(supabase, companyId, intent.question, lang)) ? null : countryAnswer(intent.question, lang);
        return guide ? { kind: "answer", text: guide } : { kind: "web", q: intent.question };
      }

      case "searches":
        return { kind: "searches" };

      // ——— domande libere: prima la ricerca normale, poi (solo se serve) l'AI ———
      case "ai": {
        if (intent.search) {
          const found = await basic(intent.search, supabase, companyId, currentTripId);
          if (found.kind === "choices" && !found.approx) return found;
        }
        return await askAi(ctx, intent.question, today);
      }

      default: {
        const result = await basic(intent, supabase, companyId, currentTripId);
        if (result.kind === "none" && result.reason !== "signedOut" && result.reason !== "error") {
          if (await isKept(supabase, companyId, text, lang)) return { kind: "web", q: text.trim().slice(0, 300) };
          const guide = countryAnswer(text, await getProLang());
          if (guide) return { kind: "answer", text: guide };
        }
        // frase lunga che non corrisponde a nulla: meglio provare con l'AI che rispondere «non trovo»
        if (result.kind === "none" && (result.reason === "noMatch" || result.reason === "noPerson" || result.reason === "noTrip") && text.trim().split(/\s+/).length >= 4) {
          return await askAi(ctx, text.trim().slice(0, 500), today);
        }
        return result;
      }
    }
  } catch (error) {
    // il redirect di Next non è un errore
    if (error && typeof error === "object" && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("[zefiro-bar]", error);
    return { kind: "none", reason: "error" };
  }
}

async function askAi(ctx: QueryCtx, question: string, today: string): Promise<CommandResult> {
  // una risposta già approvata (0123), poi le schede dei paesi: gratis
  if (await isKept(ctx.supabase, ctx.companyId, question, await getProLang())) return { kind: "web", q: question.slice(0, 300) };
  const guide = countryAnswer(question, await getProLang());
  if (guide) return { kind: "answer", text: guide };
  const res = await askZefiroAgent(ctx, question, today);
  if (res.ok && res.web) return { kind: "web", q: question.slice(0, 300) };
  if (!res.ok) return { kind: "none", reason: res.reason === "error" ? "error" : res.reason, message: res.reason === "error" ? ctx.t("aiNoAnswer") : undefined };
  return { kind: "answer", text: res.text, rows: res.rows.length ? res.rows : undefined, ai: true };
}

// ——— Esecuzione delle azioni confermate ———
export async function confirmZefiroAction(payload: ConfirmPayload): Promise<CommandResult> {
  try {
    const user = await getCachedUser();
    if (!user) return { kind: "none", reason: "signedOut" };
    const supabase = await createClient();
    const companyId = await companyIdOf(user.id);
    const { t } = await getProTexts(ZCMD_TEXTS);
    const err: CommandResult = { kind: "none", reason: "error", message: t("errAction") };

    if (payload.type === "newClient") {
      const name = String(payload.name ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
      if (!name) return err;
      const phone = payload.phone ? String(payload.phone).trim().slice(0, 60) : null;
      const email = payload.email ? String(payload.email).trim().slice(0, 200) : null;
      const { data, error } = await supabase.from("clients").insert({ owner_id: companyId, full_name: name, phone, email }).select("id").single();
      if (error || !data) {
        console.error("[zefiro-bar] nuovo cliente", error?.message);
        return err;
      }
      revalidatePath("/dashboard/clients");
      return { kind: "done", text: t("doneClient"), href: `/dashboard/clients/${(data as { id: string }).id}` };
    }

    if (payload.type === "duplicate") {
      const { data } = await supabase.from("trips").select("id").eq("id", String(payload.tripId)).eq("owner_id", companyId).maybeSingle();
      if (!data) return err;
      // finisce con un redirect alla copia: non va intercettato
      await duplicateTripAsVariant((data as { id: string }).id);
      return { kind: "done", text: "" };
    }

    if (payload.type === "confirmService") {
      const ids = Array.isArray(payload.ids) ? payload.ids.filter((x) => typeof x === "string").slice(0, 50) : [];
      if (!ids.length) return err;
      const res = await setOpsStatus(ids, "confermato");
      if (!res.ok) return err;
      return { kind: "done", text: t("doneService", { n: ids.length }), href: "/dashboard/operativo" };
    }
    return err;
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_REDIRECT")) throw error;
    console.error("[zefiro-bar] azione", error);
    return { kind: "none", reason: "error" };
  }
}
