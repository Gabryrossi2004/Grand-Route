// Fasi di vendita dei preventivi: da inviare → inviato → in trattativa → vinto o perso.
// A schermo si leggono «Confermato» e «Non confermato» (scelta di Gabriele): «vinto» e «perso» sono solo i nomi nel codice e nel database.
// La fase si ricava da sola da quello che succede nel viaggio (nessuna AI, nessun lavoro in più per l'agenzia);
// quella scelta a mano sta nella tabella trip_sales (migrazione 0108) e vale finché non succede qualcosa di nuovo.
// Puro e senza dipendenze dal server: lo usano le pagine, il riepilogo in Home, Zefiro e le prove.

import { budgetTotal, tripTotal, type TripMoney } from "@/lib/tripMoney";
import type { Trip } from "@/lib/types";

export const PHASES = ["da_inviare", "inviato", "trattativa", "vinto", "perso"] as const;
export type Phase = (typeof PHASES)[number];
export const OPEN_PHASES = ["da_inviare", "inviato", "trattativa"] as const satisfies readonly Phase[];

export const LOST_REASONS = ["prezzo", "concorrenza", "rinuncia", "date", "silenzio", "altro"] as const;
export type LostReason = (typeof LOST_REASONS)[number];

/** Dopo quanti giorni senza novità un preventivo già inviato va ricontattato. */
export const STALE_DAYS = 5;

export const isPhase = (v: unknown): v is Phase => typeof v === "string" && (PHASES as readonly string[]).includes(v);
export const isLostReason = (v: unknown): v is LostReason => typeof v === "string" && (LOST_REASONS as readonly string[]).includes(v);

export type SalesTrip = Pick<Trip, "id" | "title" | "destination" | "client_id" | "group_id" | "start_date" | "end_date" | "created_at" | "assigned_to" | "price_mode" | "price_amount" | "price_net" | "price_commission"> & {
  itinerary_stage?: string | null;
  approval_status?: string | null;
  approval_updated_at?: string | null;
  client_notified_at?: string | null;
};
/** Le colonne dei viaggi che servono qui. */
export const SALES_TRIP_COLUMNS =
  "id, title, destination, client_id, group_id, start_date, end_date, created_at, assigned_to, price_mode, price_amount, price_net, price_commission, itinerary_stage, approval_status, approval_updated_at, client_notified_at";

export type SalesRow = { trip_id: string; phase: Phase; lost_reason: LostReason | null; note: string | null; auto_key: string; set_at: string; set_by?: string | null };

/** Il giorno scelto dall'agenzia per richiamare il cliente (tabella trip_callbacks, migrazione 0116). */
export type CallbackRow = { trip_id: string; call_on: string; set_at: string };

// Perché il viaggio è in quella fase
export type Why = "finale" | "approvato" | "incasso" | "modifiche" | "in_approvazione" | "email" | "niente" | "mano";
type Auto = { phase: Phase | null; at: string | null; why: Why };

const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : 0);

/**
 * La fase che risulta da sola. firstIncome = data del primo incasso ricevuto (AAAA-MM-GG).
 * null = non è un preventivo: viaggio senza cliente (di solito un modello) o già partito quando è stato inserito (storico).
 */
export function autoPhase(trip: SalesTrip, firstIncome: string | null = null): Auto {
  const history = Boolean(trip.start_date && trip.start_date < trip.created_at.slice(0, 10));
  if (history) return { phase: null, at: null, why: "niente" };
  if (trip.approval_status === "approved") return { phase: "vinto", at: trip.approval_updated_at ?? null, why: "approvato" };
  if (firstIncome) return { phase: "vinto", at: firstIncome, why: "incasso" };
  if (trip.itinerary_stage === "finale") return { phase: "vinto", at: null, why: "finale" };
  const asked = trip.approval_updated_at ?? null;
  const mailed = trip.client_notified_at ?? null;
  // il cliente ha chiesto modifiche; se dopo il viaggio gli è stato rimandato, tocca di nuovo a lui
  if (trip.approval_status === "changes_requested" && time(mailed) <= time(asked)) return { phase: "trattativa", at: asked, why: "modifiche" };
  if (trip.approval_status === "pending" && time(mailed) <= time(asked)) return { phase: "inviato", at: asked, why: "in_approvazione" };
  if (mailed) return { phase: "inviato", at: mailed, why: "email" };
  if (trip.approval_status === "pending") return { phase: "inviato", at: asked, why: "in_approvazione" };
  return { phase: trip.client_id ? "da_inviare" : null, at: null, why: "niente" };
}

