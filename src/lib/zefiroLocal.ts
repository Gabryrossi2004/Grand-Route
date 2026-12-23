// L'«archivio» di Zefiro: risposte immediate e gratuite (nessuna AI) a partire dai dati già presenti
// in Grand Route — il viaggio del cliente, le schede paese della libreria, le domande frequenti
// dell'agenzia e le risposte già date. Se qui non si trova nulla di sicuro, la domanda passa all'AI.
// Le regole sono volutamente prudenti: meglio passare all'AI che rispondere a una domanda diversa.

import { CHECK_OUT_DATE_KEY } from "@/lib/activityTypes";
import { practicalText, type PracticalTopic } from "@/data/practical";
import { librarySheet } from "@/lib/countrySheetLibrary";
import type { Activity, Trip, TripDay, TripPayment } from "@/lib/types";
import { answerAboutPlace, seasonOfPlace } from "@/lib/zefiroGuide";
import { normalize, similarity } from "@/lib/zefiroText";
import type { ZefiroTopicId } from "@/lib/zefiroTopics";

export { keywords, normalize, similarity } from "@/lib/zefiroText";

export type LocalSource = "viaggio" | "paese" | "faq" | "memoria";
export type LocalAnswer = { answer: string; source: LocalSource };

type DayWithActivities = TripDay & { activities: Activity[] };

// ── Date ─────────────────────────────────────────────────────────────────────
function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function longDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
}
const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const ORDINALS = ["primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo"];
// Oggi e domani, ma anche «il 12 aprile», «giorno 3», «il terzo giorno»
function whichDay(q: string, today: string, days: DayWithActivities[] = []): { iso: string; label: string } | null {
  if (/\bdopodomani\b/.test(q)) return { iso: addDays(today, 2), label: "dopodomani" };
  if (/\bdomani\b/.test(q)) return { iso: addDays(today, 1), label: "domani" };
  if (/\b(oggi|stasera|stanotte|stamattina|questa sera|questa notte|stamani)\b/.test(q)) return { iso: today, label: "oggi" };
  const dated = days.filter((d) => d.day_date).sort((a, b) => a.day_order - b.day_order);
  const date = q.match(new RegExp(`\\b(\\d{1,2}) (${MONTHS.join("|")})\\b`));
  if (date) {
    const end = `-${String(MONTHS.indexOf(date[2]) + 1).padStart(2, "0")}-${date[1].padStart(2, "0")}`;
    const found = dated.find((d) => d.day_date!.slice(0, 10).endsWith(end));
    return found ? { iso: found.day_date!.slice(0, 10), label: `${date[1]} ${date[2]}` } : null;
  }
  const nth = q.match(/\bgiorno (\d{1,2})\b|\b(\d{1,2})(?:o)? giorno\b/);
  const word = q.match(new RegExp(`\\b(${ORDINALS.join("|")}|ultimo) giorno\\b`));
  const n = nth ? Number(nth[1] ?? nth[2]) : word ? (word[1] === "ultimo" ? dated.length : ORDINALS.indexOf(word[1]) + 1) : 0;
  const found = n > 0 ? dated[n - 1] : undefined;
  return found ? { iso: found.day_date!.slice(0, 10), label: `giorno ${n}` } : null;
}

// ── Il viaggio ───────────────────────────────────────────────────────────────
const ordered = (days: DayWithActivities[]) => [...days].sort((a, b) => a.day_order - b.day_order);
const sortedActs = (d: DayWithActivities) => [...(d.activities ?? [])].sort((a, b) => a.activity_order - b.activity_order);

function activityLine(a: Activity): string {
  const time = hhmm(a.start_time);
  const where = a.location ? ` (${a.location})` : "";
  return `• ${time ? `${time} – ` : ""}${a.title}${where}`;
}

function dayProgram(days: DayWithActivities[], day: { iso: string; label: string }): string | null {
  const found = ordered(days).find((d) => d.day_date?.slice(0, 10) === day.iso);
  if (!found) {
    return null;
  }
  const acts = sortedActs(found).filter((a) => a.activity_type !== "info");
  const when = /^(oggi|domani|dopodomani)$/.test(day.label) ? `di ${day.label} (${longDate(day.iso)})` : `del ${day.label.startsWith("giorno") ? `${day.label} (${longDate(day.iso)})` : longDate(day.iso)}`;
  const head = `Il programma ${when}${found.title ? `: ${found.title}` : ""}.`;
  if (acts.length === 0) return `${head}\nÈ una giornata libera, senza attività in programma.`;
  return `${head}\n${acts.map(activityLine).join("\n")}`;
}

