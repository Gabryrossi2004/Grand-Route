// «Invita un collega»: sconto per chi invita e per chi arriva dal suo link, quando il collega è verificato e attivo.
// I conti veri li fa il database (migrazione 0074); qui solo testi e costanti.

export const REWARD_PCT = 20;
export const REWARD_MONTHS = 3;
export const MAX_BANKED_MONTHS = 12;

export type ReferralState = "registrato" | "verificato" | "attivo" | "non_valido";

export type ReferralOverview = {
  code: string;
  invited_by: { name: string; state: ReferralState } | null;
  invitees: { name: string; state: ReferralState; since: string }[];
  active: number;
  banked_months: number;
};

// Colore dell'etichetta di ogni stato (testi: INVITE_TEXTS in components/InviteView.texts.ts)
export const STATE_TONE: Record<ReferralState, string> = {
  registrato: "bg-slate-100 text-slate-700",
  verificato: "bg-amber-50 text-amber-800",
  attivo: "bg-emerald-50 text-emerald-800",
  non_valido: "bg-slate-100 text-slate-500",
};

// Solo i codici fatti come li crea il database (8 caratteri esadecimali): evita di salvare testo strano nel profilo
export const cleanReferralCode = (v: unknown): string | null => {
  const s = String(v ?? "").trim().toLowerCase();
  return /^[a-f0-9]{8}$/.test(s) ? s : null;
};

// Testo del messaggio d'invito: INVITE_TEXTS.message in components/InviteView.texts.ts