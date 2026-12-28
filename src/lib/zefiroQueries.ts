import { agencyClients, agencyTrips } from "@/lib/fetchAll";
import type { createClient } from "@/lib/supabase/server";
import { decryptField } from "@/lib/encryption";
import { romeToday } from "@/lib/destinationInfo";
import { formatEuro } from "@/lib/price";
import { budgetLeft, budgetTotal, tripTotal } from "@/lib/tripMoney";
import { agencyMoney, tripMoney } from "@/lib/tripMoneyData";
import { getTeamPeople } from "@/lib/team";
import type { Trip } from "@/lib/types";
import { closedLastYear, sortQuotes, STALE_DAYS, type Quote } from "@/lib/salesPhase";
import { loadQuotes } from "@/lib/salesData";
import { SALES_TEXTS } from "@/components/sales/sales.texts";
import { callText, whyText } from "@/components/sales/whyText";
import { makeT, type TFn } from "@/lib/i18n/texts";
import type { ZCMD_TEXTS } from "@/components/zefiroCommand.texts";
import { matchScore, type ActKind, type DayRef, type Intent, type Period, type QuotesAsk } from "@/lib/zefiroCommand";
import type { Choice, CommandResult, ListRow } from "@/lib/zefiroTypes";

// Le domande della barra di Zefiro che si risolvono leggendo i dati dell'agenzia: nessuna AI, costo zero.
// Tutte le letture passano dall'utente collegato (permessi del database): ognuno vede solo i dati della sua agenzia.

type Sb = Awaited<ReturnType<typeof createClient>>;
export type QueryCtx = {
  supabase: Sb;
  companyId: string;
  lang: "it" | "en";
  locale: string;
  t: TFn<typeof ZCMD_TEXTS>;
  currentTripId: string | null;
};

const MAX_ROWS = 30;

// ——— date ———
const DAY = 86_400_000;
const num = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (date: string, n: number) => iso(num(date) + n * DAY);
const monthStart = (date: string, offset = 0) => {
  const [y, m] = date.split("-").map(Number);
  return iso(Date.UTC(y, m - 1 + offset, 1));
};
const monthEnd = (date: string, offset = 0) => addDays(monthStart(date, offset + 1), -1);
const fmtDate = (date: string, locale: string) => new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
const fmtDayMonth = (date: string, locale: string) => new Date(`${date.slice(0, 10)}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" });

export function periodRange(period: Period, today: string): [string, string] {
  switch (period) {
    case "today": return [today, today];
    case "tomorrow": return [addDays(today, 1), addDays(today, 1)];
    case "week": return [today, addDays(today, 6)];
    case "month": return [today, monthEnd(today)];
    case "nextMonth": return [monthStart(today, 1), monthEnd(today, 1)];
    case "overdue": return ["1970-01-01", addDays(today, -1)];
    default: return [today, addDays(today, 60)];
  }
}
function periodLabel(period: Period, t: QueryCtx["t"]) {
  const map = { today: "pToday", tomorrow: "pTomorrow", week: "pWeek", month: "pMonth", nextMonth: "pNextMonth", upcoming: "pUpcoming", overdue: "pOverdue" } as const;
  return t(map[period]);
}

// ——— viaggi ———
type TripRow = Trip & { clientName?: string };

async function clientNames(ctx: QueryCtx, ids: (string | null)[]): Promise<Map<string, string>> {
  const list = [...new Set(ids.filter((x): x is string => !!x))].slice(0, 80);
  if (!list.length) return new Map();
  const { data } = await ctx.supabase.from("clients").select("id, full_name").eq("owner_id", ctx.companyId).in("id", list);
  return new Map(((data as { id: string; full_name: string }[]) ?? []).map((c) => [c.id, c.full_name]));
}

const tripHref = (id: string) => `/dashboard/trips/${id}`;
const dayHref = (id: string, n: number) => `/dashboard/trips/${id}?giorno=${n}#itinerario`;

/** Trova «il viaggio di cui si parla»: quello scritto, oppure quello aperto in questo momento. */
export async function pickTrip(ctx: QueryCtx, tripQuery: string): Promise<{ trip: TripRow } | { choices: Choice[] } | { none: true }> {
  if (!tripQuery) {
    if (!ctx.currentTripId) return { none: true };
    const { data } = await ctx.supabase.from("trips").select("*").eq("id", ctx.currentTripId).eq("owner_id", ctx.companyId).maybeSingle();
    return data ? { trip: data as TripRow } : { none: true };
  }
  const [{ data: trips }, { data: clients }] = await Promise.all([
    agencyTrips<TripRow>(ctx.supabase, ctx.companyId, "*"),
    agencyClients(ctx.supabase, ctx.companyId, "id, full_name"),
  ]);
  const names = new Map(((clients as { id: string; full_name: string }[]) ?? []).map((c) => [c.id, c.full_name]));
  const ranked = trips
    .map((trip) => ({ trip: { ...trip, clientName: trip.client_id ? names.get(trip.client_id) ?? "" : "" }, ...matchScore(tripQuery, `${trip.title} ${trip.destination ?? ""} ${trip.client_id ? names.get(trip.client_id) ?? "" : ""}`) }))
    .filter((r) => r.full)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length) return { none: true };
  if (ranked.length === 1 || ranked[1].score < ranked[0].score - 0.001) return { trip: ranked[0].trip };
  return {
    choices: ranked.slice(0, 6).map((r) => ({ type: "trip" as const, label: r.trip.title, href: tripHref(r.trip.id), sub: r.trip.clientName || r.trip.destination || undefined, date: r.trip.start_date })),
  };
}