// I giorni in cui si è in un luogo nominato nella domanda (dai luoghi delle attività)
function programIn(days: DayWithActivities[], q: string): string | null {
  const here = (text: string | null | undefined) => {
    const name = normalize((text ?? "").split(",")[0]);
    return name.length >= 4 && ` ${q} `.replace(/'/g, " ").includes(` ${name.replace(/'/g, " ")} `);
  };
  const rows = ordered(days).flatMap((d) => {
    const acts = sortedActs(d).filter((a) => a.activity_type !== "info" && here(a.location));
    if (acts.length === 0) return [];
    return [`${d.day_date ? longDate(d.day_date) : `Giorno ${d.day_order}`}\n${acts.map(activityLine).join("\n")}`];
  });
  return rows.length > 0 && rows.length <= 8 ? rows.join("\n\n") : null;
}

function whereSleep(days: DayWithActivities[], day: { iso: string; label: string }): string | null {
  const list = ordered(days);
  const idx = list.findIndex((d) => d.day_date?.slice(0, 10) === day.iso);
  if (idx < 0) return null;
  for (let i = idx; i >= 0; i--) {
    const stay = sortedActs(list[i]).find((a) => a.activity_type === "alloggio");
    if (!stay) continue;
    // check-out il giorno chiesto o prima: quell'alloggio non vale più per quella notte
    const checkOut = String(stay.details?.[CHECK_OUT_DATE_KEY] ?? "").slice(0, 10);
    if (checkOut && checkOut <= day.iso) return null;
    const d = stay.details ?? {};
    const extra = [
      d.check_in && i === idx ? `check-in dalle ${hhmm(String(d.check_in))}` : "",
      d.trattamento ? `trattamento: ${d.trattamento}` : "",
      d.numero_conferma ? `conferma n. ${d.numero_conferma}` : "",
    ].filter(Boolean);
    const night = { oggi: "Stanotte", domani: "Domani notte", dopodomani: "Dopodomani notte" }[day.label] ?? `La notte di ${longDate(day.iso)}`;
    return `${night} dormi a: ${stay.title}${stay.location ? `, ${stay.location}` : ""}.${extra.length ? `\n${extra.join(" · ")}` : ""}`;
  }
  return null;
}

// Prima della partenza «Dove dormo?» vuol dire tutti gli alloggi del viaggio
function allStays(days: DayWithActivities[]): string | null {
  const rows = ordered(days).flatMap((d) =>
    sortedActs(d)
      .filter((a) => a.activity_type === "alloggio" && !/check[\s-]?out/i.test(a.title))
      .map((a) => ({ date: d.day_date?.slice(0, 10) ?? "", name: `${a.title}${a.location && !a.title.includes(a.location) ? `, ${a.location}` : ""}` })),
  );
  const changes = rows.filter((r, i) => i === 0 || r.name !== rows[i - 1].name);
  if (changes.length === 0 || changes.length > 12) return null;
  return `${changes.length === 1 ? "Il tuo alloggio" : "I tuoi alloggi"}:\n${changes.map((r) => `• ${r.date ? `dal ${longDate(r.date)}: ` : ""}${r.name}`).join("\n")}`;
}

function flights(days: DayWithActivities[], today: string): string | null {
  const rows: string[] = [];
  for (const d of ordered(days)) {
    const date = d.day_date?.slice(0, 10);
    if (date && date < today) continue;
    for (const a of sortedActs(d)) {
      if (a.activity_type !== "volo") continue;
      const det = a.details ?? {};
      const parts = [
        date ? longDate(date) : "",
        a.start_time ? `partenza ${hhmm(a.start_time)}` : "",
        det.orario_arrivo ? `arrivo ${hhmm(String(det.orario_arrivo))}` : "",
      ].filter(Boolean);
      const num = [det.compagnia, det.numero_volo].filter(Boolean).join(" ");
      rows.push(`• ${a.title}${num ? ` (${num})` : ""}${parts.length ? ` — ${parts.join(", ")}` : ""}${det.scalo ? `\n  Scalo: ${det.scalo}` : ""}`);
      if (rows.length >= 4) break;
    }
  }
  if (rows.length === 0) return null;
  return `${rows.length === 1 ? "Il tuo prossimo volo" : "I tuoi prossimi voli"}:\n${rows.join("\n")}`;
}

function paymentsAnswer(payments: TripPayment[]): string | null {
  const incassi = payments.filter((p) => p.direction === "incasso");
  if (incassi.length === 0) return null;
  const open = incassi.filter((p) => !p.paid_date).sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  if (open.length === 0) return "Risultano saldati tutti i pagamenti del viaggio. Grazie!";
  const total = open.reduce((s, p) => s + Number(p.amount || 0), 0);
  const lines = open.map((p) => `• € ${Number(p.amount).toFixed(2)}${p.due_date ? ` entro ${longDate(p.due_date)}` : ""}`);
  return `Restano da pagare € ${total.toFixed(2)}:\n${lines.join("\n")}`;
}

function tripDates(trip: Trip, q: string): string | null {
  if (/\b(quando|che giorno|data)\b.*\b(parto|partiamo|si parte|partenza)\b/.test(q) && trip.start_date) return `La partenza è ${longDate(trip.start_date)}.`;
  if (/\b(quando|che giorno|data)\b.*\b(torno|torniamo|rientro|rientriamo|ritorno|si torna)\b/.test(q) && trip.end_date) return `Il rientro è ${longDate(trip.end_date)}.`;
  return null;
}

export function answerFromTrip(
  question: string,
  ctx: { trip: Trip; days: DayWithActivities[]; payments: TripPayment[]; today: string; agencyPhone: string | null; agencyName: string; emergency?: string | null },
): string | null {
  const q = normalize(question);
  if (q.length > 160) return null;

  const dates = tripDates(ctx.trip, q);
  if (dates) return dates;

  if (/\b(emergenz|urgent|reperibil|numero (di )?(telefono|assistenza|emergenza)|chi (chiamo|contatto|posso chiamare))/.test(q)) {
    return ctx.agencyPhone
      ? `Per un'emergenza puoi chiamare ${ctx.agencyName} al numero ${ctx.agencyPhone}. ${ctx.emergency ? `In caso di pericolo immediato: ${ctx.emergency}` : "In caso di pericolo immediato chiama i numeri di emergenza locali."}`
      : null;
  }

  if (/\b(pagar|pagament|saldo|saldare|acconto|rata|rate|versare|bonifico|devo ancora)/.test(q) && !/\b(come|dove|con cosa|carta|contanti)\b/.test(q)) {
    return paymentsAnswer(ctx.payments);
  }

  if (/\b(volo|voli|aereo|imbarco)\b/.test(q) && /\b(quando|che ora|orario|ora|numero|parte|partenza|mio|nostro|prossimo)\b/.test(q)) {
    return flights(ctx.days, ctx.today);
  }

  const day = whichDay(q, ctx.today, ctx.days);
  if (/\b(dove (dormo|dormiamo|alloggio|alloggiamo|pernotto|pernottiamo|sto|stiamo)|quale (hotel|albergo)|che (hotel|albergo)|il (mio|nostro) (hotel|albergo))/.test(q)) {
    if (!day && ctx.trip.start_date && ctx.today < ctx.trip.start_date.slice(0, 10)) return allStays(ctx.days);
    return whereSleep(ctx.days, day ?? { iso: ctx.today, label: "oggi" });
  }

  // «Cosa facciamo a Kyoto?»: i giorni del viaggio in quella città
  if (!day && /\b(programma|cosa (faccio|facciamo|si fa|abbiamo|e previsto)|quando (siamo|sono|andiamo|vado))\b/.test(q)) {
    const place = programIn(ctx.days, q);
    if (place) return place;
  }

  if (day && /\b(programma|cosa (faccio|facciamo|si fa|c'e|ce|abbiamo|ho|e previsto)|che (cosa )?(faccio|facciamo|abbiamo)|attivita|escursion|cosa prevede|com'e la giornata|piano)\b/.test(q)) {
    return dayProgram(ctx.days, day);
  }

  return null;
}

