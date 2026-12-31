// La barra di Zefiro: capisce cosa si vuole fare SENZA intelligenza artificiale (nessun costo AI).
// È un analizzatore di frasi fatto di parole chiave, in italiano e in inglese insieme: riconosce
//  · «vai a Clienti» / «open settings»            → una pagina del gestionale
//  · «giorno 3 del Giappone» / «ultimo giorno»      → un viaggio, e un giorno preciso
//  · «telefono di Gabriele Rossi» / «email di …»    → un dato di un cliente o di un fornitore
//  · il resto                                       → ricerca per nome tra viaggi, clienti e fornitori
// Puro: gira sia nel browser (pagine, istantaneo) sia sul server (dati).
import { flightAsk } from "@/lib/zefiroFlightAsk";
import { parseMail, type MailAsk } from "./zefiroMail";
import { explicitWebAsk } from "./webAsk";
import { rephrase } from "./zefiroPhrases";
import { spoken } from "./zefiroSpoken";
import { tradeAsk, tradeGuess, type TradeId } from "./zefiroTrade";

export type PageKey =
  | "home" | "trips" | "newTrip" | "ops" | "messages" | "mail" | "clients" | "newClient" | "suppliers" | "orders"
  | "atlas" | "library" | "partners" | "board" | "settings" | "look" | "team" | "departments" | "discount"
  | "invite" | "guide" | "security" | "questions" | "calendar" | "stats" | "changeLog" | "quotes" | "quickQuotes";

export const PAGES: { key: PageKey; href: string; aliases: string[] }[] = [
  { key: "home", href: "/dashboard", aliases: ["home", "pagina iniziale", "inizio", "dashboard", "start"] },
  { key: "trips", href: "/dashboard/trips", aliases: ["viaggi", "i miei viaggi", "elenco viaggi", "trips", "my trips", "all trips"] },
  { key: "quotes", href: "/dashboard/preventivi", aliases: ["preventivi", "i miei preventivi", "elenco preventivi", "vendite", "fasi di vendita", "quotes", "my quotes", "sales", "pipeline"] },
  { key: "quickQuotes", href: "/dashboard/preventivi/rapidi", aliases: ["preventivo rapido", "preventivi rapidi", "nuovo preventivo rapido", "preventivo veloce", "quick quote", "quick quotes", "new quick quote"] },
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
  { key: "security", href: "/sicurezza", aliases: ["sicurezza", "verifica in due passaggi", "due passaggi", "2fa", "email di accesso", "cambio email", "security", "two step", "two factor", "sign in email"] },
  { key: "questions", href: "/dashboard/domande", aliases: ["domande", "le mie domande", "my questions", "questions"] },
  { key: "calendar", href: "/dashboard/calendar", aliases: ["calendario", "calendar", "agenda"] },
  { key: "stats", href: "/dashboard/statistiche", aliases: ["statistiche", "numeri", "stats", "statistics", "analytics"] },
  { key: "changeLog", href: "/dashboard/registro", aliases: ["registro", "registro modifiche", "registro delle modifiche", "change log", "changelog", "audit log"] },
];

export type ContactField = "phone" | "email" | "address" | "birth" | "fiscal" | "passport" | "idcard" | "notes";
export type DayRef = { n: number } | { last: true } | { month: number; day: number };
export type EntityHint = "client" | "supplier" | "trip" | null;

export type Period = "today" | "tomorrow" | "week" | "month" | "nextMonth" | "upcoming" | "overdue";
export type QueryKey =
  | "departures" | "tripsDraft" | "tripsNoPrice" | "tripsPending" | "tripsChanges" | "tripFact" | "tripActs"
  | "birthdays" | "docExpiry" | "ops" | "opsToConfirm" | "servicesToBook" | "payments" | "unreadMessages" | "quotes";
export type TripFactField = "start" | "end" | "duration" | "price" | "budget" | "assigned" | "code";
/** Quali preventivi: una fase, tutti quelli aperti, o quelli fermi da richiamare. */
export type QuotesAsk = "da_inviare" | "inviato" | "trattativa" | "vinto" | "perso" | "aperti" | "richiamare";
export type ActKind = "volo" | "alloggio" | "transfer" | "treno" | "traghetto" | "crociera" | "ristorante";
export type TripTool = "trip-translate" | "trip-review" | "trip-suggest" | "trip-checklist" | "trip-describe" | "trip-edit" | "trip-photos" | "trip-hotels";