/** Riassunto di «com'è adesso»: si salva con la scelta a mano, per accorgersi se dopo succede qualcosa. */
export function autoKey(auto: Auto): string {
  return auto.why === "niente" ? "-" : `${auto.why}:${auto.at ? time(auto.at) : 0}`;
}

export type PhaseNow = { phase: Phase | null; since: string | null; why: Why; manual: boolean; lostReason: LostReason | null; note: string | null };

/** La fase di adesso: quella scelta a mano, se non è successo altro dopo; «vinto» messo a mano resta sempre. */
export function phaseNow(trip: SalesTrip, row: SalesRow | null | undefined, firstIncome: string | null = null): PhaseNow {
  const auto = autoPhase(trip, firstIncome);
  if (row && (row.phase === "vinto" || row.auto_key === autoKey(auto)))
    return { phase: row.phase, since: row.set_at, why: "mano", manual: true, lostReason: row.phase === "perso" ? row.lost_reason : null, note: row.note };
  return { phase: auto.phase, since: auto.at, why: auto.why, manual: false, lostReason: null, note: null };
}

/**
 * Il giorno in cui richiamare il cliente, se l'agenzia l'ha scelto: vale al posto dei STALE_DAYS giorni.
 * È passato quando da quel giorno in poi è successo qualcosa (viaggio rimandato, risposta, fase cambiata): si torna alla regola dei giorni.
 */
export function callDay(row: Pick<CallbackRow, "call_on" | "set_at"> | null | undefined, now: Pick<PhaseNow, "phase" | "since">): string | null {
  if (!row || !now.phase || now.phase === "vinto" || now.phase === "perso") return null;
  if (now.since && time(now.since) > time(row.set_at) && romeDay(now.since) >= row.call_on) return null;
  return row.call_on;
}

/** Tra le varianti di un viaggio vale la data scelta per ultima. */
export const latestCallback = <T extends Pick<CallbackRow, "set_at">>(rows: T[]): T | null => rows.reduce<T | null>((a, b) => (!a || time(b.set_at) > time(a.set_at) ? b : a), null);

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

export type Quote = PhaseNow & {
  id: string; // il viaggio da aprire
  title: string;
  destination: string | null;
  clientId: string | null;
  client: string | null;
  start: string | null;
  end: string | null;
  assignedTo: string | null;
  phase: Phase;
  since: string; // da quando è in questa fase
  days: number; // giorni passati da allora
  price: number | null; // il totale della pratica, anche se il cliente non vede il prezzo
  budget: number | null; // il budget del cliente, in tutto
  variants: number;
  callOn: string | null; // il giorno scelto dall'agenzia per richiamare
  stale: boolean; // da richiamare: è arrivato il giorno scelto o, senza una data, è inviato o in trattativa e fermo da STALE_DAYS giorni o più
  departed: boolean; // la partenza è passata senza un esito
};

const RANK: Record<Phase, number> = { perso: 0, da_inviare: 1, inviato: 2, trattativa: 3, vinto: 4 };

/**
 * I preventivi dell'agenzia. Le varianti dello stesso viaggio sono UN preventivo: conta la più avanti
 * (è vinto se il cliente ne ha scelta una, perso solo se lo sono tutte), con il suo prezzo.
 */
