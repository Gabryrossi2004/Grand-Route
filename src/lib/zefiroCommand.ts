// La barra di Zefiro: capisce cosa si vuole fare SENZA intelligenza artificiale (nessun costo AI).
// È un analizzatore di frasi fatto di parole chiave, in italiano e in inglese insieme: riconosce
//  · «vai a Clienti» / «open settings»            → una pagina del gestionale
//  · «giorno 3 del Giappone» / «ultimo giorno»      → un viaggio, e un giorno preciso
//  · «telefono di Gabriele Rossi» / «email di …»    → un dato di un cliente o di un fornitore
//  · il resto                                       → ricerca per nome tra viaggi, clienti e fornitori
// Puro e senza dipendenze: gira sia nel browser (pagine, istantaneo) sia sul server (dati).

export type PageKey =
  | "home" | "trips" | "newTrip" | "ops" | "messages" | "mail" | "clients" | "newClient" | "suppliers" | "orders"
  | "atlas" | "library" | "partners" | "board" | "settings" | "look" | "team" | "departments" | "discount"
  | "invite" | "guide" | "security" | "questions" | "calendar" | "stats" | "changeLog";

export const PAGES: { key: PageKey; href: string; aliases: string[] }[] = [
  { key: "home", href: "/dashboard", aliases: ["home", "pagina iniziale", "inizio", "dashboard", "start"] },
  { key: "trips", href: "/dashboard/trips", aliases: ["viaggi", "i miei viaggi", "elenco viaggi", "trips", "my trips", "all trips"] },
  { key: "newTrip", href: "/dashboard/trips/new", aliases: ["nuovo viaggio", "crea viaggio", "creare viaggio", "new trip", "create trip", "create a trip"] },
  { key: "ops", href: "/dashboard/operativo", aliases: ["operativo", "operazioni", "operations", "ops"] },
  { key: "messages", href: "/dashboard/messages", aliases: ["messaggi", "messaggi clienti", "messages", "client messages"] },
  { key: "mail", href: "/dashboard/posta", aliases: ["posta", "posta partner", "mail partner", "partner mail", "inbox", "mailbox"] },
  { key: "clients", href: "/dashboard/clients", aliases: ["clienti", "anagrafica", "anagrafiche", "rubrica", "anagrafica clienti", "rubrica clienti", "clients", "customers"] },
  { key: "newClient", href: "/dashboard/clients/new", aliases: ["nuovo cliente", "aggiungi cliente", "crea cliente", "new client", "add client", "add a client"] },
  { key: "suppliers", href: "/dashboard/suppliers", aliases: ["fornitori", "anagrafica fornitori", "rubrica fornitori", "suppliers"] },
  { key: "orders", href: "/dashboard/ordini", aliases: ["ordini", "orders"] },
  { key: "atlas", href: "/dashboard/mappamondo", aliases: ["atlas", "mappamondo", "mappa", "globo", "globe", "map"] },
  { key: "library", href: "/dashboard/library", aliases: ["libreria", "biblioteca", "library"] },
  { key: "partners", href: "/rete", aliases: ["partner", "rete", "rete partner", "partners", "network", "partner network"] },
  { key: "board", href: "/dashboard/community", aliases: ["community", "bacheca", "bacheca community", "board", "community board"] },
  { key: "settings", href: "/dashboard/settings", aliases: ["impostazioni", "settings", "preferenze", "preferences"] },
  { key: "look", href: "/dashboard/settings/personalizza", aliases: ["colori", "colori agenzia", "personalizza", "tema", "temi", "aspetto", "lingua", "colours", "colors", "theme", "appearance", "language", "customise", "customize"] },
  { key: "team", href: "/dashboard/team", aliases: ["team", "colleghi", "squadra", "team e reparti", "reparti", "team and departments"] },
  { key: "departments", href: "/dashboard/interni", aliases: ["interni", "smistamento", "reparti e smistamento", "interni e smistamento", "departments", "routing"] },
  { key: "discount", href: "/dashboard/sconto", aliases: ["sconto", "sconto rotta", "route discount", "discount"] },
  { key: "invite", href: "/dashboard/invita", aliases: ["invita", "invita un collega", "invito", "invite", "invite a colleague"] },
  { key: "guide", href: "/dashboard/settings/guida", aliases: ["guida", "guida all uso", "aiuto", "manuale", "guide", "user guide", "help", "manual"] },
  { key: "security", href: "/sicurezza", aliases: ["sicurezza", "verifica in due passaggi", "due passaggi", "2fa", "security", "two step", "two factor"] },
  { key: "questions", href: "/dashboard/domande", aliases: ["domande", "le mie domande", "my questions", "questions"] },
  { key: "calendar", href: "/dashboard/calendar", aliases: ["calendario", "calendar", "agenda"] },
  { key: "stats", href: "/dashboard/statistiche", aliases: ["statistiche", "numeri", "stats", "statistics", "analytics"] },
  { key: "changeLog", href: "/dashboard/registro", aliases: ["registro", "registro modifiche", "registro delle modifiche", "change log", "changelog", "audit log"] },
];

