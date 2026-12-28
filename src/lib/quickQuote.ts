import type { Lang } from "@/lib/i18n";

// Preventivo rapido: voci con netto (quanto costa all'agenzia), lordo (prezzo al cliente) e commissione.
// La commissione è la differenza fra lordo e netto; la percentuale è sul lordo, come nei contratti con i tour operator.
// Di netto, lordo e percentuale se ne scrivono due qualunque: il terzo si calcola (`calc` dice quale).

export type QuoteField = "net" | "gross" | "pct";
/** Netto e lordo sono di un pezzo solo: la quantità (notti, persone, camere…) li moltiplica nei totali. */
export type QuoteLine = { id: string; label: string; qty: number; net: number | null; gross: number | null; pct: number | null; calc: QuoteField };
export type QuickQuote = { title: string; client_name: string; notes: string; lines: QuoteLine[] };

export const MAX_LINES = 200;
export const MAX_QTY = 999;
export const MAX_AMOUNT = 9_999_999.99;

/** Arrotonda al centesimo (1,005 → 1,01, anche sotto zero per gli sconti). */
export function cents(x: number): number {
  const r = Math.round(Number((Math.abs(x) * 100).toFixed(6))) / 100;
  return r === 0 ? 0 : Math.sign(x) * r;
}

export const newLine = (id: string): QuoteLine => ({ id, label: "", qty: 1, net: null, gross: null, pct: null, calc: "pct" });
export const isBlankLine = (l: QuoteLine) => !l.label.trim() && l.net === null && l.gross === null && l.pct === null;

type Figures = Pick<QuoteLine, "net" | "gross" | "pct" | "calc">;

function calculated({ net, gross, pct, calc }: Figures): number | null {
  if (calc === "pct") return net === null || gross === null || gross === 0 ? null : cents(((gross - net) / gross) * 100);
  if (pct === null) return null;
  if (calc === "net") return gross === null ? null : cents(gross * (1 - pct / 100));
  return net === null || pct >= 100 ? null : cents(net / (1 - pct / 100));
}

/** Cambia un numero della voce e ricalcola quello che dipende dagli altri due. */
export function editLine<T extends Figures>(line: T, field: QuoteField, value: number | null): T {
  // cancellare il numero calcolato non toglie niente: torna quello di prima
  if (field === line.calc && value === null) return line;
  const next = { ...line, [field]: value };
  if (field === line.calc) {
    // si scrive a mano proprio quello calcolato: adesso si calcola uno degli altri due, prima di tutto quello ancora vuoto.
    // Se ci sono entrambi, il netto (il costo del fornitore) non cambia mai da solo.
    const others = (["gross", "net", "pct"] as const).filter((f) => f !== field);
    next.calc = others.find((f) => line[f] === null) ?? (field === "pct" ? "gross" : "pct");
  }
  next[next.calc] = calculated(next);
  return next;
}

/** Commissione di un pezzo in euro; nulla finché manca il netto o il lordo. */
export const commission = (l: Pick<QuoteLine, "net" | "gross">) => (l.net === null || l.gross === null ? null : cents(l.gross - l.net));

/** I numeri della voce per tutta la quantità. */
export function lineTotals(l: Pick<QuoteLine, "qty" | "net" | "gross">) {
  const net = l.net === null ? null : cents(l.net * l.qty);
  const gross = l.gross === null ? null : cents(l.gross * l.qty);
  return { net, gross, commission: commission({ net, gross }) };
}

export type QuoteTotals = { net: number; gross: number; commission: number; pct: number | null; incomplete: number };

/** Totali: le voci con solo il netto o solo il lordo entrano nel loro totale ma non nella commissione. */
export function quoteTotals(lines: QuoteLine[]): QuoteTotals {
  let net = 0, gross = 0, comm = 0, commGross = 0, incomplete = 0;
  for (const l of lines) {
    const line = lineTotals(l);
    net += line.net ?? 0;
    gross += line.gross ?? 0;
    if (line.commission !== null) {
      comm += line.commission;
      commGross += line.gross ?? 0;
    } else if (!isBlankLine(l)) incomplete++;
  }
  return { net: cents(net), gross: cents(gross), commission: cents(comm), pct: cents(commGross) > 0 ? cents((comm / commGross) * 100) : null, incomplete };
}

