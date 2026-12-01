// Scheda charter di un ordine (migrazione 0088): porti e orari, imbarcazione, equipaggio, carburante, cosa è incluso,
// itinerario, caparra e cauzione. Grand Route registra gli accordi tra le parti: non incassa e non custodisce denaro.

export const FUEL_LABELS: Record<string, string> = {
  incluso: "Incluso nel prezzo",
  a_consumo: "A consumo (si paga quello usato)",
  pieno_pieno: "Pieno-pieno (si riconsegna col pieno)",
};
export const FUEL_OPTIONS = Object.keys(FUEL_LABELS);

// Dal profilo («Incluso», «A consumo», «Pieno-pieno») al valore della scheda
export function fuelFromProfile(v: unknown): string {
  const s = String(v ?? "").toLowerCase();
  return s.startsWith("inclus") ? "incluso" : s.startsWith("a consumo") ? "a_consumo" : s.startsWith("pieno") ? "pieno_pieno" : "";
}

export type CharterData = {
  boat_name: string | null;
  embark_port: string | null;
  embark_time: string | null;
  disembark_port: string | null;
  disembark_time: string | null;
  crew: string | null;
  fuel_policy: string | null;
  fuel_note: string | null;
  included: string | null;
  excluded: string | null;
  itinerary: string | null;
  requirements: string | null;
  deposit_pct: number | null;
  deposit_due: string | null;
  balance_due: string | null;
  caution_amount: number | null;
  caution_note: string | null;
  deposit_received_at: string | null;
  caution_received_at: string | null;
  caution_returned_at: string | null;
  updated_at: string;
};

export type CharterInfo = {
  exists: boolean;
  charter: CharterData | null;
  defaults: { deposit_pct?: string | null; caution_amount?: string | null; fuel_policy?: string | null; crew?: string | null; departure_port?: string | null };
  can_edit: boolean;
  is_seller: boolean;
};

// I campi del modulo (tutto testo)
export type CharterInput = {
  boat_name: string;
  embark_port: string;
  embark_time: string;
  disembark_port: string;
  disembark_time: string;
  crew: string;
  fuel_policy: string;
  fuel_note: string;
  included: string;
  excluded: string;
  itinerary: string;
  requirements: string;
  deposit_pct: string;
  deposit_due: string;
  balance_due: string;
  caution_amount: string;
  caution_note: string;
};

const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");

// Modulo di partenza: la scheda già salvata, oppure le condizioni abituali del fornitore
export function charterInput(info: CharterInfo): CharterInput {
  const c = info.charter;
  const d = info.defaults;
  return {
    boat_name: c?.boat_name ?? "",
    embark_port: c?.embark_port ?? d.departure_port ?? "",
    embark_time: hhmm(c?.embark_time),
    disembark_port: c?.disembark_port ?? d.departure_port ?? "",
    disembark_time: hhmm(c?.disembark_time),
    crew: c?.crew ?? d.crew ?? "",
    fuel_policy: c?.fuel_policy ?? fuelFromProfile(d.fuel_policy),
    fuel_note: c?.fuel_note ?? "",
    included: c?.included ?? "",
    excluded: c?.excluded ?? "",
    itinerary: c?.itinerary ?? "",
    requirements: c?.requirements ?? "",
    deposit_pct: c?.deposit_pct != null ? String(c.deposit_pct) : (d.deposit_pct ?? ""),
    deposit_due: c?.deposit_due ?? "",
    balance_due: c?.balance_due ?? "",
    caution_amount: c?.caution_amount != null ? String(c.caution_amount) : (d.caution_amount ?? ""),
    caution_note: c?.caution_note ?? "",
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

// Controlli prima dell'invio (messaggi in italiano); il database ripete i limiti
export function checkCharter(i: CharterInput): string | null {
  if (i.embark_time && !TIME.test(i.embark_time)) return "Controlla l'orario di imbarco.";
  if (i.disembark_time && !TIME.test(i.disembark_time)) return "Controlla l'orario di sbarco.";
  if (i.deposit_pct) {
    const n = Number(i.deposit_pct.replace(",", "."));
    if (!(n >= 0 && n <= 100)) return "La caparra va da 0 a 100%.";
  }
  if (i.caution_amount) {
    const n = Number(i.caution_amount.replace(",", "."));
    if (!(n >= 0 && n <= 9_999_999)) return "Controlla l'importo della cauzione.";
  }
  for (const [k, label] of [["deposit_due", "scadenza della caparra"], ["balance_due", "data del saldo"]] as const) {
    const v = i[k];
    if (v && (!ISO.test(v) || Number.isNaN(Date.parse(`${v}T12:00:00Z`)))) return `Controlla la ${label}.`;
  }
  if (i.deposit_due && i.balance_due && i.balance_due < i.deposit_due) return "Il saldo non può scadere prima della caparra.";
  if (i.fuel_policy && !FUEL_OPTIONS.includes(i.fuel_policy)) return "Scegli come si gestisce il carburante.";
  return null;
}

export function charterPayload(i: CharterInput) {
  const num = (v: string) => (v.trim() ? String(Number(v.replace(",", "."))) : "");
  return {
    boat_name: i.boat_name.trim().slice(0, 80),
    embark_port: i.embark_port.trim().slice(0, 120),
    embark_time: i.embark_time,
    disembark_port: i.disembark_port.trim().slice(0, 120),
    disembark_time: i.disembark_time,
    crew: i.crew.trim().slice(0, 120),
    fuel_policy: i.fuel_policy,
    fuel_note: i.fuel_note.trim().slice(0, 200),
    included: i.included.trim().slice(0, 600),
    excluded: i.excluded.trim().slice(0, 600),
    itinerary: i.itinerary.trim().slice(0, 2000),
    requirements: i.requirements.trim().slice(0, 300),
    deposit_pct: i.deposit_pct.trim() ? String(Math.round(Number(i.deposit_pct.replace(",", ".")))) : "",
    deposit_due: i.deposit_due,
    balance_due: i.balance_due,
    caution_amount: num(i.caution_amount),
    caution_note: i.caution_note.trim().slice(0, 300),
  };
}

export const depositAmount = (total: number, pct: number | null | undefined): number | null =>
  pct == null || !(pct >= 0) ? null : Math.round(total * pct) / 100;