function noTrip(): CommandResult {
  return { kind: "none", reason: "noTrip" };
}

type DayWithActs = { id: string; day_date: string | null; day_order: number; title: string | null; activities: { id: string; title: string; start_time: string | null; location: string | null; activity_type: string; activity_order: number }[] };

async function loadDays(ctx: QueryCtx, tripId: string): Promise<DayWithActs[]> {
  const { data } = await ctx.supabase.from("trip_days").select("id, day_date, day_order, title, activities(id, title, start_time, location, activity_type, activity_order)").eq("trip_id", tripId).order("day_order", { ascending: true });
  return ((data as DayWithActs[]) ?? []).map((d) => ({ ...d, activities: [...(d.activities ?? [])].sort((a, b) => (a.start_time ?? "99").localeCompare(b.start_time ?? "99") || a.activity_order - b.activity_order) }));
}

export function dayIndexOf(days: { day_date: string | null }[], ref: DayRef): number | null {
  if ("n" in ref) return ref.n >= 1 && ref.n <= days.length ? ref.n : null;
  if ("last" in ref) return days.length || null;
  const i = days.findIndex((d) => d.day_date && Number(d.day_date.slice(5, 7)) === ref.month && Number(d.day_date.slice(8, 10)) === ref.day);
  return i >= 0 ? i + 1 : null;
}

const ACT_TITLE = { volo: "actVolo", alloggio: "actAlloggio", transfer: "actTransfer", treno: "actTreno", traghetto: "actTraghetto", crociera: "actCrociera", ristorante: "actRistorante" } as const;

