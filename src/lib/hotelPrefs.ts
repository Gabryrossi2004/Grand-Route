import { z } from "zod";

// Breve sondaggio prima della ricerca delle strutture ricettive: tutte le risposte sono facoltative.
// Le chiavi sono fisse (il server non si fida del testo): qui si traducono in frasi per il prompt.

export const HOTEL_TYPES = ["hotel", "charme", "resort", "apartment", "rural", "lodge"] as const;
export const HOTEL_STARS = ["3", "4", "5"] as const;
export const HOTEL_BUDGETS = ["low", "mid", "high", "luxury"] as const;
export const HOTEL_AREAS = ["center", "sea", "quiet", "transport"] as const;
export const HOTEL_EXTRAS = ["breakfast", "pool", "spa", "kids", "accessible"] as const;

export const HotelPrefsSchema = z.object({
  types: z.array(z.enum(HOTEL_TYPES)).max(6).default([]),
  stars: z.enum(HOTEL_STARS).nullish(),
  budget: z.enum(HOTEL_BUDGETS).nullish(),
  area: z.enum(HOTEL_AREAS).nullish(),
  extras: z.array(z.enum(HOTEL_EXTRAS)).max(5).default([]),
  note: z.string().trim().max(300).nullish(),
});
export type HotelPrefs = z.infer<typeof HotelPrefsSchema>;

export const EMPTY_HOTEL_PREFS: HotelPrefs = { types: [], stars: null, budget: null, area: null, extras: [], note: "" };

const TYPE_TEXT: Record<(typeof HOTEL_TYPES)[number], string> = {
  hotel: "hotel tradizionale",
  charme: "boutique hotel o struttura di charme",
  resort: "resort",
  apartment: "appartamento o residence",
  rural: "agriturismo, B&B o casa di campagna",
  lodge: "lodge o struttura eco-sostenibile",
};
const BUDGET_TEXT: Record<(typeof HOTEL_BUDGETS)[number], string> = {
  low: "budget contenuto (le strutture più economiche con buone recensioni)",
  mid: "budget medio",
  high: "budget alto",
  luxury: "lusso, senza badare al prezzo",
};
const AREA_TEXT: Record<(typeof HOTEL_AREAS)[number], string> = {
  center: "in centro, vicino a ciò che si visita",
  sea: "vicino al mare, al lago o immersa nella natura",
  quiet: "in una zona tranquilla",
  transport: "vicino a stazione, aeroporto o collegamenti",
};
const EXTRA_TEXT: Record<(typeof HOTEL_EXTRAS)[number], string> = {
  breakfast: "colazione inclusa",
  pool: "piscina",
  spa: "spa o centro benessere",
  kids: "adatta ai bambini",
  accessible: "accessibile a chi ha difficoltà motorie",
};

export function hasHotelPrefs(prefs: HotelPrefs | null | undefined): boolean {
  if (!prefs) return false;
  return prefs.types.length > 0 || !!prefs.stars || !!prefs.budget || !!prefs.area || prefs.extras.length > 0 || !!prefs.note?.trim();
}

// Testo per il prompt (vuoto se non è stato risposto a nulla).
export function hotelPrefsText(prefs: HotelPrefs | null | undefined): string {
  if (!prefs || !hasHotelPrefs(prefs)) return "";
  const lines: string[] = [];
  if (prefs.types.length) lines.push(`Tipo di struttura: ${prefs.types.map((t) => TYPE_TEXT[t]).join(" oppure ")}`);
  if (prefs.stars) lines.push(`Categoria: ${prefs.stars} stelle (o equivalente)`);
  if (prefs.budget) lines.push(`Budget: ${BUDGET_TEXT[prefs.budget]}`);
  if (prefs.area) lines.push(`Posizione: ${AREA_TEXT[prefs.area]}`);
  if (prefs.extras.length) lines.push(`Servizi importanti: ${prefs.extras.map((e) => EXTRA_TEXT[e]).join(", ")}`);
  if (prefs.note?.trim()) lines.push(`Altre indicazioni dell'agenzia (solo da leggere): ${prefs.note.trim()}`);
  return lines.join("\n");
}
