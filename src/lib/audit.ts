// Registro delle modifiche (migrazione 0079): tipi e frasi da mostrare.

export type AuditEntity = "viaggio" | "attivita" | "servizio" | "pagamento" | "documento" | "cliente" | "fornitore" | "operativo" | "team";
export type AuditAction = "crea" | "modifica" | "elimina";

export type AuditEntry = {
  id: number;
  updated_at: string;
  actor_name: string;
  entity: AuditEntity;
  action: AuditAction;
  title: string;
  changes: Record<string, { o?: string | null; n?: string | null }>;
  items: string[];
  cnt: number;
  trip_id?: string | null;
  trip_title?: string | null;
  actor_id?: string | null;
};

export const ENTITY_LABELS: Record<AuditEntity, { one: string; many: string }> = {
  viaggio: { one: "il viaggio", many: "i viaggi" },
  attivita: { one: "l'attività", many: "attività" },
  servizio: { one: "il servizio", many: "servizi" },
  pagamento: { one: "il pagamento", many: "pagamenti" },
  documento: { one: "il documento", many: "documenti" },
  cliente: { one: "il cliente", many: "clienti" },
  fornitore: { one: "il fornitore", many: "fornitori" },
  operativo: { one: "la riga dell'operativo", many: "righe dell'operativo" },
  team: { one: "il collega", many: "colleghi" },
};

// Filtro per tipo, nell'ordine in cui si mostra
export const ENTITY_FILTERS: { id: AuditEntity; label: string }[] = [
  { id: "viaggio", label: "Viaggi" },
  { id: "attivita", label: "Attività" },
  { id: "servizio", label: "Servizi" },
  { id: "pagamento", label: "Pagamenti" },
  { id: "documento", label: "Documenti" },
  { id: "cliente", label: "Clienti" },
  { id: "fornitore", label: "Fornitori" },
  { id: "operativo", label: "Operativo" },
  { id: "team", label: "Team" },
];

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const VALUE_WORDS: Record<string, string> = {
  true: "sì",
  false: "no",
  preliminare: "preliminare",
  finale: "finale",
  contabilita: "Contabilità",
  booking: "Booking",
  operativo: "Operativo",
  titolare: "Titolare",
};

// Un valore salvato, scritto in modo leggibile (date all'italiana, sì/no, ruoli)
export function auditValue(v: string | null | undefined): string {
  if (v === null || v === undefined || v === "") return "vuoto";
  if (ISO_DAY.test(v)) return `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}`;
  return VALUE_WORDS[v] ?? v;
}

// La frase: «Mario ha modificato il viaggio «Roma»», «Mario ha aggiunto 3 attività»…
export function auditHeadline(e: AuditEntry): { actor: string; text: string } {
  const actor = e.actor_name || "Un collega";
  const l = ENTITY_LABELS[e.entity];
  if (e.entity === "team") {
    if (e.action === "crea") return { actor: e.title || "Un collega", text: "è entrato nel team" };
    if (e.action === "elimina") return e.title === actor ? { actor, text: "è uscito dal team" } : { actor, text: `ha tolto dal team ${e.title}` };
    return { actor, text: `ha cambiato il ruolo di ${e.title}` };
  }
  const many = e.cnt > 1;
  const name = !many && e.title ? ` «${e.title}»` : "";
  if (e.action === "crea") return { actor, text: many ? `ha aggiunto ${e.cnt} ${l.many}` : `ha aggiunto ${l.one}${name}` };
  if (e.action === "elimina") return { actor, text: many ? `ha eliminato ${e.cnt} ${l.many}` : `ha eliminato ${l.one}${name}` };
  return { actor, text: `ha modificato ${l.one}${name}` };
}

// Cosa è cambiato, riga per riga («Titolo: Roma → Roma e dintorni»); per i dati personali solo il nome del campo
export function auditChangeLines(e: AuditEntry): string[] {
  return Object.entries(e.changes ?? {}).map(([field, c]) => {
    if (!c || (c.o === undefined && c.n === undefined)) return field;
    return `${field}: ${auditValue(c.o)} → ${auditValue(c.n)}`;
  });
}