/** Elenco delle attività di un viaggio: di un giorno, di un tipo (voli, hotel…) o tutte. */
export async function tripActivities(ctx: QueryCtx, tripQuery: string, opts: { act?: ActKind; day?: DayRef | null }): Promise<CommandResult> {
  const picked = await pickTrip(ctx, tripQuery);
  if ("choices" in picked) return { kind: "choices", items: picked.choices };
  if ("none" in picked) return noTrip();
  const { trip } = picked;
  const days = await loadDays(ctx, trip.id);
  let only: number | null = null;
  if (opts.day) {
    only = dayIndexOf(days, opts.day);
    if (only === null) return { kind: "none", reason: "dayOutOfRange", days: days.length };
  }
  const rows: ListRow[] = [];
  days.forEach((d, index) => {
    const n = index + 1;
    if (only !== null && n !== only) return;
    for (const a of d.activities) {
      if (opts.act && a.activity_type !== opts.act) continue;
      const when = [only === null ? ctx.t("dayLabel", { n }) + (d.day_date ? ` · ${fmtDayMonth(d.day_date, ctx.locale)}` : "") : null, a.start_time?.slice(0, 5), a.location].filter(Boolean).join(" · ");
      rows.push({ label: a.title, sub: when || undefined, href: dayHref(trip.id, n) });
    }
  });
  const title = only !== null && !opts.act ? ctx.t("tDay", { trip: trip.title, n: only }) : opts.act ? ctx.t("tActs", { kind: ctx.t(ACT_TITLE[opts.act]), trip: trip.title }) : trip.title;
  return { kind: "list", title, rows: rows.slice(0, MAX_ROWS), more: Math.max(0, rows.length - MAX_ROWS), empty: opts.act ? ctx.t("emptyActs") : ctx.t("emptyDay") };
}

async function tripFact(ctx: QueryCtx, intent: Extract<Intent, { kind: "query" }>): Promise<CommandResult> {
  const picked = await pickTrip(ctx, intent.tripQuery);
  if ("choices" in picked) return { kind: "choices", items: picked.choices };
  if ("none" in picked) return noTrip();
  const { trip } = picked;
  const name = trip.title;
  let text = "";
  switch (intent.field) {
    case "start":
      text = trip.start_date ? ctx.t("factStart", { trip: name, date: fmtDate(trip.start_date, ctx.locale) }) : ctx.t("factNoDate", { trip: name });
      break;
    case "end":
      text = trip.end_date ? ctx.t("factEnd", { trip: name, date: fmtDate(trip.end_date, ctx.locale) }) : ctx.t("factNoDate", { trip: name });
      break;
    case "duration": {
      const { count } = await ctx.supabase.from("trip_days").select("id", { count: "exact", head: true }).eq("trip_id", trip.id);
      const n = count || (trip.start_date && trip.end_date ? Math.round((num(trip.end_date) - num(trip.start_date)) / DAY) + 1 : 0);
      text = n ? ctx.t("factDuration", { trip: name, n }) : ctx.t("factNoDate", { trip: name });
      break;
    }
    case "price": {
      const total = tripTotal(trip, await tripMoney(ctx.supabase, trip.id));
      text = total !== null ? ctx.t("factPrice", { trip: name, price: formatEuro(total, ctx.locale) }) : ctx.t("factNoPrice", { trip: name });
      break;
    }
    case "budget": {
      const money = await tripMoney(ctx.supabase, trip.id);
      const budget = budgetTotal(money);
      const total = tripTotal(trip, money);
      const left = budgetLeft(budget, total);
      const euro = (v: number) => formatEuro(v, ctx.locale);
      if (budget === null) text = ctx.t("factNoBudget", { trip: name });
      else if (left === null || total === null) text = ctx.t("factBudget", { trip: name, budget: euro(budget) });
      else text = ctx.t(left < 0 ? "factBudgetOver" : "factBudgetLeft", { trip: name, budget: euro(budget), total: euro(total), diff: euro(Math.abs(left)) });
      break;
    }
    case "assigned": {
      const people = await getTeamPeople();
      const who = people.find((p) => p.id === trip.assigned_to)?.name;
      text = who ? ctx.t("factAssigned", { trip: name, name: who }) : ctx.t("factNobody", { trip: name });
      break;
    }
    default:
      text = name;
  }
  return { kind: "answer", text, href: tripHref(trip.id) };
}