export function buildQuotes(input: {
  trips: SalesTrip[];
  sales: SalesRow[];
  income: { trip_id: string; paid_date: string }[];
  clients: Map<string, string>;
  money?: Map<string, TripMoney>;
  callbacks?: CallbackRow[];
  today: string; // AAAA-MM-GG, in Italia
}): { quotes: Quote[]; withoutClient: number } {
  const rows = new Map(input.sales.map((s) => [s.trip_id, s]));
  const calls = new Map((input.callbacks ?? []).map((c) => [c.trip_id, c]));
  const first = firstIncomes(input.income);
  const groups = new Map<string, SalesTrip[]>();
  for (const trip of input.trips) {
    const key = trip.group_id ?? trip.id;
    groups.set(key, [...(groups.get(key) ?? []), trip]);
  }
  const quotes: Quote[] = [];
  let withoutClient = 0;
  for (const list of groups.values()) {
    const states = list
      .map((trip) => ({ trip, now: phaseNow(trip, rows.get(trip.id), first.get(trip.id) ?? null) }))
      .filter((x): x is { trip: SalesTrip; now: PhaseNow & { phase: Phase } } => x.now.phase !== null)
      // a pari fase, la variante più vecchia (di solito l'originale), come nell'elenco dei viaggi
      .sort((a, b) => RANK[b.now.phase] - RANK[a.now.phase] || a.trip.created_at.localeCompare(b.trip.created_at));
    if (states.length === 0) {
      if (list.every((t) => !t.client_id)) withoutClient++;
      continue;
    }
    const { trip, now } = states[0];
    const since = now.since ?? trip.created_at;
    const days = daysSince(since, input.today);
    const open = now.phase !== "vinto" && now.phase !== "perso";
    const departed = open && Boolean(trip.start_date && trip.start_date < input.today);
    const callOn = departed ? null : callDay(latestCallback(list.flatMap((t) => calls.get(t.id) ?? [])), now);
    quotes.push({
      ...now,
      since,
      days,
      id: trip.id,
      title: trip.title,
      destination: trip.destination,
      clientId: trip.client_id,
      client: trip.client_id ? (input.clients.get(trip.client_id) ?? null) : null,
      start: trip.start_date,
      end: trip.end_date,
      assignedTo: trip.assigned_to ?? null,
      price: tripTotal(trip, input.money?.get(trip.id)),
      budget: budgetTotal(input.money?.get(trip.id)),
      variants: list.length,
      callOn,
      stale: callOn ? callOn <= input.today : !departed && (now.phase === "inviato" || now.phase === "trattativa") && days >= STALE_DAYS,
      departed,
    });
  }
  return { quotes, withoutClient };
}

/** Il giorno in Italia di un istante (le date senza ora restano come sono). */
export function romeDay(iso: string): string {
  return iso.length <= 10 ? iso : new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
}

/** Giorni passati (in Italia) da un istante a oggi. */
export function daysSince(iso: string, today: string): number {
  return Math.max(0, dayNumber(today) - dayNumber(romeDay(iso)));
}

/** Per ogni viaggio, la data del primo incasso ricevuto. */
export function firstIncomes(income: { trip_id: string; paid_date: string }[]): Map<string, string> {
  const first = new Map<string, string>();
  for (const p of income) if (!first.has(p.trip_id) || p.paid_date < first.get(p.trip_id)!) first.set(p.trip_id, p.paid_date);
  return first;
}

/** Ordine nelle colonne: chi aspetta da più tempo prima; da inviare = prima chi parte prima; chiusi = i più recenti. */
export function sortQuotes(phase: Phase, list: Quote[]): Quote[] {
  if (phase === "da_inviare") return [...list].sort((a, b) => (a.start ?? "9").localeCompare(b.start ?? "9") || a.since.localeCompare(b.since));
  const dir = phase === "vinto" || phase === "perso" ? -1 : 1;
  return [...list].sort((a, b) => dir * (time(a.since) - time(b.since)));
}

export type SalesTotals = {
  open: number;
  openValue: number;
  openNoPrice: number;
  stale: number;
  won: number;
  wonValue: number;
  lost: number;
  rate: number | null; // percentuale di vinti sui chiusi (null se sono meno di 3: non direbbe nulla)
  reasons: { reason: LostReason | null; n: number }[];
};

/** Numeri in alto: quelli aperti adesso e quelli chiusi negli ultimi 12 mesi. */
export function salesTotals(quotes: Quote[], today: string): SalesTotals {
  const active = quotes.filter((q) => (q.phase === "da_inviare" || q.phase === "inviato" || q.phase === "trattativa") && !q.departed);
  const closed = closedLastYear(quotes, today);
  const won = closed.filter((q) => q.phase === "vinto");
  const lost = closed.filter((q) => q.phase === "perso");
  const reasons = new Map<LostReason | null, number>();
  for (const q of lost) reasons.set(q.lostReason, (reasons.get(q.lostReason) ?? 0) + 1);
  const sum = (list: Quote[]) => list.reduce((s, q) => s + (q.price ?? 0), 0);
  return {
    open: active.length,
    openValue: sum(active),
    openNoPrice: active.filter((q) => q.price === null).length,
    stale: active.filter((q) => q.stale).length,
    won: won.length,
    wonValue: sum(won),
    lost: lost.length,
    rate: closed.length >= 3 ? Math.round((won.length / closed.length) * 100) : null,
    reasons: [...reasons.entries()].map(([reason, n]) => ({ reason, n })).sort((a, b) => b.n - a.n),
  };
}

export function closedLastYear(quotes: Quote[], today: string): Quote[] {
  const from = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  return quotes.filter((q) => (q.phase === "vinto" || q.phase === "perso") && romeDay(q.since) >= from);
}
