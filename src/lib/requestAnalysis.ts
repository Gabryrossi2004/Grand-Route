// Lettura delle richieste dei clienti (o di altre agenzie) SENZA AI.
// Dal testo incollato ricava date, tappe con le notti, persone, budget, interessi, esperienze,
// hotel desiderati e domande, poi controlla la coerenza e segnala punti critici e miglioramenti.
// Funziona su testi in italiano e in inglese. È prudente: segnala e fa domande, non inventa.
// Il risultato si rivede sempre: l'agente può anche farla rileggere all'AI.

import { GAZETTEER, SITE_CITY, type GazetteerPlace } from "@/data/placesGazetteer";
import { SITE_CLOSURES, SITE_WORKS } from "@/data/siteClosures";
import { siteClosedOn, siteMatches, siteText } from "@/lib/siteClosed";
import { holidaysOn, ramadanDuring } from "@/lib/holidays";
import { countryBestPeriod } from "@/lib/tripSeason";
import { defineTexts, makeT } from "@/lib/i18n/texts";
import holidaysData from "@/data/holidays.json";

type Lang = "it" | "en";
export type CheckLevel = "attenzione" | "suggerimento" | "nota";
export type RequestCheck = { level: CheckLevel; text: string };

export type RequestStop = {
  place: string;
  key: string | null;
  country: string | null;
  from: string | null; // AAAA-MM-GG
  to: string | null;
  nights: number | null; // dalle date
  statedNights: number | null; // scritte nel testo
};

export type RequestAnalysis = {
  requestLang: Lang;
  title: string;
  destination: string | null;
  countries: string[];
  startDate: string | null;
  endDate: string | null;
  clientName: string | null;
  fromAgency: boolean;
  travellers: { adults: number | null; children: number | null; total: number | null; text: string | null };
  budget: { amount: number; currency: string; per: "total" | "person" | null; includes: string | null } | null;
  period: string | null; // periodo indicato senza date precise («April 2027», «in estate»)
  occasion: string | null;
  interests: string[];
  stops: RequestStop[];
  experiences: { text: string; stop: string | null }[];
  hotels: { name: string; place: string | null }[];
  questions: string[];
  checks: RequestCheck[];
  toAsk: string[];
  summary: string[];
};

