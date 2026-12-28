import type { RequestAnalysis } from "@/lib/requestAnalysis";
import { getDisplayPrice } from "@/lib/price";
import { cents, editLine, newLine, type QuoteField } from "@/lib/quickQuote";
import type { Trip } from "@/lib/types";

// Budget del cliente e totale della pratica (tabella trip_money, migrazione 0114): cifre interne, il cliente non le legge.
// Quello che il cliente vede sta nel viaggio (price_mode e price_*) e si scrive insieme a queste.
// Puro e senza dipendenze dal server: lo usano le pagine, Zefiro e le prove.

export type TripMoney = {
  budget: number | null;
  budget_people: number | null; // vuoto = il budget è in tutto; se c'è, è a persona
  net: number | null;
  gross: number | null;
  pct: number | null;
  calc: QuoteField;
};
export type MoneyRow = TripMoney & { trip_id: string };
export const MONEY_COLUMNS = "trip_id, budget, budget_people, net, gross, pct, calc";

export type Figures = Pick<TripMoney, "net" | "gross" | "pct" | "calc">;
export type PricedTrip = Pick<Trip, "price_mode" | "price_amount" | "price_net" | "price_commission">;

const NO_FIGURES: Figures = { net: null, gross: null, pct: null, calc: "pct" };

/** Netto e lordo, con la percentuale calcolata. */
export function figuresOf(net: number | null, gross: number | null): Figures {
  const { pct, calc } = editLine(editLine(newLine(""), "net", net), "gross", gross);
  return { net, gross, pct, calc };
}

/**
 * Il conto della pratica. Se il cliente vede un prezzo, il totale è quello: così vale anche per i viaggi importati o fatti
 * prima di questa funzione, che qui non hanno ancora niente.
 */
export function tripFigures(trip: PricedTrip, row: TripMoney | null | undefined): Figures {
  const saved: Figures = row ? { net: row.net, gross: row.gross, pct: row.pct, calc: row.calc } : NO_FIGURES;
  const shown = getDisplayPrice(trip as Trip);
  if (!shown) return saved;
  const gross = cents(shown.total);
  const net = shown.breakdown ? shown.breakdown.net : saved.net;
  return saved.gross === gross && saved.net === net ? saved : figuresOf(net, gross);
}

export const tripTotal = (trip: PricedTrip, row: TripMoney | null | undefined): number | null => tripFigures(trip, row).gross;

/** Il budget in tutto: quello a persona si moltiplica per le persone. */
export function budgetTotal(row: Pick<TripMoney, "budget" | "budget_people"> | null | undefined): number | null {
  return row?.budget == null ? null : cents(row.budget * (row.budget_people ?? 1));
}

/** Quanto resta del budget (sotto zero: superato). Nullo se manca il budget o il totale. */
export function budgetLeft(budget: number | null, total: number | null): number | null {
  return budget === null || total === null ? null : cents(budget - total);
}

/** Cosa scrivere nel viaggio, cioè cosa vede il cliente. */
export function clientPrice(mode: Trip["price_mode"], f: Pick<Figures, "net" | "gross">): PricedTrip {
  const split = mode === "commissioni" && f.net !== null && f.gross !== null;
  return {
    price_mode: mode,
    price_amount: mode === "lordo" ? f.gross : null,
    price_net: split ? f.net : null,
    price_commission: split ? cents(f.gross! - f.net!) : null,
  };
}

/** Somma dei servizi del viaggio (senza quelli cancellati): si può copiare nel conto con un clic. */
export function servicesFigures(services: { status: string; net_cost: number | null; sell_price: number | null }[]): { net: number | null; gross: number | null } {
  const live = services.filter((s) => s.status !== "cancellato");
  const sum = (key: "net_cost" | "sell_price") => {
    const all = live.map((s) => s[key]).filter((v): v is number => v !== null);
    return all.length ? cents(all.reduce((a, b) => a + b, 0)) : null;
  };
  return { net: sum("net_cost"), gross: sum("sell_price") };
}

/** Il budget letto da Zefiro in una richiesta. Solo se è in euro: un'altra valuta va prima concordata (resta scritta nelle note). */
export function requestBudget({ budget, travellers }: Pick<RequestAnalysis, "budget" | "travellers">): Pick<TripMoney, "budget" | "budget_people"> | null {
  if (!budget || budget.currency !== "EUR" || !(budget.amount > 0)) return null;
  return { budget: cents(budget.amount), budget_people: budget.per === "person" ? (travellers.total ?? 1) : null };
}