export type ExcelList = "clienti" | "viaggi" | "preventivi" | "pagamenti";
export type Intent =
  | { kind: "page"; key: PageKey; href: string }
  | { kind: "trip"; tripQuery: string; day: DayRef | null; list?: boolean }
  | {
      kind: "query";
      q: QueryKey;
      period: Period | null;
      tripQuery: string;
      field?: TripFactField;
      act?: ActKind;
      day?: DayRef | null;
      months?: number;
      docs?: "passport" | "idcard" | "all";
      direction?: "incasso" | "pagamento" | null;
      quotes?: QuotesAsk;
    }
  | { kind: "newClient"; name: string; phone: string | null; email: string | null }
  | { kind: "duplicate"; tripQuery: string }
  | { kind: "tripLink"; tripQuery: string }
  | { kind: "word"; what: "trip" | "quote"; query: string; internal: boolean }
  | { kind: "mail"; mail: MailAsk }
  | { kind: "excel"; list: ExcelList | null }
  | { kind: "confirmService"; query: string }
  | { kind: "tripTool"; tool: TripTool; tripQuery: string }
  | { kind: "newTripAi"; brief: string }
  | { kind: "help"; question: string }
  /** domanda sul mondo: si cerca su internet. «sure»: l'ha chiesto apertamente */
  | { kind: "web"; question: string; sure: boolean }
  /** consigli sui voli (zefiroFlights.ts); «or»: cosa si sarebbe capito altrimenti, se lì non c'è una risposta */
  | { kind: "flight"; question: string; or: Intent }
  // una domanda del mestiere («dice che è caro, cosa rispondo»): se manca la risposta si fa «or» (src/lib/zefiroTradeAnswer.ts)
  | { kind: "trade"; id: TradeId; question: string; or: Intent }
  // «le mie ricerche»: la cronologia di quelle su internet
  | { kind: "searches" }
  | { kind: "ai"; question: string; search?: Extract<Intent, { kind: "search" }> }
  | { kind: "contact"; field: ContactField | "all" | null; who: string; hint: EntityHint }
  | { kind: "search"; query: string; hint: EntityHint; go: boolean; category?: string; latest?: boolean }
  | { kind: "empty" };

const ADVICE = /\b(?:(?:che|cosa|come) (?:faccio|fanno|dico|scrivo|rispondo|propongo|vanno|consiglio|mi muovo|control|devono|possono|deve)|come (?:l|lo|la|li|gli|le) \w+|si puo|ce la fanno?|(?:basta|bastano|conviene|meglio)|consigli|sara pront[ao]|intollerant\w*|allergic\w*|celiac\w*|varicella|si e rott[oa]|non trova(?:no)? piu|rischios[oa]|non (?:e|sono) salit[oaei]|quando chiedo|non part(?:e|ono) piu|parole base)\b/;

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
/** «i migliori ristoranti di Lisbona», «voli low cost per Londra»: si parla del mondo, non dei viaggi dell'agenzia. */
const ABOUT_WORLD = /\b(?:miglior[ei]?|piu (?:bell|buon|economic|lussuos|vicin)\w*|best|cheapest|top \d+|consigli\w*|recommend\w*|low cost|di lusso|luxury|[1-7] stelle|[1-7] star|economic[oi]|quanto costa (?:dormire|mangiare|un volo|volare|una notte|vivere))\b/;
/** «come posso arrivare da Ao Nang a Railay», «quanto dista…», «cosa vedere a Lisbona»: anche questo è il mondo (Gabriele, 31/12/2026). */
const ON_THE_ROAD = new RegExp(
  "^(?:(?:ciao|zefiro|scusa|e|ma|mi dici|dimmi|sai|vorrei sapere|mi sai dire|hi|hello|please|tell me|do you know) )*(?:" +
    "come (?:(?:posso|si|si puo|possiamo|possono|devo|faccio (?:a|ad)|mi|ci|fare per|e possibile) )?(?:arriv|raggiung|andar|va |vado |vai |spost|muov)\\w* ?.*(?:\\b(?:a|ad|al|alla|all|allo|ai|agli|alle|in|da|dal|dalla|fino|verso)\\b.*\\w{3})" +
    "|come (?:(?:posso|si|si puo|possiamo|devo) )?raggiung\\w+ \\w{3}" +
    "|(?:quanto (?:dista|distano|e lontan[oa]|ci vuole|ci si mette|ci si impiega|tempo ci vuole)|quant e lontan[oa]|(?:che|qual e la) distanza|distanza) .*\\b(?:da|dal|dalla|dall|tra|fra)\\b" +
    "|(?:cosa|che cosa|dove) (?:c e da )?(?:vedere|visitare|mangiare|fare|dormire|si mangia|si puo vedere|si puo fare) .*\\b(?:a|ad|al|alla|in|nel|nella|nei|vicino|intorno)\\b.*\\w{3}" +
    "|(?:c e|ci sono|esiste|esistono) (?:un|una|dei|degli|delle)? ?(?:tren|bus|autobus|pullman|traghett|vol|barc|navett|metro|aliscaf)\\w* .*\\b(?:da|dal|dalla|per|tra|fra)\\b" +
    "|(?:how (?:do|can|could|should) (?:i|you|we) (?:get|go|travel|reach)|how to (?:get|go|travel|reach)|what is the best way to (?:get|reach|travel)) .*\\w{3}" +
    "|(?:how far (?:is|are)|how long does it take|what is the distance|distance) .*\\b(?:from|to|between)\\b" +
    "|(?:what|where) to (?:see|do|visit|eat|stay) .*\\b(?:in|at|near|around)\\b.*\\w{3}" +
    "|(?:is|are) there (?:a|an|any)? ?(?:train|bus|buses|ferry|ferries|flight|boat|shuttle)\\w* .*\\b(?:from|to|between)\\b)",
);
// parole del gestionale: con queste si parla del sito o dell'agenzia
const OF_OURS = new Set(
  ("cliente clienti fornitore fornitori viaggio viaggi pratica pratiche preventivo preventivi fattura fatture pagina pagine sezione menu sito gestionale schermata impostazioni archivio elenco lista scheda account profilo pulsante calendario agenda bacheca itinerario itinerari " +
    "grand route zefiro partner squadra team collega colleghi oggi domani " +
    "client clients supplier suppliers trip trips quote quotes invoice invoices page pages section site settings archive list button calendar account profile itinerary itineraries today tomorrow").split(" "),
);
const words = (text: string) => norm(text).split(" ").filter(Boolean);