async function tripList(ctx: QueryCtx, title: string, filter: (q: ReturnType<Sb["from"]>) => unknown, keep?: (row: TripRow) => boolean): Promise<CommandResult> {
  const base = ctx.supabase.from("trips").select("*").eq("owner_id", ctx.companyId);
  const { data } = (await (filter(base as never) as PromiseLike<{ data: TripRow[] | null }>)) as { data: TripRow[] | null };
  const rows = keep ? (data ?? []).filter(keep) : (data ?? []);
  const names = await clientNames(ctx, rows.map((r) => r.client_id));
  const out: ListRow[] = rows.slice(0, MAX_ROWS).map((r) => ({
    label: r.title,
    sub: [r.client_id ? names.get(r.client_id) : null, r.start_date ? fmtDate(r.start_date, ctx.locale) : null, r.destination].filter(Boolean).join(" · ") || undefined,
    href: tripHref(r.id),
  }));
  return { kind: "list", title, rows: out, more: Math.max(0, rows.length - MAX_ROWS) };
}

// ——— preventivi per fase ———
async function quotesList(ctx: QueryCtx, ask: QuotesAsk, today: string): Promise<CommandResult> {
  const { quotes } = await loadQuotes(ctx.supabase, ctx.companyId, today);
  const live = quotes.filter((q) => !q.departed);
  const isOpen = (q: Quote) => q.phase !== "vinto" && q.phase !== "perso";
  const list =
    ask === "aperti" ? live.filter(isOpen) : ask === "richiamare" ? live.filter((q) => q.stale) : (ask === "vinto" || ask === "perso" ? closedLastYear(quotes, today) : live).filter((q) => q.phase === ask);
  const rows = sortQuotes(ask === "vinto" || ask === "perso" || ask === "da_inviare" ? ask : "inviato", list);
  const st = makeT(SALES_TEXTS, ctx.lang);
  return {
    kind: "list",
    title: ctx.t(`tQuotes_${ask}`, { n: STALE_DAYS }),
    rows: rows.slice(0, MAX_ROWS).map((q) => ({
      label: q.title,
      sub: [q.client, ask === "aperti" || ask === "richiamare" ? st(q.phase) : null, q.price === null ? null : formatEuro(q.price, ctx.locale), q.callOn ? callText(st, q.callOn, today, ctx.locale) : null, whyText(st, q, q.days)].filter(Boolean).join(" · "),
      href: tripHref(q.id),
      tone: q.stale ? ("alert" as const) : undefined,
    })),
    more: Math.max(0, rows.length - MAX_ROWS),
  };
}

// ——— persone: compleanni e scadenze dei documenti ———
type ClientDates = { id: string; full_name: string; date_of_birth: string | null; passport_expiry: string | null; id_card_expiry: string | null };
const safeDecrypt = (v: string | null) => {
  try {
    const out = decryptField(v);
    return out && /^\d{4}-\d{2}-\d{2}/.test(out) ? out.slice(0, 10) : null;
  } catch {
    return null;
  }
};
async function loadClientDates(ctx: QueryCtx): Promise<ClientDates[]> {
  const { data } = await agencyClients(ctx.supabase, ctx.companyId, "id, full_name, date_of_birth, passport_expiry, id_card_expiry");
  return ((data as ClientDates[]) ?? []).map((c) => ({ ...c, date_of_birth: safeDecrypt(c.date_of_birth), passport_expiry: safeDecrypt(c.passport_expiry), id_card_expiry: safeDecrypt(c.id_card_expiry) }));
}

function daysToNextBirthday(dob: string, today: string): number {
  const [ty] = today.split("-").map(Number);
  const [, m, d] = dob.split("-").map(Number);
  let next = Date.UTC(ty, m - 1, d);
  if (next < num(today)) next = Date.UTC(ty + 1, m - 1, d);
  return Math.round((next - num(today)) / DAY);
}