// ── Testi ────────────────────────────────────────────────────────────────────
const TEXTS = defineTexts({
  titleWith: { it: "{occasion} in {dest}", en: "{occasion} in {dest}" },
  titleTrip: { it: "Viaggio in {dest}", en: "Trip to {dest}" },
  titlePeople: { it: " per {n} persone", en: " for {n} people" },
  titleNone: { it: "Nuovo viaggio", en: "New trip" },
  honeymoon: { it: "Viaggio di nozze", en: "Honeymoon" },
  anniversary: { it: "Anniversario", en: "Anniversary" },
  birthday: { it: "Compleanno", en: "Birthday" },
  graduation: { it: "Viaggio di laurea", en: "Graduation trip" },
  // riepilogo
  sumAgency: { it: "Richiesta di un'agenzia per i suoi clienti{names}.", en: "Request from an agency for its clients{names}." },
  sumClient: { it: "Cliente: {name}.", en: "Client: {name}." },
  sumDates: { it: "Date: dal {from} al {to} ({nights} notti).", en: "Dates: {from} to {to} ({nights} nights)." },
  sumStart: { it: "Partenza: {from}.", en: "Start: {from}." },
  sumPeriod: { it: "Periodo indicato: {period}.", en: "Period given: {period}." },
  sumPeople: { it: "Viaggiatori: {text}.", en: "Travellers: {text}." },
  sumBudget: { it: "Budget: {amount}{per}{includes}.", en: "Budget: {amount}{per}{includes}." },
  perPerson: { it: " a persona", en: " per person" },
  perTotal: { it: " in totale", en: " in total" },
  includes: { it: " (comprende: {what})", en: " (includes: {what})" },
  sumStops: { it: "Tappe: {list}.", en: "Stops: {list}." },
  stopItem: { it: "{place} {nights}", en: "{place} {nights}" },
  nightsN: { it: "{n} notti", en: "{n} nights" },
  nightsOne: { it: "1 notte", en: "1 night" },
  sumInterests: { it: "Interessi: {list}.", en: "Interests: {list}." },
  sumExperiences: { it: "Esperienze richieste: {list}.", en: "Requested experiences: {list}." },
  sumHotels: { it: "Strutture indicate: {list}.", en: "Properties mentioned: {list}." },
  sumOpenAlt: { it: " (aperti ad alternative)", en: " (open to alternatives)" },
  sumQuestions: { it: "Domande nella richiesta: {list}", en: "Questions in the request: {list}" },
  // controlli
  gap: { it: "Tra {a} (fino al {to}) e {b} (dal {from}) mancano {n} notti senza alloggio.", en: "Between {a} (until {to}) and {b} (from {from}) {n} nights have no accommodation." },
  overlap: { it: "{a} (fino al {to}) e {b} (dal {from}) si sovrappongono di {n} notti.", en: "{a} (until {to}) and {b} (from {from}) overlap by {n} nights." },
  nightsMismatch: { it: "{place}: nel testo ci sono {stated} notti, ma dalle date ne risultano {real}.", en: "{place}: the text says {stated} nights, but the dates give {real}." },
  totalMismatch: { it: "Nel testo ci sono {stated} notti in tutto, ma le tappe ne sommano {real}.", en: "The text says {stated} nights in total, but the stops add up to {real}." },
  totalOk: { it: "Le notti tornano: {n} in tutto, tappe senza buchi né sovrapposizioni.", en: "The nights add up: {n} in total, no gaps or overlaps between stops." },
  arrivalMismatch: { it: "L'arrivo è indicato il {arrival}, ma la prima tappa ({place}) inizia il {from}.", en: "Arrival is on {arrival}, but the first stop ({place}) starts on {from}." },
  departureMismatch: { it: "Il rientro è indicato il {dep}, ma l'ultima tappa ({place}) finisce il {to}.", en: "Departure is on {dep}, but the last stop ({place}) ends on {to}." },
  departurePlace: { it: "Il rientro è da {dep}, ma l'ultima tappa è {place}: serve un trasferimento l'ultimo giorno.", en: "They fly home from {dep}, but the last stop is {place}: a transfer is needed on the last day." },
  pace: { it: "Ritmo intenso: {n} cambi di struttura in {nights} notti. Ogni tappa da 2 notti ha un solo giorno pieno: valuta di togliere una tappa o allungarne una.", en: "Busy pace: {n} hotel changes in {nights} nights. Each 2-night stop has only one full day: consider dropping a stop or extending one." },
  oneNight: { it: "{place}: una sola notte, quasi tutta occupata da arrivo e ripartenza.", en: "{place}: just one night, mostly taken up by arrival and departure." },
  nearStops: { it: "{a} e {b} sono vicine (circa {km} km in linea d'aria): si può usare una sola base per {nights} notti e risparmiare un cambio di hotel.", en: "{a} and {b} are close (about {km} km as the crow flies): one base for {nights} nights would save a hotel change." },
  longTransfer: { it: "{a} → {b}: circa {km} km in linea d'aria, il giorno del cambio se ne va mezza giornata. Valuta treno o transfer privato e l'orario.", en: "{a} → {b}: about {km} km as the crow flies, so half of the transfer day is lost. Consider train or private transfer and timing." },
  arrivalAsk: { it: "Arrivo da {from} il {date}: chiedi con che mezzo e a che ora (volo o treno, aeroporto o stazione) per organizzare il trasferimento a {place}.", en: "Arrival from {from} on {date}: ask how and when (flight or train, which airport or station) to arrange the transfer to {place}." },
  closures: { it: "{city}, {weekday} {date}: {sites} chiusi il {weekdayShort}. Se sono in programma, spostali su un altro giorno.", en: "{city}, {weekday} {date}: {sites} closed on {weekdayShort}s. If planned, move them to another day." },
  holidays: { it: "Festività in {country} durante il viaggio: {list}. Orari ridotti o chiusure possibili e domanda alta: blocca presto hotel ed esperienze.", en: "Public holidays in {country} during the trip: {list}. Reduced hours or closures are possible and demand is high: book hotels and experiences early." },
  ramadan: { it: "{country}: il viaggio cade durante il Ramadan (circa dal {start} al {end}): di giorno alcuni ristoranti e servizi hanno orari diversi.", en: "{country}: the trip falls during Ramadan (about {start} to {end}): some restaurants and services keep different hours during the day." },
  offSeason: { it: "{country}: il periodo non è tra quelli consigliati dalla Libreria ({best}). Parlane con il cliente.", en: "{country}: the dates are outside the period recommended in the Library ({best}). Discuss it with the client." },
  carZtl: { it: "Auto a noleggio: {cities} {verb} il centro a traffico limitato (ZTL). Non si entra in auto senza permesso (multe anche mesi dopo): l'auto va lasciata fuori o all'hotel solo se l'hotel la registra.", en: "Car hire: {cities} {verb} limited-traffic centres (ZTL). Driving in without a permit means fines (even months later): park outside, or at the hotel only if it registers the car." },
  carNoCars: { it: "Auto a noleggio: a {cities} non si circola in auto. Va riconsegnata prima (per Venezia: Piazzale Roma, Tronchetto o Mestre).", en: "Car hire: {cities} cannot be driven around. Return the car beforehand (for Venice: Piazzale Roma, Tronchetto or Mestre)." },
  carSuggest: { it: "Proposta: treno tra le città ({cities}) e auto solo per la campagna, ritirata e riconsegnata fuori dai centri storici.", en: "Suggestion: train between the cities ({cities}) and a car only for the countryside, collected and returned outside the historic centres." },
  carOneWay: { it: "Se l'auto si ritira in una città e si riconsegna in un'altra, chiedi al noleggio il costo di riconsegna (sola andata).", en: "If the car is collected in one city and returned in another, ask the rental company about one-way fees." },
  carLicence: { it: "Patente: per chi ha una patente non UE verificare se serve il permesso internazionale di guida.", en: "Licence: for non-EU licence holders, check whether an International Driving Permit is required." },
  expFar: { it: "{exp}: {place} è a circa {km} km in linea d'aria da {stop}, la tappa più vicina. Prevedi mezza giornata con il trasferimento.", en: "{exp}: {place} is about {km} km as the crow flies from {stop}, the nearest stop. Allow half a day with the transfer." },
  expBusy: { it: "{stop}: {n} esperienze richieste per {days} {daysWord}. Valuta di unirle (es. degustazione insieme al tour) o di allungare la tappa.", en: "{stop}: {n} experiences requested for {days} {daysWord}. Consider combining them (e.g. tasting with the tour) or extending the stop." },
  dayWord: { it: "giorno pieno", en: "full day" },
  daysWord: { it: "giorni pieni", en: "full days" },
  siteWorks: { it: "{site} è chiuso per lavori: {text}. Proponi un'alternativa.", en: "{site} is closed for renovation: {text}. Suggest an alternative." },
  siteMentioned: { it: "{site}: chiusura il {days}, da non mettere in programma quel giorno.{note}", en: "{site}: closed on {days}, don't schedule it on that day.{note}" },
  honeymoonTip: { it: "Viaggio di nozze: segnalalo a hotel e fornitori quando prenoti e chiedi se prevedono attenzioni per gli sposi.", en: "Honeymoon: tell hotels and suppliers when booking and ask whether they offer anything for newlyweds." },
  hotelsCheck: { it: "Strutture richieste: {list}. Verifica disponibilità e prezzo per quelle date prima di proporre alternative.", en: "Requested properties: {list}. Check availability and price for those dates before offering alternatives." },
  budgetNight: { it: "Budget: circa {perNight} {cur} a notte per {who}, tutto compreso ({total} {cur} per {nights} notti). Confrontalo con il costo delle strutture richieste e delle esperienze.", en: "Budget: about {perNight} {cur} per night for {who}, all included ({total} {cur} for {nights} nights). Compare it with the requested properties and experiences." },
  whoCouple: { it: "la coppia", en: "the couple" },
  whoN: { it: "{n} persone", en: "{n} people" },
  currencyNote: { it: "Il budget è in {cur}: concorda il cambio o prepara il preventivo nella stessa valuta.", en: "The budget is in {cur}: agree the exchange rate or quote in the same currency." },
  noDates: { it: "Non ci sono date precise: chiedile prima di prenotare.", en: "There are no exact dates: ask for them before booking." },
  // da chiedere
  askArrival: { it: "Orario e mezzo di arrivo (volo o treno, da dove).", en: "Arrival time and how they arrive (flight or train, from where)." },
  askDeparture: { it: "Orario del volo o treno di rientro.", en: "Time of the flight or train home." },
  askPeople: { it: "Quante persone viaggiano (adulti ed eventuali bambini con età).", en: "How many people are travelling (adults and any children with ages)." },
  askBudget: { it: "Budget indicativo e cosa deve comprendere.", en: "Approximate budget and what it should include." },
  askHotelLevel: { it: "Categoria e stile delle strutture (stelle, boutique, agriturismo…).", en: "Category and style of accommodation (stars, boutique, farm stay…)." },
  askFood: { it: "Allergie, intolleranze o diete particolari (ci sono esperienze gastronomiche).", en: "Allergies, intolerances or special diets (there are food experiences)." },
  askNames: { it: "Nomi completi dei viaggiatori come sui documenti.", en: "Full names of the travellers as on their documents." },
  askDates: { it: "Date esatte di arrivo e partenza.", en: "Exact arrival and departure dates." },
  askBudgetIncludes: { it: "Se il budget comprende anche voli e trasferimenti.", en: "Whether the budget also covers flights and transfers." },
  askMobility: { it: "Esigenze di mobilità o ritmo preferito (giornate piene o tempo libero).", en: "Mobility needs or preferred pace (full days or free time)." },
});