export type ContactField = "phone" | "email" | "address" | "birth" | "fiscal" | "passport" | "idcard" | "notes";
export type DayRef = { n: number } | { last: true } | { month: number; day: number };
export type EntityHint = "client" | "supplier" | "trip" | null;

export type Intent =
  | { kind: "page"; key: PageKey; href: string }
  | { kind: "trip"; tripQuery: string; day: DayRef | null }
  | { kind: "contact"; field: ContactField | "all" | null; who: string; hint: EntityHint }
  | { kind: "search"; query: string; hint: EntityHint; go: boolean }
  | { kind: "empty" };

/** Minuscolo, senza accenti né punteggiatura: «Città» → «citta». */
export function norm(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const words = (text: string) => norm(text).split(" ").filter(Boolean);

// Verbi e parole di cornice: non fanno parte del nome da cercare
const FILLER = new Set(
  (
    "vai va vado portami porta portare apri aprimi aprire mostra mostrami mostrare fammi fai vedere vedi cerca cercami trova trovami dammi dimmi dire " +
    "voglio vorrei puoi potresti per favore grazie ciao zefiro scrivi " +
    "go goto open show take me find search give tell want would like can could you please hey " +
    "a al allo alla ai agli alle all il lo la le i gli l un una uno the of to for in on at my mio mia miei mie " +
    "di del dello della dei degli delle dal dalla nel nella nello sul sulla su da con " +
    "qual quale quali qua e è what whats is are whos who where dove che cosa cos " +
    "pagina sezione schermata page section screen menu"
  ).split(" "),
);
const TITLES = new Set("sig sigra sigr signor signora signori sig.ra dott dottor dottoressa dr mr mrs ms miss mister sir madam".split(" "));
const HINT_WORDS: Record<string, EntityHint> = {
  cliente: "client", clienti: "client", client: "client", clients: "client", customer: "client",
  fornitore: "supplier", fornitori: "supplier", supplier: "supplier", suppliers: "supplier",
  viaggio: "trip", viaggi: "trip", trip: "trip", trips: "trip", itinerario: "trip", itinerary: "trip", tour: "trip",
};
// «dammi l'anagrafica di…», «scheda di…», «dati di…»: tutti i dati della persona
const CARD_WORDS = new Set(
  "anagrafica anagrafiche scheda schede dati dato profilo contatto contatti rubrica informazioni info dettagli dettaglio card profile details detail contact record file".split(" "),
);
const DAY_WORDS = new Set(["giorno", "giornata", "day"]);

const FIELD_WORDS: Record<string, ContactField> = {
  telefono: "phone", tel: "phone", cellulare: "phone", cell: "phone", numero: "phone", recapito: "phone", whatsapp: "phone", chiama: "phone", chiamare: "phone",
  phone: "phone", mobile: "phone", number: "phone", call: "phone", telephone: "phone",
  email: "email", mail: "email", e: "email",
  indirizzo: "address", residenza: "address", abita: "address", address: "address", lives: "address",
  compleanno: "birth", nascita: "birth", nato: "birth", nata: "birth", birthday: "birth", birth: "birth", born: "birth",
  fiscale: "fiscal", cf: "fiscal", fiscal: "fiscal", tax: "fiscal",
  passaporto: "passport", passport: "passport",
  documento: "idcard", identita: "idcard", idcard: "idcard",
  note: "notes", notes: "notes",
};
// «e» è anche la congiunzione «e»: conta come email solo se preceduta da «e-mail» (normalizzata in «e mail»)
delete FIELD_WORDS.e;

const IT_ORD: Record<string, number> = {
  primo: 1, prima: 1, secondo: 2, seconda: 2, terzo: 3, terza: 3, quarto: 4, quarta: 4, quinto: 5, quinta: 5, sesto: 6, sesta: 6,
  settimo: 7, settima: 7, ottavo: 8, ottava: 8, nono: 9, nona: 9, decimo: 10, decima: 10, undicesimo: 11, dodicesimo: 12,
  uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12,
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
};
const LAST_WORDS = new Set(["ultimo", "ultima", "last", "final"]);

const MONTHS: Record<string, number> = {
  gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12,
  gen: 1, feb: 2, mar: 3, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, set: 9, ott: 10, nov: 11, dic: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, dec: 12,
};
const MONTH_FULL = Object.keys(MONTHS).filter((m) => m.length > 3);
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");

/** Estrae una data («12 maggio», «may 12», «12/05») e restituisce il testo senza di essa. */
function takeDate(text: string): { rest: string; date: { month: number; day: number } | null } {
  const lower = text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  let m = lower.match(/\b(\d{1,2})[/.](\d{1,2})(?:[/.]\d{2,4})?\b/);
  if (m) {
    const day = Number(m[1]), month = Number(m[2]);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) return { rest: lower.replace(m[0], " "), date: { month, day } };
  }
  m = lower.match(new RegExp(`\\b(\\d{1,2})\\s*(?:st|nd|rd|th|o|a)?\\s+(?:of\\s+)?(${MONTH_RE})\\b`));
  if (m) return { rest: lower.replace(m[0], " "), date: { month: MONTHS[m[2]], day: Number(m[1]) } };
  m = lower.match(new RegExp(`\\b(${MONTH_FULL.join("|")}|jan|may|jun|jul|aug|sep|oct|dec)\\s+(\\d{1,2})\\b`));
  if (m) return { rest: lower.replace(m[0], " "), date: { month: MONTHS[m[1]], day: Number(m[2]) } };
  return { rest: lower, date: null };
}