// Verbi e parole di cornice: non fanno parte del nome da cercare
const FILLER = new Set(
  (
    "vai va vado portami porta portare apri aprimi aprire mostra mostrami mostrare fammi fai vedere vedi cerca cercami trova trovami dammi dimmi dire " +
    "voglio vorrei puoi potresti per favore grazie ciao zefiro scrivi " +
    "go goto open show take me find search give tell want would like can could you please hey " +
    "a al allo alla ai agli alle all il lo la le i gli l un una uno the of to for in on at my mio mia miei mie " +
    "di del dello della dei degli delle dal dalla dai dagli dalle nel nella nello nei negli nelle sul sulla sui sugli sulle su da con " +
    "qual quale quali qua e è what whats is are whos who where dove che cosa cos " +
    "pagina sezione schermata page section screen menu"
  ).split(" "),
);
const TITLES = new Set("sig sigra sigr signor signora signori sig.ra dott dottor dottoressa dr mr mrs ms miss mister sir madam".split(" "));
const HINT_WORDS: Record<string, EntityHint> = {
  cliente: "client", clienti: "client", client: "client", clients: "client", customer: "client",
  fornitore: "supplier", fornitori: "supplier", supplier: "supplier", suppliers: "supplier",
  viaggio: "trip", viaggi: "trip", pratica: "trip", cartella: "trip", fascicolo: "trip", roba: "trip", trip: "trip", trips: "trip", itinerario: "trip", itinerary: "trip", tour: "trip",
};
// «dammi l'anagrafica di…», «scheda di…», «dati di…»: tutti i dati della persona
const CARD_WORDS = new Set(
  "anagrafica anagrafiche scheda schede dati dato profilo contatto contatti rubrica informazioni info dettagli dettaglio card profile details detail contact record file".split(" "),
);
// «cosa c'è il giorno 3»: si vuole l'elenco delle attività, non aprire la pagina
const LIST_WORDS = new Set("cosa attivita programma elenca elenco lista activities activity schedule itinerary what whats list agenda".split(" "));
const SUPPLIER_CATEGORY: Record<string, string> = {
  trasporti: "trasporto", trasporto: "trasporto", autisti: "trasporto", autista: "trasporto", noleggio: "trasporto", transfer: "trasporto", transport: "trasporto", drivers: "trasporto",
  alloggi: "alloggio", alloggio: "alloggio", hotel: "alloggio", strutture: "alloggio", accommodation: "alloggio", hotels: "alloggio",
  guide: "attivita", escursioni: "attivita", esperienze: "attivita", attivita: "attivita", activities: "attivita", guides: "attivita", excursions: "attivita",
  ristoranti: "ristorazione", ristorazione: "ristorazione", ristorante: "ristorazione", restaurants: "ristorazione", restaurant: "ristorazione",
};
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