const INTERESTS: [RegExp, { it: string; en: string }][] = [
  [/\b(beach|sea|mare|spiaggi)/i, { it: "mare", en: "beach" }],
  [/\b(cultur|museum|museo|musei|history|storia|art\b|arte\b)/i, { it: "cultura e arte", en: "culture and art" }],
  [/\b(food|cibo|cucina|culinary|gastronom|dining|restaurant|ristorant|cooking|mangiare)/i, { it: "cucina e ristoranti", en: "food and dining" }],
  [/\b(wine|vino|vini|winery|cantin|tasting|degustazion)/i, { it: "vino", en: "wine" }],
  [/\b(nature|natura|parks?|parchi|outdoor|hiking|trekking|escursion)/i, { it: "natura ed escursioni", en: "nature and hiking" }],
  [/\b(adventur|avventur|active|attiv[io]|explor|esplor)/i, { it: "avventura ed esplorazione", en: "adventure and exploring" }],
  [/\b(relax|spa\b|thermal|terme|wellness|benessere)/i, { it: "relax e terme", en: "relaxation and spa" }],
  [/\b(shopping)/i, { it: "shopping", en: "shopping" }],
  [/\b(romantic|romantic[oa])/i, { it: "esperienze romantiche", en: "romantic experiences" }],
  [/\b(authentic|autentic|local life|vita locale)/i, { it: "esperienze autentiche", en: "authentic experiences" }],
  [/\b(boutique|charming|character|caratteristic)/i, { it: "strutture di carattere", en: "character properties" }],
];

// ── Strumenti di testo ──────────────────────────────────────────────────────
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’`]/g, "'");

const NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12, tredici: 13, quattordici: 14, quindici: 15,
};
const NUM_RE = `(\\d{1,2}|${Object.keys(NUM).join("|")})`;
const toNum = (s: string) => (/^\d+$/.test(s) ? Number(s) : (NUM[s.toLowerCase()] ?? NaN));

const MONTHS: Record<string, number> = {
  gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  gen: 1, feb: 2, apr: 4, mag: 5, giu: 6, lug: 7, ago: 8, sett: 9, set: 9, ott: 10, nov: 11, dic: 12,
  jan: 1, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, dec: 12,
};
const MONTH_RE = `(${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|")})`;

const COUNTRYSIDE = new Set(["toscana", "chianti", "langhe", "montepulciano", "umbria", "puglia", "sicilia", "sardegna"]);

const pad = (n: number) => String(n).padStart(2, "0");
const DAY_MS = 86_400_000;
const isoAdd = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY_MS);

function km(a: GazetteerPlace, b: GazetteerPlace): number | null {
  if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) return null;
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lon - a.lon) * r) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}

type DateTok = { day: number; month: number; year: number | null; index: number };

// «April 24–26» → «April 24 - April 26», «24-26 aprile» → «24 aprile - 26 aprile», «dal 10 al 17 marzo» → «dal 10 marzo al 17 marzo»
function expandRanges(line: string): string {
  return line
    .replace(/[–—]/g, "-")
    .replace(new RegExp(`\\b${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*-\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*[/.]\\d|\\s*${MONTH_RE})`, "gi"), "$1 $2 - $1 $3")
    .replace(new RegExp(`\\b(\\d{1,2})\\s*-\\s*(\\d{1,2})\\s+${MONTH_RE}\\b`, "gi"), "$1 $3 - $2 $3")
    .replace(new RegExp(`\\b(dal|from|between|tra)\\s+(\\d{1,2})\\s+(al|to|and|e)\\s+(\\d{1,2})\\s+${MONTH_RE}\\b`, "gi"), "$1 $2 $5 $3 $4 $5");
}