/** Cerca «giorno 3», «3° giorno», «terzo giorno», «day 3», «ultimo giorno»… e toglie quelle parole. */
function takeDay(tokens: string[]): { rest: string[]; day: DayRef | null; hadDayWord: boolean } {
  const hadDayWord = tokens.some((t) => DAY_WORDS.has(t));
  for (let i = 0; i < tokens.length; i++) {
    if (!DAY_WORDS.has(tokens[i])) continue;
    const next = tokens[i + 1], prev = tokens[i - 1];
    const asNumber = (w: string | undefined) => (w === undefined ? null : /^\d{1,2}$/.test(w) ? Number(w) : /^(\d{1,2})(st|nd|rd|th|o|a)$/.test(w) ? parseInt(w, 10) : IT_ORD[w] ?? null);
    // «giorno n 3» / «giorno numero 3»
    if ((next === "n" || next === "numero" || next === "no") && asNumber(tokens[i + 2]) !== null) {
      return { rest: tokens.filter((_, k) => k !== i && k !== i + 1 && k !== i + 2), day: { n: asNumber(tokens[i + 2])! }, hadDayWord };
    }
    const after = asNumber(next);
    if (after !== null && after > 0) return { rest: tokens.filter((_, k) => k !== i && k !== i + 1), day: { n: after }, hadDayWord };
    const before = asNumber(prev);
    if (before !== null && before > 0) return { rest: tokens.filter((_, k) => k !== i && k !== i - 1), day: { n: before }, hadDayWord };
    if (prev && LAST_WORDS.has(prev)) return { rest: tokens.filter((_, k) => k !== i && k !== i - 1), day: { last: true }, hadDayWord };
    if (next && LAST_WORDS.has(next)) return { rest: tokens.filter((_, k) => k !== i && k !== i + 1), day: { last: true }, hadDayWord };
  }
  return { rest: tokens, day: null, hadDayWord };
}

const PAGE_FILLER = new Set(["pagina", "sezione", "page", "section", "screen", "schermata", "menu", "nuova", "new"]);

function matchPage(tokens: string[]): Intent | null {
  const joined = tokens.join(" ");
  if (!joined) return null;
  // «nuovo viaggio» ha filler dentro l'alias: prima prova col testo intero, poi senza parole di cornice
  const plain = tokens.filter((t) => !PAGE_FILLER.has(t) || joined === t).join(" ");
  for (const candidate of [joined, plain]) {
    for (const page of PAGES) {
      if (page.aliases.some((alias) => norm(alias) === candidate)) return { kind: "page", key: page.key, href: page.href };
    }
  }
  return null;
}

