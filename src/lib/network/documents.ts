// Documenti con scadenza dei fornitori (migrazione 0083): patente, assicurazione, licenza, revisione, certificati.
export const DOC_KINDS = [
  { value: "patente", label: "Patente e CQC", hint: "Patente, CQC, carta del conducente" },
  { value: "assicurazione", label: "Assicurazione", hint: "RC professionale, polizza del mezzo o della struttura" },
  { value: "licenza", label: "Licenza o abilitazione", hint: "Guida turistica, NCC, licenza dell'attività" },
  { value: "revisione", label: "Revisione del mezzo", hint: "Revisione, bollo, collaudo" },
  { value: "certificato", label: "Certificato", hint: "HACCP, sicurezza, antincendio, corsi obbligatori" },
  { value: "altro", label: "Altro", hint: "Qualsiasi altro documento con una scadenza" },
] as const;
export type DocKind = (typeof DOC_KINDS)[number]["value"];
export const docKindLabel = (k: string) => DOC_KINDS.find((x) => x.value === k)?.label ?? "Documento";

export type DocRow = {
  id: string;
  kind: DocKind;
  title: string;
  expires_on: string | null;
  note: string | null;
  path: string | null;
  size_bytes: number | null;
  mime: string | null;
};

export const DOC_FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};
export const MAX_DOC_BYTES = 10 * 1024 * 1024;

export type DocState = { state: "scaduto" | "in_scadenza" | "valido" | "senza"; days: number | null };

// Giorni mancanti alla scadenza (negativo = già scaduto). «today» è la data di oggi in Italia (YYYY-MM-DD).
export function docState(expires_on: string | null, today: string): DocState {
  if (!expires_on) return { state: "senza", days: null };
  const days = Math.round((Date.parse(`${expires_on}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
  return { state: days < 0 ? "scaduto" : days <= 30 ? "in_scadenza" : "valido", days };
}

export function docStateLabel(s: DocState): string {
  if (s.state === "senza") return "Senza scadenza";
  const d = s.days as number;
  if (d < 0) return d === -1 ? "Scaduto ieri" : `Scaduto da ${-d} giorni`;
  if (d === 0) return "Scade oggi";
  if (d === 1) return "Scade domani";
  return s.state === "in_scadenza" ? `Scade tra ${d} giorni` : "Nessuna scadenza vicina";
}

// Prima i documenti scaduti, poi quelli in scadenza, poi gli altri; senza scadenza in fondo
export function sortDocs<T extends { expires_on: string | null; title: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.expires_on && b.expires_on) return a.expires_on.localeCompare(b.expires_on) || a.title.localeCompare(b.title);
    if (a.expires_on) return -1;
    if (b.expires_on) return 1;
    return a.title.localeCompare(b.title);
  });
}