function dateTokens(line: string): DateTok[] {
  const text = expandRanges(line);
  const out: DateTok[] = [];
  const taken: [number, number][] = [];
  const free = (a: number, b: number) => !taken.some(([x, y]) => a < y && b > x);
  const push = (m: RegExpExecArray, day: number, month: number, year: string | undefined) => {
    if (!free(m.index, m.index + m[0].length) || day < 1 || day > 31) return;
    taken.push([m.index, m.index + m[0].length]);
    out.push({ day, month, year: year ? Number(year.length === 2 ? `20${year}` : year) : null, index: m.index });
  };
  let m: RegExpExecArray | null;
  const r1 = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|°|º)?\\s+(?:of\\s+)?${MONTH_RE}\\b\\.?(?:,?\\s+(\\d{4}))?`, "gi");
  while ((m = r1.exec(text))) push(m, Number(m[1]), MONTHS[m[2].toLowerCase()], m[3]);
  const r2 = new RegExp(`\\b${MONTH_RE}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*\\d{2})(?:,?\\s+(\\d{4}))?`, "gi");
  while ((m = r2.exec(text))) {
    // «may» in inglese è anche un verbo: vale solo se seguito da un numero di giorno (già garantito) e non da «be»
    push(m, Number(m[2]), MONTHS[m[1].toLowerCase()], m[3]);
  }
  const r3 = /\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/g;
  while ((m = r3.exec(text))) {
    let d = Number(m[1]);
    let mo = Number(m[2]);
    if (mo > 12 && d <= 12) [d, mo] = [mo, d]; // formato americano evidente
    if (mo >= 1 && mo <= 12) push(m, d, mo, m[3]);
  }
  return out.sort((a, b) => a.index - b.index);
}

function resolve(tok: DateTok, defaultYear: number | null, today: string): string {
  let y = tok.year ?? defaultYear;
  if (!y) {
    y = Number(today.slice(0, 4));
    if (`${y}-${pad(tok.month)}-${pad(tok.day)}` < isoAdd(today, -30)) y += 1;
  }
  return `${y}-${pad(tok.month)}-${pad(tok.day)}`;
}

function findPlace(text: string): GazetteerPlace | null {
  const t = ` ${norm(text).replace(/[^a-z0-9' ]+/g, " ")} `;
  let best: { p: GazetteerPlace; len: number; at: number } | null = null;
  for (const p of GAZETTEER)
    for (const a of p.aliases) {
      const at = t.indexOf(` ${a} `);
      if (at >= 0 && (!best || a.length > best.len)) best = { p, len: a.length, at };
    }
  return best?.p ?? null;
}

function placesIn(text: string): GazetteerPlace[] {
  const t = ` ${norm(text).replace(/[^a-z0-9' ]+/g, " ")} `;
  const hits: { p: GazetteerPlace; at: number }[] = [];
  for (const p of GAZETTEER) {
    let at = -1;
    for (const a of p.aliases) {
      const i = t.indexOf(` ${a} `);
      if (i >= 0 && (at < 0 || i < at)) at = i;
    }
    if (at >= 0) hits.push({ p, at });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.p);
}

const sentences = (text: string) =>
  text
    .replace(/\s*\n\s*/g, "\n")
    .split(/(?<=[.!?])\s+|\n/)
    .map((s) => s.trim())
    .filter(Boolean);

function parseAmount(raw: string, k: string | undefined): number {
  let s = raw.replace(/\s/g, "");
  // 7,000 / 7.000 / 7.000,50 / 7,000.50
  if (/^\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(s)) {
    const dec = s.match(/[.,](\d{1,2})$/);
    s = (dec ? s.slice(0, -dec[0].length) : s).replace(/[.,]/g, "") + (dec ? `.${dec[1]}` : "");
  } else s = s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? n * (k ? 1000 : 1) : NaN;
}

// ── Analisi ──────────────────────────────────────────────────────────────────
export function analyzeRequest(input: string, opts: { today: string; lang: Lang }): RequestAnalysis {
  const { lang, today } = opts;
  const t = makeT(TEXTS, lang);
  const locale = lang === "en" ? "en-GB" : "it-IT";
  const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  const fmtShort = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const weekdayLong = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" });
  const regionName = new Intl.DisplayNames([lang], { type: "region" });
  const placeName = (p: GazetteerPlace | null, raw: string) => (p ? p[lang] : raw);
  const nightsText = (n: number) => (n === 1 ? t("nightsOne") : t("nightsN", { n }));

  const text = input.replace(/\r/g, "").replace(/[–—]/g, "-").replace(/\u00a0/g, " ");
  const low = norm(text);
  const requestLang: Lang = (low.match(/\b(the|and|they|would|with|their|nights?)\b/g)?.length ?? 0) > (low.match(/\b(il|la|che|per|notti|vorre|sono|della)\b/g)?.length ?? 0) ? "en" : "it";
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);

  // anno di riferimento: «April 2027», «aprile 2027» o il primo anno citato
  const yearM = text.match(new RegExp(`${MONTH_RE}\\s+(20\\d{2})`, "i")) ?? text.match(/\b(20\d{2})\b/);
  const defaultYear = yearM ? Number(yearM[yearM.length - 1]) : null;

  // ── Tappe: righe con due date (o notti) e un luogo
  const stops: (RequestStop & { line: string; place_: GazetteerPlace | null })[] = [];
  const stopLines = new Set<number>();
  lines.forEach((line, i) => {
    const toks = dateTokens(line);
    const nightsM = line.match(new RegExp(`${NUM_RE}\\s*(?:nights?|notti|notte|nts)\\b`, "i"));
    const isBullet = /^([-•*·▪●◦]|\d+[.)]\s|day\s*\d|giorno\s*\d)/i.test(line);
    const startsWithDate = toks.length > 0 && toks[0].index <= 3 + (line.match(/^([-•*·▪●◦]|\d+[.)])\s*/)?.[0].length ?? 0);
    if (!isBullet && !startsWithDate && !nightsM) return;
    if (toks.length < 2 && !nightsM) return;
    // il luogo: il testo dopo l'ultima data (o la riga senza date e notti)
    let rest = expandRanges(line);
    rest = rest
      .replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th|°)?\\s+(?:of\\s+)?${MONTH_RE}\\b\\.?(?:,?\\s+\\d{4})?`, "gi"), " ")
      .replace(new RegExp(`\\b${MONTH_RE}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, "gi"), " ")
      .replace(/\b\d{1,2}[/.]\d{1,2}(?:[/.]\d{2,4})?\b/g, " ")
      .replace(new RegExp(`${NUM_RE}\\s*(?:nights?|notti|notte|nts)\\b`, "gi"), " ")
      .replace(/^([-•*·▪●◦]|\d+[.)])\s*/, "")
      .replace(/\b(dal|al|from|to|until|fino al|day|giorno|days|giorni)\b/gi, " ")
      .replace(/[():\-–,]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!rest || rest.length > 60 || sentences(line).length > 1) return;
    const p = findPlace(rest);
    const dates = toks.map((tk) => resolve(tk, defaultYear, today));
    const from = dates[0] ?? null;
    let to: string | null = dates[1] ?? null;
    if (from && to && to < from) to = null;
    const statedNights = nightsM ? toNum(nightsM[1]) : null;
    stopLines.add(i);
    stops.push({
      place: placeName(p, rest),
      key: p?.key ?? null,
      country: p?.country ?? null,
      from,
      to: to ?? (from && statedNights ? isoAdd(from, statedNights) : null),
      nights: from && to ? diffDays(from, to) : null,
      statedNights: Number.isFinite(statedNights) ? statedNights : null,
      line,
      place_: p,
    });
  });

  // ── Date generali (se non ci sono tappe con date)
  const allSentences = sentences(text);
  let startDate = stops.find((s) => s.from)?.from ?? null;
  let endDate = [...stops].reverse().find((s) => s.to)?.to ?? null;
  if (!startDate) {
    const toks = lines.filter((_, i) => !stopLines.has(i)).flatMap((l) => dateTokens(l).map((tk) => resolve(tk, defaultYear, today)));
    startDate = toks[0] ?? null;
    endDate = toks.find((d) => startDate && d > startDate && diffDays(startDate, d) <= 60) ?? null;
  }

  // arrivo e rientro
  let arrival: { date: string | null; from: GazetteerPlace | null; mode: boolean } | null = null;
  let departure: { date: string | null; place: GazetteerPlace | null; mode: boolean } | null = null;
  for (const s of allSentences) {
    const n = norm(s);
    const toks = dateTokens(s).map((tk) => resolve(tk, defaultYear, today));
    const after = (re: RegExp) => {
      const i = s.search(re);
      return i < 0 ? "" : s.slice(i);
    };
    const ARR = /\b(arriv|land|atterr)/i;
    const DEP = /\b(flying home|fly home|flight home|depart|leaving|head(ing)? home|return(ing)? home|rientro|ripart|partenza da|volo di ritorno)/i;
    if (ARR.test(n)) {
      const part = after(ARR);
      const cut = part.search(DEP);
      const arrPart = cut > 0 ? part.slice(0, cut) : part;
      const fromM = arrPart.match(/\b(?:from|da)\s+([A-Z][\w' ]{2,30})/);
      const arrToks = dateTokens(arrPart).map((tk) => resolve(tk, defaultYear, today));
      arrival = { date: arrToks[0] ?? toks[0] ?? null, from: fromM ? findPlace(fromM[1]) : null, mode: /\b(flight|fly|flying|plane|train|volo|aereo|treno)\b/.test(n) && /\b\d{1,2}[:.]\d{2}\b|\b\d{1,2}\s?(am|pm)\b/.test(n) };
    }
    if (DEP.test(n)) {
      const depPart = after(DEP);
      const fromM = depPart.match(/\b(?:from|da)\s+([A-Z][\w' ]{2,30})/);
      const depToks = dateTokens(depPart).map((tk) => resolve(tk, defaultYear, today));
      departure = { date: depToks[0] ?? toks[toks.length - 1] ?? null, place: fromM ? findPlace(fromM[1]) : null, mode: /\b\d{1,2}[:.]\d{2}\b|\b\d{1,2}\s?(am|pm)\b/.test(n) };
    }
  }
  if (!startDate && arrival?.date) startDate = arrival.date;
  if (!endDate && departure?.date) endDate = departure.date;

  // ── Persone
  let adults: number | null = null;
  let children: number | null = null;
  let total: number | null = null;
  let names: string[] = [];
  const a = low.match(new RegExp(`${NUM_RE}\\s+(?:adults?|adulti)`));
  if (a) adults = toNum(a[1]);
  const c = low.match(new RegExp(`${NUM_RE}\\s+(?:children|kids|child|bambin[io]|ragazz[io]|figli)`));
  if (c) children = toNum(c[1]);
  const p = low.match(new RegExp(`(?:${NUM_RE}\\s+(?:people|persons|persone|pax|travell?ers|viaggiatori|guests|ospiti))|(?:(?:siamo in|we are|party of|family of|group of|famiglia di|gruppo di)\\s+${NUM_RE})`));
  if (p) total = toNum(p[1] ?? p[2]);
  const namesM = text.match(/\b(?:clients?|clienti|couple|coppia|guests|ospiti)[,:]?\s+([A-Z][a-zà-ÿ]+)\s+(?:and|e|&)\s+([A-Z][a-zà-ÿ]+)/);
  if (namesM) names = [namesM[1], namesM[2]];
  const couple = /\b(couple|coppia|honeymoon|luna di miele|viaggio di nozze|newlywed|sposi|io e mi[ao] (moglie|marito|compagn|fidanzat|ragazz))/.test(low);
  if (total == null) total = adults != null ? adults + (children ?? 0) : couple || names.length === 2 ? 2 : null;
  const travellersText =
    adults != null
      ? `${adults} ${lang === "en" ? "adults" : "adulti"}${children ? ` + ${children} ${lang === "en" ? "children" : "bambini"}` : ""}`
      : total != null
        ? `${total}${couple ? (lang === "en" ? " (couple)" : " (coppia)") : ""}${names.length ? ` – ${names.join(lang === "en" ? " and " : " e ")}` : ""}`
        : null;
  const fromAgency = /\b(my clients?|our clients?|i miei clienti|nostri clienti|for my client|per un mio cliente|per dei miei clienti)\b/.test(low);
  const signName = (() => {
    const tail = lines.slice(-6);
    const closeAt = tail.findIndex((l) => /^(best|kind|warm)?\s*(regards|wishes|grazie|cordiali saluti|saluti|un saluto|a presto|thanks|thank you|cheers|cordialmente|distinti saluti)/i.test(l));
    if (closeAt < 0) return null;
    const cand = tail.slice(closeAt + 1).find((l) => /^[A-ZÀ-Ý][a-zà-ÿ']+(\s+[A-ZÀ-Ý][a-zà-ÿ']+){1,2}$/.test(l));
    return cand ?? null;
  })();
  const clientName = names.length ? names.join(lang === "en" ? " and " : " e ") : fromAgency ? null : signName;

  // ── Budget
  let budget: RequestAnalysis["budget"] = null;
  for (const s of allSentences) {
    if (!/\b(budget|spend|spendere|spesa|max|massimo|up to|fino a|around|circa|approximately|price range)\b/i.test(s)) continue;
    const m = s.match(/(\$|€|£)\s?(\d[\d.,\s]*\d|\d)\s?(k)?\b(?:\s?(usd|eur|gbp|cad|aud))?|(\d[\d.,]*\d|\d)\s?(k)?\s?(€|\$|£|(?:euros?|eur|usd|dollars|dollari|gbp|pounds|sterline)\b)/i);
    if (!m) continue;
    const symbol = (m[1] ?? m[7] ?? "").toLowerCase();
    const code = (m[4] ?? "").toUpperCase();
    const amount = parseAmount(m[2] ?? m[5], m[3] ?? m[6]);
    if (!Number.isFinite(amount) || amount < 50) continue;
    const currency = code || (symbol === "$" || /usd|dollar/.test(symbol) ? "USD" : symbol === "£" || /gbp|pound|sterlin/.test(symbol) ? "GBP" : "EUR");
    const ns = norm(s);
    const per = /\b(per person|pp|each|a persona|a testa|per persona)\b/.test(ns) ? "person" : /\b(total|totale|in tutto|complessiv|overall)\b/.test(ns) ? "total" : null;
    const inc = s.match(/\b(?:including|includes|inclusi|incluso|including all|comprensivo di|comprende)\s+([^.;]+)/i);
    budget = { amount, currency, per, includes: inc ? inc[1].trim().replace(/\s+/g, " ") : null };
    break;
  }

  // ── Notti dichiarate in totale (fuori dalle righe delle tappe)
  let statedTotal: number | null = null;
  lines.forEach((l, i) => {
    if (stopLines.has(i) || statedTotal != null) return;
    const m = l.match(new RegExp(`${NUM_RE}\\s+(?:nights|notti)\\b`, "i"));
    if (m) statedTotal = toNum(m[1]);
  });

  // ── Paesi e destinazione
  const stopPlaces = stops.map((s) => s.place_).filter((x): x is GazetteerPlace => !!x);
  const textPlaces = placesIn(text);
  let countries = [...new Set(stopPlaces.map((x) => x.country))];
  if (countries.length === 0) countries = [...new Set(textPlaces.map((x) => x.country))];
  // nomi dei paesi scritti nel testo
  const countryNames: { code: string; at: number }[] = [];
  const plainLow = ` ${low.replace(/[^a-z0-9' ]+/g, " ")} `;
  for (const code of ALL_CODES) {
    for (const dn of DISPLAY) {
      const name = dn.of(code);
      if (!name || name.length < 4) continue;
      const at = plainLow.indexOf(` ${norm(name)} `);
      if (at >= 0) countryNames.push({ code, at });
    }
  }
  if (countries.length === 0) countries = [...new Set(countryNames.sort((x, y) => x.at - y.at).map((x) => x.code))];
  const destination = countries.length ? countries.map((cc) => regionName.of(cc) ?? cc).join(", ") : null;

  // ── Occasione e interessi
  const occasion = /\b(honeymoon|luna di miele|viaggio di nozze|newlywed)/.test(low)
    ? t("honeymoon")
    : /\b(anniversary|anniversario)/.test(low)
      ? t("anniversary")
      : /\b(birthday|compleanno)/.test(low)
        ? t("birthday")
        : /\b(graduation|laurea)/.test(low)
          ? t("graduation")
          : null;
  const interests = INTERESTS.filter(([re]) => re.test(text)).map(([, label]) => label[lang]);

  // ── Esperienze: elenchi puntati che non sono tappe
  const experiences: { text: string; stop: string | null; place: GazetteerPlace | null }[] = [];
  lines.forEach((l, i) => {
    if (stopLines.has(i) || !/^([-•*·▪●◦]|\d+[.)])\s*/.test(l)) return;
    const item = l.replace(/^([-•*·▪●◦]|\d+[.)])\s*/, "").trim();
    if (item.length < 3 || item.length > 120) return;
    const place = findPlace(item);
    let stop: (typeof stops)[number] | null = null;
    if (place) {
      stop = stops.find((s) => s.key === place.key) ?? null;
      if (!stop) {
        let best: { s: (typeof stops)[number]; d: number } | null = null;
        for (const s of stops) {
          const d = s.place_ ? km(place, s.place_) : null;
          if (d != null && (!best || d < best.d)) best = { s, d };
        }
        stop = best?.s ?? null;
      }
    } else if (/\b(wine|vino|cooking|cucina|vespa|truffle|tartufo|farm|fattoria|olive|olio)\b/i.test(item)) {
      // vino, cucina, campagna: la tappa in campagna, se c'è
      stop = stops.find((s) => s.key && COUNTRYSIDE.has(s.key)) ?? null;
    }
    experiences.push({ text: item, stop: stop?.place ?? null, place });
  });

  // ── Strutture indicate
  const hotels: { name: string; place: string | null }[] = [];
  let openAlt = false;
  for (const s of allSentences) {
    if (!/\b(interest|interested|hotel|villa|property|properties|stay at|resort|albergo|struttura|soggiorn|relais|masseria|agriturismo)\b/i.test(s)) continue;
    if (/\b(open to alternatives|aperti ad alternative|anche alternative|flexible)\b/i.test(s)) openAlt = true;
    const re = /\b((?:Hotel|Villa|Palazzo|Relais|Castello|Grand Hotel|Antica|Borgo|Masseria|Locanda|Tenuta|Casa|Albergo|Il|La|The)\s+(?:[A-Z][\w'’]+\s?){1,3})\s+(?:in|a|at|on)\s+((?:Lake\s+)?[A-Z][\w'’]+(?:\s+[A-Z][\w'’]+)?)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      const name = m[1].trim();
      if (!hotels.some((h) => h.name === name)) hotels.push({ name, place: placeName(findPlace(m[2]), m[2]) });
    }
  }

  const questions = allSentences.filter((s) => s.includes("?")).map((s) => s.replace(/\?{2,}/g, "?"));

  // ── Controlli
  const checks: RequestCheck[] = [];
  const add = (level: CheckLevel, txt: string) => checks.push({ level, text: txt });
  const dated = stops.filter((s) => s.from && s.to);

  for (const s of stops)
    if (s.statedNights != null && s.nights != null && s.statedNights !== s.nights) add("attenzione", t("nightsMismatch", { place: s.place, stated: s.statedNights, real: s.nights }));
  let continuous = dated.length === stops.length && dated.length > 0;
  for (let i = 0; i + 1 < dated.length; i++) {
    const x = dated[i];
    const y = dated[i + 1];
    const d = diffDays(x.to!, y.from!);
    if (d > 0) add("attenzione", t("gap", { a: x.place, b: y.place, to: fmtShort(x.to!), from: fmtShort(y.from!), n: d }));
    if (d < 0) add("attenzione", t("overlap", { a: x.place, b: y.place, to: fmtShort(x.to!), from: fmtShort(y.from!), n: -d }));
    if (d !== 0) continuous = false;
  }
  const sumNights = dated.reduce((n, s) => n + (s.nights ?? 0), 0);
  if (statedTotal != null && dated.length && statedTotal !== sumNights) add("attenzione", t("totalMismatch", { stated: statedTotal, real: sumNights }));
  else if (continuous && dated.length > 1) add("nota", t("totalOk", { n: sumNights }));

  const first = dated[0];
  const last = dated[dated.length - 1];
  if (arrival?.date && first && arrival.date !== first.from) add("attenzione", t("arrivalMismatch", { arrival: fmt(arrival.date), place: first.place, from: fmt(first.from!) }));
  if (departure?.date && last && departure.date !== last.to) add("attenzione", t("departureMismatch", { dep: fmt(departure.date), place: last.place, to: fmt(last.to!) }));
  if (departure?.place && last?.place_ && departure.place.key !== last.place_.key) add("suggerimento", t("departurePlace", { dep: departure.place[lang], place: last.place }));
  if (arrival?.from && first && arrival.from.key !== first.key) add("suggerimento", t("arrivalAsk", { from: arrival.from[lang], date: fmt(arrival.date ?? first.from!), place: first.place }));

  // ritmo e distanze
  if (stops.length >= 3 && sumNights > 0 && sumNights / stops.length <= 2.2) add("suggerimento", t("pace", { n: stops.length, nights: sumNights }));
  for (const s of stops) if (s.nights === 1 || (s.nights == null && s.statedNights === 1)) add("suggerimento", t("oneNight", { place: s.place }));
  for (let i = 0; i + 1 < stops.length; i++) {
    const x = stops[i].place_;
    const y = stops[i + 1].place_;
    if (!x || !y) continue;
    const d = km(x, y);
    if (d == null) continue;
    if (d <= 60) add("suggerimento", t("nearStops", { a: stops[i].place, b: stops[i + 1].place, km: d, nights: (stops[i].nights ?? stops[i].statedNights ?? 0) + (stops[i + 1].nights ?? stops[i + 1].statedNights ?? 0) }));
    else if (d >= 180) add("nota", t("longTransfer", { a: stops[i].place, b: stops[i + 1].place, km: Math.round(d / 10) * 10 }));
  }

  // chiusure settimanali dei luoghi più visitati nelle città delle tappe
  for (const s of dated) {
    if (!s.key) continue;
    const sites = SITE_CLOSURES.filter((site) => SITE_CITY[site.id] === s.key);
    if (!sites.length) continue;
    for (let d = s.from!; d < s.to!; d = isoAdd(d, 1)) {
      const closed = sites.filter((site) => siteClosedOn(site, d));
      if (closed.length)
        add("nota", t("closures", { city: s.place, weekday: weekdayLong(d), date: fmtShort(d), sites: closed.map((x) => x.name[lang]).join(", "), weekdayShort: weekdayLong(d) }));
    }
  }

  // luoghi citati nel testo che chiudono un giorno della settimana che cade nel viaggio
  if (startDate && endDate && endDate >= startDate) {
    const plain = siteText(text);
    const cc = new Set(countries);
    const tripDates: string[] = [];
    for (let d = startDate; d <= endDate; d = isoAdd(d, 1)) tripDates.push(d);
    for (const site of cc.size ? SITE_WORKS : []) {
      if (startDate <= site.until && siteMatches(site, plain, cc)) add("attenzione", t("siteWorks", { site: site.name[lang], text: site.text[lang] }));
    }
    for (const site of cc.size ? SITE_CLOSURES : []) {
      if (!siteMatches(site, plain, cc)) continue;
      const days = [...new Set(tripDates.filter((d) => siteClosedOn(site, d)).map((d) => new Date(`${d}T12:00:00Z`).getUTCDay()))];
      if (!days.length) continue;
      const names = days.map((wd) => new Date(Date.UTC(2027, 0, 3 + wd, 12)).toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" }));
      add("nota", t("siteMentioned", { site: site.name[lang], days: names.join(lang === "en" ? " and " : " e "), note: site.note ? ` ${site.note[lang]}` : "" }));
    }
  }

  // festività, Ramadan e stagione nei paesi del viaggio
  if (startDate && endDate && endDate >= startDate) {
    const days: string[] = [];
    for (let d = startDate; d <= endDate && days.length < 120; d = isoAdd(d, 1)) days.push(d);
    for (const code of countries) {
      const hs = holidaysOn(code, days, lang);
      if (hs.length) add("attenzione", t("holidays", { country: regionName.of(code) ?? code, list: hs.map((h) => `${fmt(h.date)} ${h.name}`).join("; ") }));
      const r = ramadanDuring(code, startDate, endDate);
      if (r) add("attenzione", t("ramadan", { country: regionName.of(code) ?? code, start: fmtShort(r.start), end: fmtShort(r.end) }));
      if (code !== "IT") {
        const best = countryBestPeriod(code, lang);
        const months = new Set(days.map((d) => Number(d.slice(5, 7))));
        if (best && [...months].every((m) => !best.months.has(m))) add("nota", t("offSeason", { country: regionName.of(code) ?? code, best: best.text }));
      }
    }
  } else add("attenzione", t("noDates"));

  // auto a noleggio
  if (/\b(rent(al)? (a )?car|car rental|car hire|hire a car|drive|driving|noleggi|auto a noleggio|guidare|in auto)\b/i.test(text)) {
    const ztl = stopPlaces.filter((x) => x.ztl);
    const noCars = stopPlaces.filter((x) => x.noCars);
    const plural = (l: GazetteerPlace[]) => l.map((x) => x[lang]).join(", ");
    if (ztl.length) add("attenzione", t("carZtl", { cities: plural(ztl), verb: ztl.length > 1 ? (lang === "en" ? "have" : "hanno") : lang === "en" ? "has" : "ha" }));
    if (noCars.length) add("attenzione", t("carNoCars", { cities: plural(noCars) }));
    const areas = stopPlaces.filter((x) => x.area && !x.noCars);
    const cities = stopPlaces.filter((x) => !x.area);
    if (areas.length && cities.length) add("suggerimento", t("carSuggest", { cities: plural(cities) }));
    if (stopPlaces.length > 1) add("nota", t("carOneWay"));
    if (requestLang === "en" || fromAgency) add("nota", t("carLicence"));
  }

  // esperienze: lontane dalla tappa o troppe per i giorni disponibili
  for (const e of experiences) {
    if (!e.place || stops.some((s) => s.key === e.place!.key)) continue;
    let best: { s: (typeof stops)[number]; d: number } | null = null;
    for (const s of stops) {
      const d = s.place_ ? km(e.place, s.place_) : null;
      if (d != null && (!best || d < best.d)) best = { s, d };
    }
    if (best && best.d >= 30) add("suggerimento", t("expFar", { exp: e.text, place: e.place[lang], km: Math.round(best.d / 5) * 5, stop: best.s.place }));
  }
  for (const s of stops) {
    const n = experiences.filter((e) => e.stop === s.place).length;
    const nights = s.nights ?? s.statedNights;
    if (!nights) continue;
    const fullDays = Math.max(nights - 1, 1);
    if (n > fullDays + 1) add("suggerimento", t("expBusy", { stop: s.place, n, days: fullDays, daysWord: fullDays === 1 ? t("dayWord") : t("daysWord") }));
  }

  if (occasion === t("honeymoon")) add("suggerimento", t("honeymoonTip"));
  if (hotels.length) add("nota", t("hotelsCheck", { list: hotels.map((h) => (h.place ? `${h.name} (${h.place})` : h.name)).join(", ") }));
  if (budget && sumNights > 0 && budget.per !== "person") {
    const people = total ?? null;
    const perNight = Math.round(budget.amount / sumNights);
    const fmtN = (n: number) => new Intl.NumberFormat(locale).format(n);
    add("nota", t("budgetNight", { perNight: fmtN(perNight), cur: budget.currency, total: fmtN(budget.amount), nights: sumNights, who: people === 2 ? t("whoCouple") : people ? t("whoN", { n: people }) : t("whoN", { n: "?" }) }));
  }
  if (budget && budget.currency !== "EUR") add("nota", t("currencyNote", { cur: budget.currency }));

  // ── Da chiedere
  const toAsk: string[] = [];
  if (!startDate || !endDate) toAsk.push(t("askDates"));
  if (!arrival?.mode) toAsk.push(t("askArrival"));
  if (!departure?.mode) toAsk.push(t("askDeparture"));
  if (total == null) toAsk.push(t("askPeople"));
  if (!budget) toAsk.push(t("askBudget"));
  else if (!/\b(flights? included|including flights|incl(uding|uso|usi)? (i )?voli|voli inclusi|volo incluso|con (i )?voli|airfare)\b/i.test(budget.includes ?? "") && !/\b(flights? included|including flights|voli inclusi|volo incluso|voli compresi)\b/i.test(text)) toAsk.push(t("askBudgetIncludes"));
  if (!hotels.length && !/\b(\d\s?(star|stelle)|boutique|luxury|lusso|agriturismo|resort)\b/i.test(text)) toAsk.push(t("askHotelLevel"));
  if (experiences.some((e) => /\b(cooking|food|wine|tasting|dining|cucina|degustaz|vino|ristorant)/i.test(e.text)) || interests.some((i) => /cucina|food/.test(i))) toAsk.push(t("askFood"));
  toAsk.push(t("askNames"));
  if (!/\b(busy|relax|pace|ritmo|tempo libero|free time|slow)\b/i.test(text)) toAsk.push(t("askMobility"));

  // ── Riepilogo e titolo
  const destName = stops.length && stopPlaces.length ? (regionName.of(countries[0]) ?? destination) : destination;
  let title = destName ? (occasion ? t("titleWith", { occasion, dest: destName }) : t("titleTrip", { dest: destName })) : t("titleNone");
  if (destName && !occasion && total) title += t("titlePeople", { n: total });

  const summary: string[] = [];
  if (fromAgency) summary.push(t("sumAgency", { names: names.length ? ` (${names.join(lang === "en" ? " and " : " e ")})` : "" }));
  else if (clientName) summary.push(t("sumClient", { name: clientName }));
  if (startDate && endDate) summary.push(t("sumDates", { from: fmt(startDate), to: fmt(endDate), nights: diffDays(startDate, endDate) }));
  else if (startDate) summary.push(t("sumStart", { from: fmt(startDate) }));
  const periodM = text.match(new RegExp(`\\b(?:in|a|ad|nel mese di|during)\\s+(${MONTH_RE}(?:\\s+20\\d{2})?|summer|winter|spring|autumn|fall|estate|inverno|primavera|autunno)\\b`, "i"));
  const period = periodM ? periodM[1] : null;
  if (!startDate && period) summary.push(t("sumPeriod", { period }));
  if (travellersText) summary.push(t("sumPeople", { text: travellersText }));
  if (budget)
    summary.push(
      t("sumBudget", {
        amount: `${new Intl.NumberFormat(locale).format(budget.amount)} ${budget.currency}`,
        per: budget.per === "person" ? t("perPerson") : budget.per === "total" ? t("perTotal") : "",
        includes: budget.includes ? t("includes", { what: `«${budget.includes}»` }) : "",
      }),
    );
  if (stops.length)
    summary.push(
      t("sumStops", {
        list: stops.map((s) => t("stopItem", { place: s.place, nights: s.nights ?? s.statedNights ? `(${nightsText((s.nights ?? s.statedNights)!)}${s.from ? `, ${fmtShort(s.from)}` : ""})` : "" }).trim()).join(" → "),
      }),
    );
  if (interests.length) summary.push(t("sumInterests", { list: interests.join(", ") }));
  if (experiences.length) summary.push(t("sumExperiences", { list: experiences.map((e) => e.text).join("; ") }));
  if (hotels.length) summary.push(t("sumHotels", { list: hotels.map((h) => (h.place ? `${h.name} (${h.place})` : h.name)).join(", ") + (openAlt ? t("sumOpenAlt") : "") }));
  if (questions.length) summary.push(t("sumQuestions", { list: questions.join(" ") }));

  return {
    requestLang,
    title,
    destination: destName ?? null,
    countries,
    startDate,
    endDate,
    clientName,
    fromAgency,
    travellers: { adults, children, total, text: travellersText },
    budget,
    period,
    occasion,
    interests,
    stops: stops.map(({ line: _l, place_: _p, ...s }) => s),
    experiences: experiences.map(({ place: _p, ...e }) => e),
    hotels,
    questions,
    checks,
    toAsk,
    summary,
  };
}

// Tutti i codici paese che conosciamo (quelli con le festività)
const DISPLAY = [new Intl.DisplayNames(["it"], { type: "region" }), new Intl.DisplayNames(["en"], { type: "region" })];
const ALL_CODES = Object.keys((holidaysData as { countries: Record<string, unknown> }).countries);

/** Testo per le «Note sulla richiesta» del viaggio: riepilogo, punti critici, cose da chiedere e richiesta originale. */
export function requestNotes(a: RequestAnalysis, original: string, lang: Lang): string {
  const h = lang === "en" ? { crit: "Points to check (Zefiro, no AI):", ask: "To ask:", orig: "Original request:" } : { crit: "Punti da verificare (Zefiro, senza AI):", ask: "Da chiedere:", orig: "Richiesta originale:" };
  const parts = [a.summary.join("\n")];
  if (a.checks.length) parts.push(`${h.crit}\n${a.checks.map((c) => `- ${c.text}`).join("\n")}`);
  if (a.toAsk.length) parts.push(`${h.ask}\n${a.toAsk.map((x) => `- ${x}`).join("\n")}`);
  parts.push(`${h.orig}\n${original.trim().slice(0, 4000)}`);
  return parts.join("\n\n");
}