/** Il riconoscimento di base: pagine, giorno di un viaggio, dati di una persona, ricerca per nome. */
function parseBasic(text: string): Intent {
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
      .filter((t) => !FILLER.has(t) && !HINT_WORDS[t] && !LAST_WORDS.has(t) && !TITLES.has(t) && !LIST_WORDS.has(t) && t.length > 1)
      .join(" ");
    const wantsList = tokens.some((t) => LIST_WORDS.has(t));
    return { kind: "trip", tripQuery, day, ...(wantsList ? { list: true } : {}) };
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
  const latest = tokens.some((t) => ["ultimo", "ultima", "last", "latest", "recente", "recent"].includes(t));
  let category: string | undefined;
  if (hint === "supplier") for (const t of tokens) if (SUPPLIER_CATEGORY[t]) category = SUPPLIER_CATEGORY[t];
  const query = tokens
    .filter((t) => !FILLER.has(t) && !HINT_WORDS[t] && !TITLES.has(t) && !(latest && ["ultimo", "ultima", "last", "latest", "recente", "recent"].includes(t)) && !(hint === "supplier" && SUPPLIER_CATEGORY[t]))
    .join(" ");
  if (!query && !category) return { kind: "empty" };
  return { kind: "search", query, hint, go: verbs, ...(category ? { category } : {}), ...(latest && hint === "trip" ? { latest: true } : {}) };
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

// ——— Livello superiore: azioni, elenchi (scadenze, servizi, pagamenti…), domande «come si fa» e domande libere ———

const has = (tokens: string[], ...ws: string[]) => ws.some((w) => tokens.includes(w));
const hasPhrase = (norm: string, ...ps: string[]) => ps.some((p) => norm.includes(p));

const QUESTION_START = new Set("quali quanti quante quanto quanta chi che quando dove come perche cosa which how who what when where why whose".split(" "));
// verbi e parole delle domande («quando parte», «quanti giorni dura»…): non fanno parte del nome del viaggio
const NOISE = new Set("parte partono partenza partenze dura durata segue seguono occupa gestisce costa prezzo torna ritorna rientra finisce termina ora orario c ce ho devo fare giorni giorno day days volo voli treno".split(" "));
const PERIOD_STOP = new Set(
  "oggi today domani tomorrow questa questo settimana settimane week mese mesi month months prossimo prossima prossimi prossime next upcoming entro within scaduti scaduto scadute scadono overdue late ritardo".split(" "),
);

function quotesAsk(n: string, tokens: string[]): QuotesAsk | null {
  if (!has(tokens, "preventivo", "preventivi", "quote", "quotes")) return null;
  if (has(tokens, "richiamare", "ricontattare", "sollecitare", "fermi", "fermo", "stale", "stuck") || hasPhrase(n, "follow up", "chase")) return "richiamare";
  if (hasPhrase(n, "da inviare", "da mandare", "non inviati", "to send", "not sent", "unsent")) return "da_inviare";
  if (has(tokens, "trattativa", "trattative", "discussion", "negotiation")) return "trattativa";
  // «non confermati» prima di «confermati»
  if (has(tokens, "persi", "perso", "rifiutati", "lost", "rejected", "unconfirmed") || hasPhrase(n, "non confermat", "non accettat", "not confirmed", "not accepted")) return "perso";
  if (has(tokens, "vinti", "vinto", "accettati", "confermati", "won", "accepted", "confirmed")) return "vinto";
  if (has(tokens, "inviati", "mandati", "sent") || hasPhrase(n, "in attesa", "senza risposta", "awaiting", "waiting", "no reply")) return "inviato";
  if (has(tokens, "aperti", "aperto", "attivi", "open", "active") || hasPhrase(n, "in corso", "quanti preventivi", "how many quotes")) return "aperti";
  return null;
}

function detectPeriod(n: string, tokens: string[]): Period | null {
  if (hasPhrase(n, "prossimo mese", "mese prossimo", "next month")) return "nextMonth";
  if (hasPhrase(n, "questa settimana", "this week", "settimana") || has(tokens, "week")) return "week";
  if (hasPhrase(n, "questo mese", "this month") || has(tokens, "mese", "month")) return "month";
  if (has(tokens, "oggi", "today")) return "today";
  if (has(tokens, "domani", "tomorrow")) return "tomorrow";
  if (has(tokens, "scaduti", "scaduto", "scadute", "scaduta", "overdue", "late", "ritardo", "arretrati")) return "overdue";
  if (has(tokens, "prossimi", "prossime", "prossimo", "prossima", "upcoming", "next", "imminenti", "vicini", "vicine")) return "upcoming";
  return null;
}

const ACT_WORDS: Record<string, ActKind> = {
  dormono: "alloggio", dormire: "alloggio", dorme: "alloggio", dormiamo: "alloggio", dormiranno: "alloggio", stay: "alloggio", stays: "alloggio", sleep: "alloggio", sleeping: "alloggio", accommodation: "alloggio",
  volo: "volo", voli: "volo", flight: "volo", flights: "volo", aereo: "volo",
  treno: "treno", treni: "treno", train: "treno", trains: "treno",
  transfer: "transfer", transfers: "transfer",
  traghetto: "traghetto", traghetti: "traghetto", ferry: "traghetto", ferries: "traghetto",
  crociera: "crociera", cruise: "crociera",
  ristorante: "ristorante", ristoranti: "ristorante", cena: "ristorante", cene: "ristorante", pranzo: "ristorante", restaurant: "ristorante", restaurants: "ristorante", dinner: "ristorante", lunch: "ristorante",
};
const STAY_WORDS = ["hotel", "alloggio", "alloggi", "albergo", "alberghi"];

const TOOL_RULES: { tool: TripTool; test: (n: string, t: string[]) => boolean }[] = [
  { tool: "trip-translate", test: (n, t) => has(t, "traduci", "tradurre", "traduzione", "translate", "translation") },
  { tool: "trip-review", test: (n, t) => has(t, "controlla", "verifica", "revisiona", "controllare", "check", "review") && has(t, "viaggio", "itinerario", "trip", "itinerary") },
  { tool: "trip-suggest", test: (n, t) => has(t, "suggerisci", "suggerimenti", "suggest", "suggestions", "consigliami") && has(t, "attivita", "idee", "activities", "ideas", "cosa") },
  { tool: "trip-hotels", test: (n, t) => has(t, "hotel", "alberghi", "albergo", "strutture", "struttura", "hotels", "accommodation", "accommodations") && has(t, "suggerisci", "suggerimenti", "consigliami", "consiglia", "segnalami", "suggest", "recommend") },
  { tool: "trip-checklist", test: (n, t) => has(t, "checklist") },
  { tool: "trip-photos", test: (n, t) => has(t, "foto", "fotografie", "immagini", "photos", "pictures", "images") && has(t, "aggiungi", "metti", "inserisci", "cerca", "trova", "add", "find", "put") },
  { tool: "trip-describe", test: (n, t) => hasPhrase(n, "completa le descrizioni", "completa descrizioni", "scrivi le descrizioni", "complete the descriptions", "write the descriptions") },
  { tool: "trip-edit", test: (n) => hasPhrase(n, "modifica con zefiro", "modifica il viaggio con", "edit with zefiro", "edit the trip with") },
];

const MONTHS_RE = /(?:entro|within|nei prossimi|in the next)?\s*(\d{1,2})\s*(?:mesi|mese|months|month)/;

// Parole delle richieste di file: non fanno parte del nome del viaggio
const FILE_WORDS = new Set(
  ("word docx doc file documento formato versione scarica scaricami scaricare esporta esportami esportare prepara preparami preparare crea creami genera generami stampa manda mandami serve " +
    "preventivo preventivi rapido interno interna commissione commissioni netto " +
    "document format version download export prepare make create generate send need quote quotes quick internal commission net as").split(" "),
);

/** «Fammi il Word del viaggio in Giappone», «Excel dei clienti»: file pronti, senza AI. */
function fileAsk(tokens: string[], base: (drop: (t: string) => boolean) => string): Intent | null {
  // «come si importa da Excel?», «carica l'Excel dei clienti»: è un'altra cosa
  if (QUESTION_START.has(tokens[0] ?? "") || has(tokens, "importa", "importare", "carica", "caricare", "import", "upload")) return null;
  if (has(tokens, "word", "docx")) {
    const quote = has(tokens, "preventivo", "quote");
    return { kind: "word", what: quote ? "quote" : "trip", query: base((t) => FILE_WORDS.has(t)), internal: quote && has(tokens, "interno", "interna", "commissione", "commissioni", "netto", "internal", "commission", "net") };
  }
  if (!has(tokens, "excel", "xlsx", "xls")) return null;
  const list: ExcelList | null = has(tokens, "pagamenti", "incassi", "scadenze", "payments", "receipts") ? "pagamenti"
    : has(tokens, "preventivi", "quotes") ? "preventivi"
    : has(tokens, "clienti", "rubrica", "clients", "customers") ? "clienti"
    : has(tokens, "viaggi", "pratiche", "trips") ? "viaggi" : null;
  return { kind: "excel", list };
}

const SEARCHES = /^(?:(?:zefiro|mostrami|mostra|fammi vedere|fammi rivedere|vedi|apri|dammi|dove trovo|show me|show|open|see) )*(?:(?:le|la|lo|il|the|my|mie|mia|mio|tutte) )*(?:cronologia(?: (?:delle )?ricerche)?|storico (?:delle )?ricerche|ultime ricerche|ricerche(?: (?:recenti|fatte|passate|precedenti|salvate|vecchie))?(?: (?:su|in) internet| online)?|ricerche che ho fatto|search history|(?:recent |past |previous |old |saved )?(?:internet |online |web )?searches)$/;

/** Il cuore: da una frase scritta a un'intenzione. I modi di dire (zefiroPhrases.ts) diventano prima una frase nota. */
export function parseCommand(text: string): Intent {
  // «cerca su internet …»: detto chiaramente, viene prima di tutto
  const web = explicitWebAsk(text);
  if (web) return { kind: "web", question: web, sure: true };
  if (SEARCHES.test(norm(text))) return { kind: "searches" };
  if (parseMail(text)) return parseMine(text);
  // senza saluti, fretta e abbreviazioni: «veloce: 2 pax 7 nt x Creta pls»
  // «cosa vuol dire pax»: la parola va lasciata com'è
  const said = tradeAsk(norm(text)) === "glossario" ? text.trim() : spoken(text);
  const mine = parseMine(said);
  if (mine.kind === "mail" || mine.kind === "empty") return mine;
  // le pagine del sito vengono prima
  const lost = mine.kind === "ai" || mine.kind === "help" || (mine.kind === "web" && !mine.sure);
  // «la signora va nel panico in aereo, che faccio» somiglia a una domanda sui viaggi: vale il mestiere solo se chiede consiglio
  const advice = lost || ((mine.kind === "query" || mine.kind === "contact") && ADVICE.test(norm(said)));
  const id = mine.kind === "page" ? null : (tradeAsk(norm(said)) ?? (advice ? tradeGuess(norm(said)) : null));
  const or: Intent = id ? { kind: "trade", id, question: said.slice(0, 500), or: mine } : mine;
  // chi ha paura di volare vuole consigli per il cliente, non l'elenco delle compagnie
  return id !== "volo_paura" && flightAsk(norm(said)) ? { kind: "flight", question: said.slice(0, 300), or } : or;
}

function parseMine(text: string): Intent {
  if (!parseMail(text) && ON_THE_ROAD.test(norm(text)) && !words(text).slice(1).some((w) => OF_OURS.has(w))) return { kind: "web", question: text.trim().slice(0, 300), sure: false };
  const known = parseMail(text) || ABOUT_WORLD.test(norm(text)) ? null : rephrase(norm(text));
  return parsePlain(known ?? text);
}

function parsePlain(text: string): Intent {
  const raw = text.trim();
  if (!raw) return { kind: "empty" };
  // «invia una mail a … chiedendo …»: prima di tutto il resto, il messaggio può contenere qualsiasi parola
  const mail = parseMail(raw);
  if (mail) return { kind: "mail", mail };
  const n = norm(raw);
  const tokens = n.split(" ").filter(Boolean);
  const base = (extraDrop: (t: string) => boolean = () => false) =>
    tokens.filter((t) => !FILLER.has(t) && !HINT_WORDS[t] && !TITLES.has(t) && !PERIOD_STOP.has(t) && !QUESTION_START.has(t) && !NOISE.has(t) && t.length > 1 && !extraDrop(t)).join(" ");

  const file = fileAsk(tokens, base);
  if (file) return file;
  if (ABOUT_WORLD.test(n) && tokens.length >= 3 && !has(tokens, "clienti", "cliente", "fornitori", "fornitore", "viaggi", "viaggio", "pratica", "pratiche", "preventivi", "preventivo", "clients", "suppliers", "trips", "trip", "quotes", "quote")) return { kind: "web", question: raw.slice(0, 300), sure: false };

  // — Azioni che scrivono (chiedono sempre conferma) —
  const NEW = has(tokens, "nuovo", "nuova", "crea", "aggiungi", "aggiungere", "inserisci", "registra", "new", "add", "create");
  if (NEW && has(tokens, "cliente", "client", "customer")) {
    const lower = raw.toLowerCase();
    const email = raw.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? null;
    const phone = raw.replace(email ?? "", " ").match(/\+?\d[\d\s().-]{6,}\d/)?.[0]?.replace(/\s+/g, " ").trim() ?? null;
    const afterWord = lower.split(/\b(?:cliente|client|customer)\b/)[1] ?? "";
    let name = raw.slice(raw.length - afterWord.length);
    name = name
      .replace(email ?? "\u0000", " ")
      .replace(phone ?? "\u0000", " ")
      .replace(/\b(?:telefono|tel|cellulare|cell|numero|phone|mobile|number|email|e-mail|mail|chiamato|chiamata|di nome|named|called|con|with)\b/gi, " ")
      .replace(/[,:;]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (name.length >= 2 && /[a-zà-ÿ]/i.test(name)) return { kind: "newClient", name: name.slice(0, 120), phone, email };
  }
  if (has(tokens, "duplica", "duplicare", "clona", "duplicate", "clone") || (has(tokens, "copia", "copy") && has(tokens, "viaggio", "trip", "itinerario", "itinerary") && !has(tokens, "link"))) {
    const q = base((t) => has([t], "duplica", "duplicare", "clona", "duplicate", "clone", "copia", "copy"));
    return { kind: "duplicate", tripQuery: q };
  }
  if (has(tokens, "link", "collegamento", "url") && !has(tokens, "invito", "inviti", "invite", "invites", "referral")) {
    return { kind: "tripLink", tripQuery: base((t) => has([t], "link", "collegamento", "url", "copia", "copy", "pubblico", "public", "mandami", "manda", "dammi", "send", "share", "condividi", "mostrami", "show")) };
  }
  if (has(tokens, "segna", "segnare", "imposta", "metti", "set", "mark") && has(tokens, "servizio", "servizi", "service", "services") && has(tokens, "confermato", "confermati", "confirmed")) {
    return { kind: "confirmService", query: base((t) => has([t], "segna", "segnare", "imposta", "metti", "set", "mark", "servizio", "servizi", "service", "services", "confermato", "confermati", "confirmed", "come", "as", "to")) };
  }
  for (const rule of TOOL_RULES) {
    if (rule.test(n, tokens)) {
      return { kind: "tripTool", tool: rule.tool, tripQuery: base((t) => has([t], "traduci", "tradurre", "traduzione", "translate", "translation", "controlla", "verifica", "revisiona", "controllare", "check", "review", "suggerisci", "suggerimenti", "suggest", "suggestions", "attivita", "idee", "activities", "ideas", "checklist", "modifica", "edit", "zefiro", "completa", "descrizioni", "descriptions", "inglese", "english")) };
    }
  }
  // «Crea un viaggio di 7 giorni in Sicilia per due persone»: troppo ricco per una pagina → Zefiro con AI
  if (has(tokens, "crea", "creami", "genera", "generami", "organizza", "organizzami", "pianifica", "progetta", "create", "generate", "plan", "make", "build") && has(tokens, "viaggio", "itinerario", "trip", "itinerary") && tokens.length >= 6) {
    return { kind: "newTripAi", brief: raw.slice(0, 600) };
  }

  // — Elenchi e ricerche sui dati (senza AI) —
  const quotes = quotesAsk(n, tokens);
  if (quotes) return { kind: "query", q: "quotes", period: null, tripQuery: "", quotes };
  const period = detectPeriod(n, tokens);
  const departWords = has(tokens, "parte", "partono", "partenza", "partenze", "partiranno", "parto", "depart", "departs", "departing", "departure", "departures", "leaving", "leave", "leaves");
  const core = base();
  if (departWords) {
    if (has(tokens, "quando", "when") && core) return { kind: "query", q: "tripFact", field: "start", period: null, tripQuery: core };
    return { kind: "query", q: "departures", period: period ?? "upcoming", tripQuery: "" };
  }
  if (has(tokens, "quando", "when") && has(tokens, "torna", "ritorna", "rientra", "rientro", "finisce", "termina", "returns", "return", "ends", "end", "back") && core) return { kind: "query", q: "tripFact", field: "end", period: null, tripQuery: core };
  if (hasPhrase(n, "quanti giorni", "quanto dura", "durata", "how long", "how many days", "duration") && !has(tokens, "clienti")) return { kind: "query", q: "tripFact", field: "duration", period: null, tripQuery: core };
  if (hasPhrase(n, "chi segue", "chi si occupa", "chi gestisce", "responsabile", "who follows", "who is handling", "assigned to", "who handles")) return { kind: "query", q: "tripFact", field: "assigned", period: null, tripQuery: core };
  if (hasPhrase(n, "senza prezzo", "without price", "no price", "prezzo mancante", "senza tariffa")) return { kind: "query", q: "tripsNoPrice", period: null, tripQuery: "" };
  if (has(tokens, "budget") && !has(tokens, "zefiro", "ai")) {
    const tripQuery = base((t) => t === "budget");
    if (tripQuery) return { kind: "query", q: "tripFact", field: "budget", period: null, tripQuery };
  }
  if (hasPhrase(n, "quanto costa", "qual e il prezzo", "prezzo del", "prezzo di", "how much", "price of", "cost of") && core) return { kind: "query", q: "tripFact", field: "price", period: null, tripQuery: core };
  if (has(tokens, "bozza", "bozze", "draft", "drafts", "unpublished") || hasPhrase(n, "non pubblicati", "non pubblicato", "not published")) return { kind: "query", q: "tripsDraft", period: null, tripQuery: "" };
  if (hasPhrase(n, "in attesa", "da approvare", "waiting for approval", "awaiting approval", "pending approval", "da far approvare")) return { kind: "query", q: "tripsPending", period: null, tripQuery: "" };
  if (hasPhrase(n, "richieste di modifica", "modifiche richieste", "change requests", "changes requested", "chiesto modifiche")) return { kind: "query", q: "tripsChanges", period: null, tripQuery: "" };

  // compleanni (senza un nome: con un nome è «compleanno di Mario»)
  if (
    has(tokens, "compleanni", "birthdays") ||
    hasPhrase(n, "compie gli anni", "compiono gli anni", "compie anni", "compiono anni", "fa gli anni", "fanno gli anni", "turns", "have a birthday", "has a birthday") ||
    (has(tokens, "compleanno", "birthday") && (!core.replace(/compleanno|birthday/g, "").trim() || (period && hasPhrase(n, "chi ", "who ", "quali", "which")))) 
  ) {
    return { kind: "query", q: "birthdays", period: period ?? "month", tripQuery: "" };
  }
  // scadenze dei documenti
  if (has(tokens, "scadenza", "scadenze", "scade", "scadono", "scadenti", "scaduti", "scaduto", "scaduta", "scadute", "expire", "expires", "expiring", "expiry", "expired") && has(tokens, "passaporto", "passaporti", "passport", "passports", "documento", "documenti", "documents", "identita", "carta", "id")) {
    const m = n.match(MONTHS_RE);
    return {
      kind: "query", q: "docExpiry", period: period === "overdue" ? "overdue" : null, tripQuery: "", months: m ? Math.min(60, Number(m[1])) : 6,
      docs: has(tokens, "passaporto", "passaporti", "passport", "passports") ? "passport" : has(tokens, "identita", "carta", "id") && !has(tokens, "documenti", "documents") ? "idcard" : "all",
    };
  }
  // messaggi non letti
  if (has(tokens, "messaggi", "messaggio", "messages", "message", "chat") && has(tokens, "letti", "leggere", "nuovi", "unread", "new", "risposto", "pending")) return { kind: "query", q: "unreadMessages", period: null, tripQuery: "" };
  // pagamenti
  const payWords = has(tokens, "pagamenti", "pagamento", "incassi", "incasso", "incassare", "pagare", "payments", "payment", "collect", "receivable", "payable", "dovuti", "saldo", "saldi", "acconti", "acconto");
  if (payWords) {
    const direction = has(tokens, "incassare", "incassi", "incasso", "collect", "receivable", "clienti") ? "incasso" : has(tokens, "pagare", "payable", "fornitori") ? "pagamento" : null;
    return { kind: "query", q: "payments", period: period ?? "overdue", tripQuery: "", direction };
  }
  // servizi dell'operativo
  const serviceWords = has(tokens, "servizi", "servizio", "services", "service", "operativo");
  if (serviceWords && hasPhrase(n, "da prenotare", "to book", "da richiedere", "non prenotati")) return { kind: "query", q: "servicesToBook", period: null, tripQuery: "" };
  if (serviceWords && hasPhrase(n, "da confermare", "non confermati", "non confermato", "unconfirmed", "to confirm", "not confirmed")) return { kind: "query", q: "opsToConfirm", period: null, tripQuery: "" };
  if (serviceWords && period && period !== "overdue") return { kind: "query", q: "ops", period, tripQuery: "" };
  if (has(tokens, "cosa", "what", "agenda") && has(tokens, "oggi", "today", "domani", "tomorrow") && has(tokens, "fare", "do", "devo", "have", "programma", "schedule", "c", "ho")) return { kind: "query", q: "ops", period: period ?? "today", tripQuery: "" };
  // attività di un certo tipo dentro un viaggio (volo, hotel, treno…)
  const actFromWord = tokens.map((t) => ACT_WORDS[t]).find(Boolean);
  const stay = has(tokens, ...STAY_WORDS) && has(tokens, "dove", "quale", "quali", "where", "which", "elenca", "lista", "list", "nome", "name");
  if ((actFromWord || stay) && !has(tokens, "fornitore", "fornitori", "supplier", "suppliers", "cliente", "clienti")) {
    const act: ActKind = (stay ? "alloggio" : actFromWord) as ActKind;
    const withoutDay = takeDay(tokens);
    const dropDay = new Set(tokens.filter((t) => !withoutDay.rest.includes(t)));
    const q = base((t) => !!ACT_WORDS[t] || STAY_WORDS.includes(t) || dropDay.has(t) || has([t], "dove", "quale", "quali", "where", "which", "ora", "orario", "dormono", "nome", "name", "elenca", "lista", "list", "che", "a"));
    return { kind: "query", q: "tripActs", act, period: null, tripQuery: q, day: withoutDay.day };
  }

  // — Il riconoscimento di base —
  const basic = parseBasic(raw);
  if (basic.kind === "page" || basic.kind === "trip" || basic.kind === "contact") return basic;

  // «come si fa a…»: domande sul funzionamento del sito
  const HOW_TO_SECOND = new Set(["si", "faccio", "posso", "devo", "fare", "funziona", "do", "can", "to", "does", "should"]);
  if (((tokens[0] === "come" || tokens[0] === "how") && HOW_TO_SECOND.has(tokens[1] ?? "") || hasPhrase(n, "dove si", "dove posso", "where do i", "where can i", "come si", "how do i", "how can i", "how to")) && tokens.length >= 3) {
    return { kind: "help", question: raw.slice(0, 400) };
  }
  // domande e frasi lunghe: niente nome da cercare → Zefiro con AI (dopo aver provato senza)
  const sentence = tokens.length >= 4 || raw.includes("?") || QUESTION_START.has(tokens[0] ?? "");
  if (basic.kind === "search" && !sentence) return basic;
  if (sentence && tokens.length >= 2) return { kind: "ai", question: raw.slice(0, 500), ...(basic.kind === "search" ? { search: basic } : {}) };
  return basic;
}

// ——— Le parole che Zefiro conosce già: servono per imparare senza salvare nomi (src/lib/zefiroLearn.ts) ———
const COMMAND_WORDS =
  "bozza bozze pubblicati pubblicato prezzo prezzi budget attesa approvare approvazione richieste richiesta modifica modifiche compleanno compleanni anni compie compiono scadenza scadenze scade scadono " +
  "passaporto passaporti documento documenti identita carta letti leggere nuovi nuovo nuova pagamenti pagamento incassi incasso incassare pagare saldo saldi acconti acconto servizi servizio prenotare prenotati " +
  "confermare confermati confermato non inviare inviati mandare richiamare ricontattare sollecitare fermi trattativa accettati aperti attivi corso risposta senza preventivo preventivi excel xlsx link collegamento " +
  "duplica clona copia crea aggiungi inserisci segna traduci controlla suggerisci checklist foto hotel albergo alberghi alloggio alloggi volo voli treno treni transfer traghetto ristorante cena pranzo dormono dorme responsabile chi " +
  "draft drafts published price approval requests birthday birthdays expiry expiring passport passports documents unread messages payments payment collect services service book confirm confirmed sent call back quote quotes copy duplicate link";

const KNOWN = new Set(
  norm([
    ...FILLER, ...Object.keys(HINT_WORDS), ...CARD_WORDS, ...LIST_WORDS, ...Object.keys(SUPPLIER_CATEGORY), ...DAY_WORDS, ...LAST_WORDS, ...Object.keys(FIELD_WORDS), ...PAGE_FILLER,
    ...PAGES.flatMap((p) => p.aliases), ...PERIOD_STOP, ...QUESTION_START, ...NOISE, ...Object.keys(ACT_WORDS), ...FILE_WORDS, COMMAND_WORDS,
  ].join(" ")).split(" "),
);
export const isKnownWord = (word: string) => KNOWN.has(word);
export const isFiller = (word: string) => FILLER.has(word);