// ── Il paese (libreria Grand Route) ─────────────────────────────────────────
// «skip»: parole che spostano la domanda su altro (il bagaglio del volo, la password dell'hotel...)
type CountryIntent = { id: string; topic: Exclude<ZefiroTopicId, "viaggio" | "servizi">; test: RegExp; skip?: RegExp };
const COUNTRY_INTENTS: CountryIntent[] = [
  // parole italiane e inglesi (il Mappamondo si usa anche in inglese)
  { id: "documenti", topic: "paese", test: /\b(document|passaport|visto\b|visti\b|carta d'identita|carta di identita|esta\b|eta\b(?! (minim|mass|dei|dell|per))|e visa|evisa|ingresso nel paese|passport|visas?\b|entry requirement|id card)/, skip: /\b(pers[oa]|perdut|smarrit|rubat|scadut|lost|stolen|expired)/ },
  { id: "moneta", topic: "paese", test: /\b(moneta|valuta|soldi|contanti|cambio|cambiare i soldi|bancomat|carta di credito|carte di credito|si paga con|pagare con (la )?carta|currency|money|cash|atm|cards?\b|exchange rate)/ },
  { id: "fuso", topic: "paese", test: /\b(fuso|differenza (di )?or|che ora e|ora locale|orario locale|quante ore di differenza|time difference|time zone|timezone|local time)/ },
  { id: "prese", topic: "paese", test: /\b(prese|presa|spina|adattator|corrente|voltaggio|caricabatter|plugs?\b|sockets?\b|adapter|adaptor|voltage)/ },
  { id: "mance", topic: "paese", test: /\b(mance|mancia|tips?|tipping)\b/ },
  { id: "lingua", topic: "paese", test: /\b(che lingua|lingua si parla|lingue|parlano|si parla|what language|languages?\b|spoken|speak english)/ },
  { id: "clima", topic: "paese", test: /\b(clima|che tempo|temperatur|pioggia|piove|stagione|periodo migliore|quando conviene|quando andare|climate|weather|rain|rainy|season|best time|when to go|when should)/ },
  { id: "valigia", topic: "paese", test: /\b(valigi|in borsa|cosa (mi |ci )?(devo |dobbiamo |conviene |bisogna )?(port|mett)|cosa portare|vestit|vestir|vestiam|abbigliamento|indossare|scarpe|pack\b|packing|what to (wear|bring)|dress code|clothes)/, skip: /\b(kg|chili|peso|pesare|aereo|volo|imbarc|stiva|compagnia|smarrit|pers[oa]|baggage|flight)\b/ },
  { id: "usanze", topic: "paese", test: /\b(usanz|usi e costumi|costumi (locali|del)|galateo|educazione|comport|maleducat|buone maniere|etiquette|local customs|manners|polite|rude)/ },
  { id: "divieti", topic: "paese", test: /\b(dogan|dichiarar|declare|customs (rules|officer|check)|(at|through) customs|bring food|portare (del |il )?cibo|vietat|diviet|illegal|leggi\b|legge\b|proibit|sigarett|svap|vape|vaping|fumare|droni?\b|alcol|alcool|birra|forbidden|not allowed|laws?\b|smok|drones?\b|alcohol)/ },
  { id: "acqua", topic: "paese", test: /\b(rubinetto|acqua potabile|potabile|bere l'? ?acqua|l'acqua (e|si)|ghiaccio|tap water|drink the water|safe to drink|ice cubes?)/ },
  { id: "salute", topic: "paese", test: /\b(vaccin|malaria|dengue|zanzar|malatti|mal di montagna|mal d'altitudine|altitudine|medicinal|medicine\b|farmaci\b|farmaco|assicurazion|profilassi|mosquito|altitude|insurance)/, skip: /\b(copre|coperto|coperta|polizza|annullament|rimbors|(mia|nostra|vostra) assicurazion|my insurance|our insurance|policy)/ },
  { id: "sicurezza", topic: "paese", test: /\b(e sicur[oa]|sono sicur[ei]|sicurezza|pericolos|truff|furt[io]|rubare|rubano|borsegg|scipp|zone da evitare|is it safe|safety|dangerous|scams?|theft|pickpocket)/ },
  { id: "emergenze", topic: "paese", test: /\b(emergenz|ambulanza|polizia|pronto soccorso|vigili del fuoco|emergency|ambulance|police)/ },
  { id: "internet", topic: "paese", test: /\b(internet|wi ?fi|sim\b|esim|e sim|roaming|connession|telefonare|chiamare in italia|dati mobili|giga\b|mobile data|data plan)/, skip: /\b(password|hotel|albergo|camera)\b/ },
  { id: "acquisti", topic: "consigli", test: /\b(souvenir|shopping|comprare|acquist|contratta|regal[io]\b|da portare a casa|haggl|bargain|gifts?\b|what to buy)/ },
  { id: "orari", topic: "consigli", test: /\b(orari(o)? (dei |di |del |delle )?(negozi|pasti|ristoranti|musei|apertura)|a che ora (si )?(mangia|cena|pranza|apron|chiud)|negozi (sono )?(apert|chius)|quando (apron|chiud)ono|opening hours|shops open|what time do (people|shops|restaurants))/ },
  { id: "bambini", topic: "consigli", test: /\b(bambin|bimb|figli\b|figli[oa]\b|neonat|passeggin|kids?\b|children|toddler|stroller|pushchair)/ },
  { id: "frasi", topic: "consigli", test: /\b(come si dice (grazie|ciao|buongiorno|per favore|quanto costa|scusa)|frasi (utili|in|di)|parole utili|qualche parola|useful (phrases|words)|how do (you|i) say (hello|thank|please))/ },
  { id: "prenotare", topic: "consigli", test: /\b(prenotare (prima|in anticipo|subito|da casa)|cosa (conviene |devo |dobbiamo |bisogna |e meglio )?prenot|book (ahead|early|in advance))/ },
  { id: "errori", topic: "consigli", test: /\b(errori|sbagli|cosa (non|evitare)|cosa (devo |dobbiamo |bisogna )?evitare|cosa (devo |dobbiamo |bisogna |c'e da )?sapere|prima di partire|mistakes|what not to do|need to know)/ },
  { id: "cucina", topic: "consigli", test: /\b(cosa si mangia|cosa mangiare|cucina|piatti|piatto tipico|cibo|specialita|da assaggiare|food|cuisine|dishes|what to eat|local dish)/, skip: /\b(dogan|dichiarar|declare|customs|portare (del |il )?cibo|bring food)/ },
  { id: "vedere", topic: "consigli", test: /\b(cosa (c'e da )?vedere|da visitare|da non perdere|posti (piu )?belli|luoghi da|what to see|must see|sights|places to visit|highlights)/ },
  { id: "trasporti", topic: "trasporti", test: /\b(come (ci si )?(muov|spost)|spostarsi|mezzi|trasporti|taxi|metro|metropolitana|noleggi|guidare|si guida|getting around|get around|transport|car hire|rent a car|driving|trains?\b|buses)/ },
];

// Al massimo due argomenti insieme («che moneta c'è e si lasciano mance?»): di più è una domanda per l'AI
function countryIntents(q: string): CountryIntent[] {
  const hits = COUNTRY_INTENTS.filter((i) => i.test.test(q) && !i.skip?.test(q));
  return hits.length <= 2 ? hits : [];
}

const regionName = new Intl.DisplayNames(["it"], { type: "region" });
const regionNameEn = new Intl.DisplayNames(["en-GB"], { type: "region" });

function countryPart(code: string, intent: string, lang: "it" | "en"): string | null {
  const guide = practicalText(code, intent as PracticalTopic, lang);
  if (guide) return guide;
  const sheet = librarySheet(code, lang)?.content;
  if (!sheet) return null;
  const en = lang === "en";
  const f = sheet.facts;
  switch (intent) {
    case "documenti":
      return en
        ? `${f.documents} Before departure, always check the latest official travel advice.`
        : `${f.documents} Prima della partenza conviene sempre verificare gli aggiornamenti su viaggiaresicuri.it.`;
    case "moneta":
      return [f.currency, ...sheet.tips.filter((t) => /contant|carta|bancomat|cambi|moneta|valuta|cash|card|atm|exchange|currenc/i.test(t)).slice(0, 2)].join(" ");
    case "fuso":
      return f.timezone;
    case "prese":
      return f.plugs;
    case "mance": {
      const re = /manc|\btip/i;
      const tip = sheet.tips.find((t) => re.test(t)) ?? sheet.agentTips?.find((t) => re.test(t));
      return tip ?? null;
    }
    case "lingua":
      return f.languages;
    case "clima":
      return en ? `${f.climate} Best time to go: ${f.bestPeriod}.` : `${f.climate} Periodo migliore: ${f.bestPeriod}.`;
    case "cucina":
      return sheet.food.length ? `${en ? "Must-try food" : "Da assaggiare"}:\n${sheet.food.slice(0, 6).map((x) => `• ${x}`).join("\n")}` : null;
    case "vedere":
      return sheet.places.length ? `${en ? "Not to be missed" : "Da non perdere"}:\n${sheet.places.slice(0, 6).map((p) => `• ${p.name}: ${p.description}`).join("\n")}` : null;
    case "trasporti":
      return sheet.gettingAround.length ? sheet.gettingAround.slice(0, 4).map((x) => `• ${x}`).join("\n") : null;
  }
  return null;
}

export function answerFromCountries(question: string, codes: string[], topics?: ZefiroTopicId[], lang: "it" | "en" = "it"): string | null {
  const q = normalize(question);
  if (q.length > 160 || codes.length === 0) return null;
  const allowed = (topic: ZefiroTopicId) => !topics || topics.includes(topic);
  const intents = countryIntents(q);

  // Un luogo preciso (una città, un monumento, una zona) viene prima del paese intero
  if (allowed("consigli") && intents.every((i) => i.id === "vedere")) {
    const place = answerAboutPlace(question, codes, lang);
    if (place) return place.answer;
  }
  if (intents.length === 0 || intents.some((i) => !allowed(i.topic))) return null;
  if (intents.length === 1 && intents[0].id === "clima") {
    const season = seasonOfPlace(question, codes, lang);
    if (season) return season;
  }
  const answers = intents.map((intent) => {
    const parts = codes
      .slice(0, 3)
      .map((c) => ({ c, text: countryPart(c, intent.id, lang) }))
      .filter((p): p is { c: string; text: string } => !!p.text);
    if (parts.length <= 1) return parts[0]?.text ?? null;
    return parts.map((p) => `${(lang === "en" ? regionNameEn : regionName).of(p.c) ?? p.c}: ${p.text}`).join("\n\n");
  });
  // se manca una delle due risposte, la domanda resterebbe a metà
  return answers.every(Boolean) ? answers.join("\n\n") : null;
}

// ── Domande frequenti dell'agenzia e risposte già date ──────────────────────
export type FaqItem = { question: string; answer: string };

export function bestMatch<T extends FaqItem>(question: string, items: T[], threshold: number): T | null {
  let best: T | null = null;
  let score = 0;
  for (const item of items) {
    const s = similarity(question, item.question);
    if (s > score) {
      score = s;
      best = item;
    }
  }
  return score >= threshold ? best : null;
}

// Tutto in un passaggio: viaggio → FAQ dell'agenzia → schede paese → risposte già date
export function localAnswer(
  question: string,
  ctx: {
    trip: Trip;
    days: DayWithActivities[];
    payments: TripPayment[];
    today: string;
    agencyPhone: string | null;
    agencyName: string;
    topics: ZefiroTopicId[];
    countries: string[];
    faqs: FaqItem[];
    memory: FaqItem[];
  },
): LocalAnswer | null {
  const emergency = ctx.countries.length === 1 ? practicalText(ctx.countries[0], "emergenze") : null;
  const fromTrip = answerFromTrip(question, { ...ctx, emergency });
  if (fromTrip) return { answer: fromTrip, source: "viaggio" };
  const faq = bestMatch(question, ctx.faqs, 0.6);
  if (faq) return { answer: faq.answer, source: "faq" };
  const fromCountry = answerFromCountries(question, ctx.countries, ctx.topics);
  if (fromCountry) return { answer: fromCountry, source: "paese" };
  const remembered = bestMatch(question, ctx.memory, 0.75);
  if (remembered) return { answer: remembered.answer, source: "memoria" };
  return null;
}
