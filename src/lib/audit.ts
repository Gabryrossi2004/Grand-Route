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

type Lang = "it" | "en";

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
const ENTITY_LABELS_EN: Record<AuditEntity, { one: string; many: string }> = {
  viaggio: { one: "the trip", many: "trips" },
  attivita: { one: "the activity", many: "activities" },
  servizio: { one: "the service", many: "services" },
  pagamento: { one: "the payment", many: "payments" },
  documento: { one: "the document", many: "documents" },
  cliente: { one: "the client", many: "clients" },
  fornitore: { one: "the supplier", many: "suppliers" },
  operativo: { one: "the operations row", many: "operations rows" },
  team: { one: "the colleague", many: "colleagues" },
};

// Filtro per tipo, nell'ordine in cui si mostra
export const ENTITY_FILTERS: { id: AuditEntity; label: string; en: string }[] = [
  { id: "viaggio", label: "Viaggi", en: "Trips" },
  { id: "attivita", label: "Attività", en: "Activities" },
  { id: "servizio", label: "Servizi", en: "Services" },
  { id: "pagamento", label: "Pagamenti", en: "Payments" },
  { id: "documento", label: "Documenti", en: "Documents" },
  { id: "cliente", label: "Clienti", en: "Clients" },
  { id: "fornitore", label: "Fornitori", en: "Suppliers" },
  { id: "operativo", label: "Operativo", en: "Operations" },
  { id: "team", label: "Team", en: "Team" },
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
const VALUE_WORDS_EN: Record<string, string> = {
  true: "yes",
  false: "no",
  preliminare: "draft",
  finale: "final",
  contabilita: "Accounts",
  booking: "Booking",
  operativo: "Operations",
  titolare: "Owner",
};

// I nomi dei campi sono salvati in italiano dal database (migrazione 0079): qui la versione inglese
const FIELD_EN: Record<string, string> = {
  Titolo: "Title",
  Destinazione: "Destination",
  Partenza: "Departure",
  Rientro: "Return",
  Cliente: "Client",
  "Stadio dell'itinerario": "Itinerary stage",
  "Lo segue": "Handled by",
  Pubblicato: "Published",
  Prezzo: "Price",
  Netto: "Net",
  Commissione: "Commission",
  Budget: "Budget",
  "Budget del cliente": "Client’s budget",
  "Persone del budget": "People in the budget",
  "Totale della pratica": "Booking total",
  Codice: "Code",
  "Approvazione del cliente": "Client approval",
  Orario: "Time",
  Luogo: "Place",
  Descrizione: "Description",
  Servizio: "Service",
  Stato: "Status",
  Fornitore: "Supplier",
  "Costo netto": "Net cost",
  "Prezzo di vendita": "Selling price",
  "Numero di conferma": "Confirmation number",
  Note: "Notes",
  Tipo: "Type",
  Importo: "Amount",
  Scadenza: "Due date",
  "Pagato il": "Paid on",
  "Nome del file": "File name",
  "Visibile al cliente": "Visible to client",
  Nome: "Name",
  Email: "Email",
  Telefono: "Phone",
  "Data di nascita": "Date of birth",
  "Luogo di nascita": "Place of birth",
  Nazionalità: "Nationality",
  "Codice fiscale": "Tax code",
  Residenza: "Address",
  "Carta d'identità": "ID card",
  "Scadenza carta d'identità": "ID card expiry",
  Passaporto: "Passport",
  "Scadenza passaporto": "Passport expiry",
  Categoria: "Category",
  Paesi: "Countries",
  Regioni: "Regions",
  Data: "Date",
  Agente: "Agent",
  "Contatto del fornitore": "Supplier contact",
  Persone: "People",
  "Punto d'incontro": "Meeting point",
  Responsabile: "Person in charge",
  Ruolo: "Role",
};

// Un valore salvato, scritto in modo leggibile (date, sì/no, ruoli)
export function auditValue(v: string | null | undefined, lang: Lang = "it"): string {
  if (v === null || v === undefined || v === "") return lang === "en" ? "empty" : "vuoto";
  if (ISO_DAY.test(v)) return `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}`;
  return (lang === "en" ? VALUE_WORDS_EN : VALUE_WORDS)[v] ?? v;
}

// La frase: «Mario ha modificato il viaggio «Roma»», «Mario ha aggiunto 3 attività»…
export function auditHeadline(e: AuditEntry, lang: Lang = "it"): { actor: string; text: string } {
  if (lang === "en") return auditHeadlineEn(e);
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

function auditHeadlineEn(e: AuditEntry): { actor: string; text: string } {
  const actor = e.actor_name || "A colleague";
  const l = ENTITY_LABELS_EN[e.entity];
  if (e.entity === "team") {
    if (e.action === "crea") return { actor: e.title || "A colleague", text: "joined the team" };
    if (e.action === "elimina") return e.title === actor ? { actor, text: "left the team" } : { actor, text: `removed ${e.title} from the team` };
    return { actor, text: `changed ${e.title}'s role` };
  }
  const many = e.cnt > 1;
  const name = !many && e.title ? ` “${e.title}”` : "";
  if (e.action === "crea") return { actor, text: many ? `added ${e.cnt} ${l.many}` : `added ${l.one}${name}` };
  if (e.action === "elimina") return { actor, text: many ? `deleted ${e.cnt} ${l.many}` : `deleted ${l.one}${name}` };
  return { actor, text: `edited ${l.one}${name}` };
}

// Cosa è cambiato, riga per riga («Titolo: Roma → Roma e dintorni»); per i dati personali solo il nome del campo
export function auditChangeLines(e: AuditEntry, lang: Lang = "it"): string[] {
  return Object.entries(e.changes ?? {}).map(([raw, c]) => {
    const field = lang === "en" ? (FIELD_EN[raw] ?? raw) : raw;
    if (!c || (c.o === undefined && c.n === undefined)) return field;
    return `${field}: ${auditValue(c.o, lang)} → ${auditValue(c.n, lang)}`;
  });
}