async function birthdays(ctx: QueryCtx, period: Period, today: string): Promise<CommandResult> {
  const clients = await loadClientDates(ctx);
  const [ty, tm] = today.split("-").map(Number);
  const items: { c: ClientDates; n: number; age: number }[] = [];
  for (const c of clients) {
    if (!c.date_of_birth) continue;
    const [by, bm, bd] = c.date_of_birth.split("-").map(Number);
    const n = daysToNextBirthday(c.date_of_birth, today);
    const nextYear = ty + (num(today) > Date.UTC(ty, bm - 1, bd) ? 1 : 0);
    let keep = false;
    if (period === "month") keep = bm === tm;
    else if (period === "nextMonth") keep = bm === (tm % 12) + 1;
    else if (period === "today") keep = n === 0;
    else if (period === "tomorrow") keep = n === 1;
    else if (period === "week") keep = n <= 6;
    else keep = n <= 60;
    if (keep) items.push({ c, n: period === "month" || period === "nextMonth" ? bd : n, age: nextYear - by });
  }
  items.sort((a, b) => a.n - b.n);
  const rows: ListRow[] = items.slice(0, MAX_ROWS).map(({ c, age }) => ({
    label: c.full_name,
    sub: `${fmtDayMonth(c.date_of_birth!, ctx.locale)}${age > 0 && age < 120 ? ` · ${ctx.t("turns", { n: age })}` : ""}`,
    href: `/dashboard/clients/${c.id}`,
    tag: daysToNextBirthday(c.date_of_birth!, today) === 0 ? ctx.t("isToday") : undefined,
    tone: daysToNextBirthday(c.date_of_birth!, today) === 0 ? "ok" : undefined,
  }));
  return { kind: "list", title: ctx.t("tBirthdays", { when: periodLabel(period, ctx.t) }), rows, more: Math.max(0, items.length - MAX_ROWS) };
}

async function docExpiry(ctx: QueryCtx, intent: Extract<Intent, { kind: "query" }>, today: string): Promise<CommandResult> {
  const months = intent.months ?? 6;
  const limit = (() => {
    const [y, m, d] = today.split("-").map(Number);
    return iso(Date.UTC(y, m - 1 + months, d));
  })();
  const onlyExpired = intent.period === "overdue";
  const clients = await loadClientDates(ctx);
  const found: { c: ClientDates; kind: "docPassport" | "docId"; date: string }[] = [];
  for (const c of clients) {
    if (intent.docs !== "idcard" && c.passport_expiry) found.push({ c, kind: "docPassport", date: c.passport_expiry });
    if (intent.docs !== "passport" && c.id_card_expiry) found.push({ c, kind: "docId", date: c.id_card_expiry });
  }
  const filtered = found.filter((f) => (onlyExpired ? f.date < today : f.date <= limit)).sort((a, b) => a.date.localeCompare(b.date));
  const rows: ListRow[] = filtered.slice(0, MAX_ROWS).map((f) => ({
    label: f.c.full_name,
    sub: `${ctx.t(f.kind)} · ${f.date < today ? ctx.t("expiredOn", { date: fmtDate(f.date, ctx.locale) }) : ctx.t("expiresOn", { date: fmtDate(f.date, ctx.locale) })}`,
    href: `/dashboard/clients/${f.c.id}`,
    tone: f.date < today ? "alert" : undefined,
  }));
  return { kind: "list", title: onlyExpired ? ctx.t("tDocsExpired") : ctx.t("tDocs", { n: months }), rows, more: Math.max(0, filtered.length - MAX_ROWS) };
}

// ——— operativo, pagamenti, messaggi ———
type Joined<T> = T & { trips?: { id: string; title: string; start_date?: string | null } | { id: string; title: string; start_date?: string | null }[] | null };
const joinedTrip = <T extends { trips?: unknown }>(row: T) => {
  const t = row.trips as { id: string; title: string } | { id: string; title: string }[] | null | undefined;
  return Array.isArray(t) ? t[0] : t ?? null;
};