/** Il cuore: da una frase scritta a un'intenzione. */
export function parseCommand(text: string): Intent {
  const raw = text.trim();
  if (!raw) return { kind: "empty" };

  const { rest, date } = takeDate(raw);
  const tokens = words(rest);
  const verbs = tokens.some((t) => ["vai", "va", "vado", "portami", "porta", "apri", "aprimi", "go", "goto", "open", "take"].includes(t));

  // 1) un giorno di un viaggio
  const { rest: afterDay, day: dayWord, hadDayWord } = takeDay(tokens);
  const isDataQuestion = tokens.some((t) => FIELD_WORDS[t]); // «compleanno di Mario 12 maggio» non è un giorno di viaggio
  const day: DayRef | null =
    dayWord ?? (date && !isDataQuestion && (hadDayWord || afterDay.some((t) => t.length > 1)) ? { month: date.month, day: date.day } : null);
  if (day && (hadDayWord || date)) {
    const tripQuery = afterDay
      .filter((t) => !FILLER.has(t) && !HINT_WORDS[t] && !LAST_WORDS.has(t) && !TITLES.has(t))
      .join(" ");
    return { kind: "trip", tripQuery, day };
  }

  // 2) un dato di una persona (telefono, email…)
  const fieldsFound = tokens.filter((t) => FIELD_WORDS[t]);
  if (fieldsFound.length) {
    const priority: ContactField[] = ["email", "fiscal", "passport", "idcard", "birth", "address", "notes", "phone"];
    const kinds = new Set(fieldsFound.map((t) => FIELD_WORDS[t]));
    const field = priority.find((f) => kinds.has(f)) ?? null;
    let hint: EntityHint = null;
    for (const t of tokens) if (HINT_WORDS[t] === "client" || HINT_WORDS[t] === "supplier") hint = HINT_WORDS[t];
    const who = tokens
      .filter((t) => !FIELD_WORDS[t] && !FILLER.has(t) && !TITLES.has(t) && !HINT_WORDS[t] && !["codice", "carta", "di", "id"].includes(t))
      .join(" ");
    if (who) return { kind: "contact", field, who, hint };
  }

  // 2b) «l'anagrafica di Mario Rossi»: tutta la scheda della persona
  if (tokens.some((t) => CARD_WORDS.has(t))) {
    let hint: EntityHint = null;
    for (const t of tokens) if (HINT_WORDS[t] === "client" || HINT_WORDS[t] === "supplier") hint = HINT_WORDS[t];
    const who = tokens.filter((t) => !CARD_WORDS.has(t) && !FILLER.has(t) && !TITLES.has(t) && !HINT_WORDS[t]).join(" ");
    if (who) return { kind: "contact", field: "all", who, hint };
  }

  // 3) una pagina del gestionale
  const bare = tokens.filter((t) => !FILLER.has(t) || PAGE_FILLER.has(t));
  const page = matchPage(bare) ?? matchPage(tokens.filter((t) => !FILLER.has(t)));
  if (page) return page;

  // 4) ricerca per nome
  let hint: EntityHint = null;
  for (const t of tokens) if (HINT_WORDS[t]) hint = HINT_WORDS[t];
  const query = tokens.filter((t) => !FILLER.has(t) && !HINT_WORDS[t] && !TITLES.has(t)).join(" ");
  if (!query) return { kind: "empty" };
  return { kind: "search", query, hint, go: verbs };
}

// ——— Confronto tra parole (tollera accenti, parole a metà e piccoli errori di battitura) ———

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = keep;
    }
  }
  return prev[b.length];
}

function tokenScore(q: string, h: string): number {
  if (q === h) return 1;
  if (q.length >= 2 && h.startsWith(q)) return 0.9; // «giapp» → «giappone»
  if (q.length >= 4 && h.length >= 4 && q.startsWith(h)) return 0.7;
  if (q.length >= 4 && editDistance(q, h, 1) <= 1) return 0.75; // un errore di battitura
  if (q.length >= 8 && editDistance(q, h, 2) <= 2) return 0.6;
  return 0;
}

/** Per i risultati «forse intendi»: almeno la metà delle parole cercate trovate. */
export const APPROX_MIN = 0.5;

/** 0 = non c'entra; 1 = tutte le parole cercate trovate. Con parole mancanti non è mai un 1 pieno. */
export function matchScore(query: string, haystack: string): { score: number; full: boolean } {
  const q = words(query);
  if (!q.length) return { score: 0, full: false };
  const h = words(haystack);
  let sum = 0;
  let matched = 0;
  for (const token of q) {
    let best = 0;
    for (const w of h) best = Math.max(best, tokenScore(token, w));
    if (best > 0) matched++;
    sum += best;
  }
  return { score: sum / q.length, full: matched === q.length };
}