/**
 * Netto e lordo da portare nel viaggio. Se a una voce manca uno dei due, quel totale sarebbe sbagliato: resta vuoto e lo
 * scrive l'agenzia. Le voci senza numeri non contano.
 */
export function tripTotals(lines: QuoteLine[]): { net: number | null; gross: number | null } {
  const priced = lines.filter((l) => l.net !== null || l.gross !== null);
  const totals = quoteTotals(priced);
  const whole = (key: "net" | "gross") => (priced.length > 0 && priced.every((l) => l[key] !== null) && totals[key] >= 0 && totals[key] <= MAX_AMOUNT ? totals[key] : null);
  return { net: whole("net"), gross: whole("gross") };
}

/** Le voci come servizi del viaggio, con i costi per tutta la quantità («3 × Hotel»). */
export function lineServices(lines: QuoteLine[], unnamed: (n: number) => string): { title: string; net_cost: number | null; sell_price: number | null; service_order: number }[] {
  return lines
    .filter((l) => !isBlankLine(l))
    .map((l, i) => {
      const { net, gross } = lineTotals(l);
      const label = l.label.trim() || unnamed(i + 1);
      return { title: l.qty > 1 ? `${l.qty} × ${label}` : label, net_cost: net, sell_price: gross, service_order: i };
    });
}

/**
 * Legge un importo scritto a mano: «1.234,50», «1234.5», «€ 80», «-50». Nulla se vuoto, NaN se non è un numero.
 * Un solo separatore seguito da tre cifre è delle migliaia se è quello della lingua («1.500» in italiano, «1,500» in inglese).
 */
export function parseAmount(text: string, lang: Lang): number | null {
  const s = text.replace(/[\s€%'’\u00a0]/g, "").replace(/^[−–]/, "-");
  if (!s) return null;
  if (!/^-?(\d[\d.,]*|[.,]\d+)$/.test(s)) return NaN;
  const thousands = lang === "it" ? "." : ",";
  const last = Math.max(s.lastIndexOf("."), s.lastIndexOf(","));
  let plain = s;
  if (last >= 0) {
    const sep = s[last];
    const both = s.includes(".") && s.includes(",");
    const repeated = s.indexOf(sep) !== last;
    const grouped = !both && (repeated || (sep === thousands && /^-?[1-9]\d{0,2}[.,]\d{3}$/.test(s)));
    if (both && repeated) return NaN; // «1,234,5.6,7»: non si indovina
    if (grouped && !/^-?\d{1,3}([.,]\d{3})+$/.test(s)) return NaN;
    plain = grouped ? s.replace(/[.,]/g, "") : `${s.slice(0, last).replace(/[.,]/g, "")}.${s.slice(last + 1)}`;
  }
  const n = Number(plain);
  return Number.isFinite(n) && Math.abs(n) <= MAX_AMOUNT ? cents(n) : NaN;
}

/** Le voci lette dal database, con i campi sempre al loro posto. */
export function readLines(raw: unknown): QuoteLine[] {
  if (!Array.isArray(raw)) return [];
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return raw.flatMap((r, i) => {
    if (!r || typeof r !== "object") return [];
    const o = r as Record<string, unknown>;
    const qty = Number.isInteger(o.qty) && (o.qty as number) >= 1 && (o.qty as number) <= MAX_QTY ? (o.qty as number) : 1; // le voci salvate prima delle quantità non ce l'hanno
    const calc: QuoteField = o.calc === "net" || o.calc === "gross" ? o.calc : "pct";
    return [{ id: typeof o.id === "string" && o.id ? o.id : `v${i}`, label: typeof o.label === "string" ? o.label : "", qty, net: num(o.net), gross: num(o.gross), pct: num(o.pct), calc }];
  });
}