export async function runQuery(ctx: QueryCtx, intent: Extract<Intent, { kind: "query" }>): Promise<CommandResult> {
  const today = romeToday();
  const { t } = ctx;
  switch (intent.q) {
    case "tripFact":
      return tripFact(ctx, intent);
    case "tripActs":
      return tripActivities(ctx, intent.tripQuery, { act: intent.act, day: intent.day });
    case "departures": {
      const period = intent.period ?? "upcoming";
      const [from, to] = periodRange(period, today);
      return tripList(ctx, t("tDepartures", { when: periodLabel(period, t) }), (q) => (q as never as { gte: (c: string, v: string) => { lte: (c: string, v: string) => { order: (c: string, o: object) => { limit: (n: number) => unknown } } } }).gte("start_date", from).lte("start_date", to).order("start_date", { ascending: true }).limit(60));
    }
    case "tripsDraft":
      return tripList(ctx, t("tDraft"), (q) => (q as never as { eq: (c: string, v: boolean) => { order: (c: string, o: object) => { limit: (n: number) => unknown } } }).eq("is_published", false).order("created_at", { ascending: false }).limit(60));
    case "tripsNoPrice": {
      const money = await agencyMoney(ctx.supabase, ctx.companyId);
      return tripList(ctx, t("tNoPrice"), (q) => (q as never as { or: (f: string) => { order: (c: string, o: object) => { limit: (n: number) => unknown } } }).or(`start_date.gte.${today},start_date.is.null`).order("start_date", { ascending: true }).limit(200), (r) => tripTotal(r, money.get(r.id)) === null);
    }
    case "tripsPending":
      return tripList(ctx, t("tPending"), (q) => (q as never as { eq: (c: string, v: string) => { order: (c: string, o: object) => { limit: (n: number) => unknown } } }).eq("approval_status", "pending").order("start_date", { ascending: true }).limit(60));
    case "tripsChanges":
      return tripList(ctx, t("tChanges"), (q) => (q as never as { eq: (c: string, v: string) => { order: (c: string, o: object) => { limit: (n: number) => unknown } } }).eq("approval_status", "changes_requested").order("start_date", { ascending: true }).limit(60));
    case "quotes":
      return quotesList(ctx, intent.quotes ?? "aperti", today);
    case "birthdays":
      return birthdays(ctx, intent.period ?? "month", today);
    case "docExpiry":
      return docExpiry(ctx, intent, today);
    case "ops": {
      const period = intent.period ?? "today";
      const [from, to] = periodRange(period, today);
      const { data } = await ctx.supabase.from("ops_rows").select("id, service_date, client, supplier, pax, service, meeting_time").eq("owner_id", ctx.companyId).gte("service_date", from).lte("service_date", to).order("service_date", { ascending: true }).order("meeting_time", { ascending: true }).limit(80);
      const list = (data as { id: string; service_date: string; client: string; supplier: string; pax: string; service: string; meeting_time: string }[]) ?? [];
      return {
        kind: "list",
        title: t("tOps", { when: periodLabel(period, t) }),
        rows: list.slice(0, MAX_ROWS).map((r) => ({ label: r.service || r.supplier || "—", sub: [fmtDate(r.service_date, ctx.locale), r.meeting_time, r.client, r.supplier && r.service ? r.supplier : null].filter(Boolean).join(" · "), href: `/dashboard/operativo?d=${r.service_date}` })),
        more: Math.max(0, list.length - MAX_ROWS),
      };
    }
    case "opsToConfirm": {
      const { data } = await ctx.supabase.from("ops_rows").select("id, service_date, client, supplier, service, meeting_time").eq("owner_id", ctx.companyId).eq("status", "da_confermare").gte("service_date", today).order("service_date", { ascending: true }).limit(80);
      const list = (data as { id: string; service_date: string; client: string; supplier: string; service: string; meeting_time: string }[]) ?? [];
      return {
        kind: "list",
        title: t("tOpsToConfirm"),
        rows: list.slice(0, MAX_ROWS).map((r) => ({ label: r.service || r.supplier || "—", sub: [fmtDate(r.service_date, ctx.locale), r.meeting_time, r.client, r.supplier].filter(Boolean).join(" · "), href: `/dashboard/operativo?d=${r.service_date}` })),
        more: Math.max(0, list.length - MAX_ROWS),
      };
    }
    case "servicesToBook": {
      const { data } = await ctx.supabase.from("trip_services").select("id, title, status, trip_id, trips!inner(id, title, start_date, owner_id)").eq("trips.owner_id", ctx.companyId).in("status", ["da_prenotare", "richiesto"]).limit(120);
      const list = ((data as Joined<{ id: string; title: string; status: string; trip_id: string }>[]) ?? []).map((r) => ({ r, trip: joinedTrip(r) as { id: string; title: string; start_date?: string | null } | null })).filter((x) => x.trip && (!x.trip.start_date || x.trip.start_date >= today));
      list.sort((a, b) => (a.trip!.start_date ?? "9").localeCompare(b.trip!.start_date ?? "9"));
      return {
        kind: "list",
        title: t("tToBook"),
        rows: list.slice(0, MAX_ROWS).map(({ r, trip }) => ({ label: r.title, sub: [trip!.title, trip!.start_date ? fmtDate(trip!.start_date, ctx.locale) : null].filter(Boolean).join(" · "), href: tripHref(trip!.id) })),
        more: Math.max(0, list.length - MAX_ROWS),
      };
    }
    case "payments": {
      const period = intent.period ?? "overdue";
      const [from, to] = periodRange(period, today);
      let q = ctx.supabase.from("trip_payments").select("id, trip_id, direction, amount, due_date, trips!inner(id, title, owner_id)").eq("trips.owner_id", ctx.companyId).is("paid_date", null).not("due_date", "is", null).gte("due_date", from).lte("due_date", to);
      if (intent.direction) q = q.eq("direction", intent.direction);
      const { data } = await q.order("due_date", { ascending: true }).limit(120);
      const list = (data as Joined<{ id: string; direction: string; amount: number; due_date: string }>[]) ?? [];
      const title = intent.direction === "incasso" ? "tPayCollect" : intent.direction === "pagamento" ? "tPayPay" : "tPayBoth";
      return {
        kind: "list",
        title: t(title, { when: periodLabel(period, t) }),
        rows: list.slice(0, MAX_ROWS).map((r) => ({
          label: joinedTrip(r)?.title ?? "—",
          sub: `${formatEuro(Number(r.amount), ctx.locale)} ${r.direction === "incasso" ? t("collectWord") : t("payWord")} · ${t("dueOn", { date: fmtDate(r.due_date, ctx.locale) })}`,
          href: joinedTrip(r) ? tripHref(joinedTrip(r)!.id) : undefined,
          tone: r.due_date < today ? ("alert" as const) : undefined,
        })),
        more: Math.max(0, list.length - MAX_ROWS),
      };
    }
    case "unreadMessages": {
      const { data } = await ctx.supabase.from("trip_messages").select("trip_id, trips!inner(id, title, owner_id)").eq("trips.owner_id", ctx.companyId).eq("author_role", "client").is("read_at", null).limit(500);
      const count = new Map<string, { title: string; n: number }>();
      for (const r of (data as Joined<{ trip_id: string }>[]) ?? []) {
        const tr = joinedTrip(r);
        if (!tr) continue;
        const cur = count.get(tr.id) ?? { title: tr.title, n: 0 };
        cur.n++;
        count.set(tr.id, cur);
      }
      const rows = [...count.entries()].sort((a, b) => b[1].n - a[1].n).map(([id, v]) => ({ label: v.title, sub: t("unreadCount", { n: v.n }), href: tripHref(id) }));
      return { kind: "list", title: t("tUnread"), rows: rows.slice(0, MAX_ROWS) };
    }
  }
}
