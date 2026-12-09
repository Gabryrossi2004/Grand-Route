// Aiuti per l'ordine di servizio che nascono dai dati del fornitore (famiglie di fornitori, parte 2):
// stagione, numero di persone, allergie e prezzo a persona o a gruppo. Sono solo avvisi: l'ordine si può mandare comunque.

export const MONTHS_IT = ["Gennaio", "Febbraio", "Marzo", "Aprile", "Maggio", "Giugno", "Luglio", "Agosto", "Settembre", "Ottobre", "Novembre", "Dicembre"] as const;
export const NO_ALLERGY_TEXT = "Nessuna allergia o intolleranza comunicata";
// Si salva sempre in italiano (è un dato dell'ordine): in inglese si mostra così
export const NO_ALLERGY_TEXT_EN = "No allergies or intolerances reported";
export const dietaryLabel = (v: string, lang: string) => (lang === "en" && v === NO_ALLERGY_TEXT ? NO_ALLERGY_TEXT_EN : v);
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const RESTAURANT_TYPES = ["Ristorante / trattoria (per gruppi)", "Enoteca / wine bar"];

type Facts = Record<string, unknown> | null | undefined;
const num = (v: unknown): number | null => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
};

// Il fornitore lavora con il cibo: per lui le allergie vanno sempre comunicate (anche «nessuna»)
export function isFoodPartner(kind: string | null | undefined, facts: Facts): boolean {
  if (kind === "cibo_vino") return true;
  return kind === "struttura" && RESTAURANT_TYPES.includes(String(facts?.structure_type ?? ""));
}

// Mesi (0–11) toccati dal servizio, da data a data (al massimo 12)
export function monthsOfRange(from: string, to?: string | null): number[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return [];
  const end = to && /^\d{4}-\d{2}-\d{2}$/.test(to) && to >= from ? to : from;
  const out: number[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7)) - 1;
  const ey = Number(end.slice(0, 4));
  const em = Number(end.slice(5, 7)) - 1;
  while ((y < ey || (y === ey && m <= em)) && out.length < 12) {
    out.push(m);
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
  }
  return out;
}

// Avviso se il servizio cade fuori dai mesi in cui il fornitore dice di lavorare. Senza mesi indicati, nessun avviso.
export function seasonWarning(facts: Facts, from: string, to?: string | null, lang = "it"): string | null {
  const raw = facts?.months;
  const months = (Array.isArray(raw) ? raw : []).map((m) => MONTHS_IT.findIndex((x) => x.toLowerCase() === String(m).toLowerCase())).filter((i) => i >= 0);
  if (months.length === 0 || months.length === 12) return null;
  const outside = monthsOfRange(from, to).filter((m) => !months.includes(m));
  if (outside.length === 0) return null;
  const sorted = [...months].sort((a, b) => a - b);
  if (lang === "en") return `The supplier says they work in these months: ${sorted.map((i) => MONTHS_EN[i]).join(", ")}. The date you chose is out of season: best to check with them first.`;
  const list = sorted.map((i) => MONTHS_IT[i].toLowerCase()).join(", ");
  return `Il fornitore indica di lavorare in questi mesi: ${list}. La data scelta è fuori stagione: conviene sentirlo prima.`;
}

// Numero di persone che il fornitore indica di poter accogliere
export function peopleLimits(facts: Facts): { min: number | null; max: number | null } {
  const max = num(facts?.group_max) ?? num(facts?.max_guests) ?? num(facts?.max_seats) ?? num(facts?.pax_max);
  return { min: num(facts?.group_min), max };
}

export function peopleWarning(facts: Facts, pax: string, lang = "it"): string | null {
  const n = Number(pax);
  if (!Number.isFinite(n) || n < 1) return null;
  const { min, max } = peopleLimits(facts);
  if (lang === "en") {
    if (max != null && n > max) return `The supplier says ${max === 1 ? "1 person" : `${max} people`} at most: you entered ${n}.`;
    if (min != null && n < min) return `The supplier says ${min} people minimum: you entered ${n}.`;
    return null;
  }
  if (max != null && n > max) return `Il fornitore indica al massimo ${max} ${max === 1 ? "persona" : "persone"}: ne hai scritte ${n}.`;
  if (min != null && n < min) return `Il fornitore indica un minimo di ${min} persone: ne hai scritte ${n}.`;
  return null;
}

// Come si calcola il prezzo: a persona (quantità = persone), a gruppo (una volta) o altro (come prima)
export type PriceMode = "persona" | "gruppo" | "altro";
export function priceModeOf(unit: string | null | undefined): PriceMode {
  const u = (unit ?? "").trim().toLowerCase();
  return u === "persona" ? "persona" : u === "gruppo" ? "gruppo" : "altro";
}
// Modo suggerito in base al tipo di fornitore: cibo, natura e cultura di solito a persona; trasporti, barche e guide a gruppo
export function suggestedPriceMode(kind: string | null | undefined): PriceMode {
  if (kind === "cibo_vino" || kind === "natura_sport" || kind === "cultura") return "persona";
  if (kind === "autista" || kind === "barche" || kind === "guida") return "gruppo";
  return "altro";
}
