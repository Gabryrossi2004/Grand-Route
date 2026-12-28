// L'«archivio» di Zefiro: risposte immediate e gratuite (nessuna AI) a partire dai dati già presenti
// in Grand Route — il viaggio del cliente, le schede paese della libreria, le domande frequenti
// dell'agenzia e le risposte già date. Se qui non si trova nulla di sicuro, la domanda passa all'AI.
// Le regole sono volutamente prudenti: meglio passare all'AI che rispondere a una domanda diversa.

import { CHECK_OUT_DATE_KEY, labelIn } from "@/lib/activityTypes";
import { PRACTICAL, practicalText, type PracticalTopic } from "@/data/practical";
import { librarySheet } from "@/lib/countrySheetLibrary";
import { localeFor, type Lang } from "@/lib/i18n";
import { makeT, type TFn } from "@/lib/i18n/texts";
import type { Activity, Trip, TripDay, TripPayment } from "@/lib/types";
import { answerAboutPlace, seasonOfPlace } from "@/lib/zefiroGuide";
import { eventsAnswer } from "@/lib/travelEvents";
import { normalize, similarity } from "@/lib/zefiroText";
import { jetLagAnswer, timeAnswer, tripPlaceTexts } from "@/lib/timeZones";
import { ZEFIRO_TRIP_TEXTS } from "@/lib/zefiroTrip.texts";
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
function longDate(iso: string, lang: Lang = "it"): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(localeFor(lang), { weekday: "long", day: "numeric", month: "long" });
}
const hhmm = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");
const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const MONTHS_EN = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const ORDINALS = ["primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo"];
const ORDINALS_EN = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

// In che lingua è scritta la domanda: chi ha il telefono in inglese può scrivere lo stesso in italiano (e viceversa).
// Se non si capisce, vale la lingua del sito.
export function questionLang(question: string, site: Lang): Lang {
  const q = normalize(question);
  const it = /\b(il|gli|una|del|della|che|cosa|dove|dov'e|quando|quanto|quale|quali|mio|mia|nostro|devo|dobbiamo|dormo|dormiamo|facciamo|faccio|oggi|domani|giorno|volo|voli)\b/.test(q);
  const en = /\b(the|what|what's|where|where's|when|which|who|how|my|our|is|are|do|does|have|today|tomorrow|tonight|flight|flights)\b/.test(q);
  return it === en ? site : it ? "it" : "en";
}

// Il giorno di cui si parla: «near» oggi, domani o dopodomani; «date» una data; «nth» il giorno numero n
type AskedDay = { iso: string; kind: "today" | "tomorrow" | "afterTomorrow" | "date" | "nth"; n?: number };
const DAY_WORDS: Record<Lang, { afterTomorrow: RegExp; tomorrow: RegExp; today: RegExp }> = {
  it: { afterTomorrow: /\bdopodomani\b/, tomorrow: /\bdomani\b/, today: /\b(oggi|stasera|stanotte|stamattina|questa sera|questa notte|stamani)\b/ },
  en: { afterTomorrow: /\bday after tomorrow\b/, tomorrow: /\btomorrow\b/, today: /\b(today|tonight|this (morning|afternoon|evening))\b/ },
};
// Oggi e domani, ma anche «il 12 aprile», «giorno 3», «il terzo giorno»
function whichDay(q: string, today: string, days: DayWithActivities[], lang: Lang): AskedDay | null {
  const words = DAY_WORDS[lang];
  if (words.afterTomorrow.test(q)) return { iso: addDays(today, 2), kind: "afterTomorrow" };
  if (words.tomorrow.test(q)) return { iso: addDays(today, 1), kind: "tomorrow" };
  if (words.today.test(q)) return { iso: today, kind: "today" };
  const dated = days.filter((d) => d.day_date).sort((a, b) => a.day_order - b.day_order);
  const months = lang === "en" ? MONTHS_EN : MONTHS;
  const names = months.join("|");
  const dayFirst = q.match(new RegExp(lang === "en" ? `\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${names})\\b` : `\\b(\\d{1,2}) (${names})\\b`));
  const monthFirst = lang === "en" && !dayFirst ? q.match(new RegExp(`\\b(${names}) (\\d{1,2})(?:st|nd|rd|th)?\\b`)) : null;
  const date = dayFirst ? { d: dayFirst[1], m: dayFirst[2] } : monthFirst ? { d: monthFirst[2], m: monthFirst[1] } : null;
  if (date) {
    const end = `-${String(months.indexOf(date.m) + 1).padStart(2, "0")}-${date.d.padStart(2, "0")}`;
    const found = dated.find((d) => d.day_date!.slice(0, 10).endsWith(end));
    return found ? { iso: found.day_date!.slice(0, 10), kind: "date" } : null;
  }
  const ordinals = lang === "en" ? ORDINALS_EN : ORDINALS;
  const last = lang === "en" ? "last" : "ultimo";
  const nth = lang === "en" ? q.match(/\bday (\d{1,2})\b/) : q.match(/\bgiorno (\d{1,2})\b|\b(\d{1,2})(?:o)? giorno\b/);
  const word = q.match(new RegExp(`\\b(${ordinals.join("|")}|${last}) ${lang === "en" ? "day" : "giorno"}\\b`));
  const n = nth ? Number(nth[1] ?? nth[2]) : word ? (word[1] === last ? dated.length : ordinals.indexOf(word[1]) + 1) : 0;
  const found = n > 0 ? dated[n - 1] : undefined;
  return found ? { iso: found.day_date!.slice(0, 10), kind: "nth", n } : null;
}

// ── Il viaggio ───────────────────────────────────────────────────────────────
type T = TFn<typeof ZEFIRO_TRIP_TEXTS>;
const ordered = (days: DayWithActivities[]) => [...days].sort((a, b) => a.day_order - b.day_order);
const sortedActs = (d: DayWithActivities) => [...(d.activities ?? [])].sort((a, b) => a.activity_order - b.activity_order);

function activityLine(a: Activity): string {
  const time = hhmm(a.start_time);
  const where = a.location ? ` (${a.location})` : "";
  return `• ${time ? `${time} – ` : ""}${a.title}${where}`;
}

function dayProgram(days: DayWithActivities[], day: AskedDay, lang: Lang, t: T): string | null {
  const found = ordered(days).find((d) => d.day_date?.slice(0, 10) === day.iso);
  if (!found) {
    return null;
  }
  const acts = sortedActs(found).filter((a) => a.activity_type !== "info");
  const date = longDate(day.iso, lang);
  const what = day.kind === "date" ? t("programDate", { date }) : day.kind === "nth" ? t("programNth", { n: day.n, date }) : t("programNear", { when: t(day.kind), date });
  const head = `${what}${found.title ? `: ${found.title}` : ""}.`;
  if (acts.length === 0) return `${head}\n${t("freeDay")}`;
  return `${head}\n${acts.map(activityLine).join("\n")}`;
}

// I giorni in cui si è in un luogo nominato nella domanda (dai luoghi delle attività)
function programIn(days: DayWithActivities[], q: string, lang: Lang, t: T): string | null {
  const here = (text: string | null | undefined) => {
    const name = normalize((text ?? "").split(",")[0]);
    return name.length >= 4 && ` ${q} `.replace(/'/g, " ").includes(` ${name.replace(/'/g, " ")} `);
  };
  const rows = ordered(days).flatMap((d) => {
    const acts = sortedActs(d).filter((a) => a.activity_type !== "info" && here(a.location));
    if (acts.length === 0) return [];
    return [`${d.day_date ? longDate(d.day_date, lang) : t("day", { n: d.day_order })}\n${acts.map(activityLine).join("\n")}`];
  });
  return rows.length > 0 && rows.length <= 8 ? rows.join("\n\n") : null;
}

function whereSleep(days: DayWithActivities[], day: AskedDay, lang: Lang, t: T): string | null {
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
      d.check_in && i === idx ? t("checkIn", { time: hhmm(String(d.check_in)) }) : "",
      d.trattamento ? t("board", { board: labelIn(String(d.trattamento), lang) }) : "",
      d.numero_conferma ? t("confirmation", { n: String(d.numero_conferma) }) : "",
    ].filter(Boolean);
    const night = ({ today: "sleepToday", tomorrow: "sleepTomorrow", afterTomorrow: "sleepAfterTomorrow", date: "sleepDate", nth: "sleepDate" } as const)[day.kind];
    const hotel = `${stay.title}${stay.location ? `, ${stay.location}` : ""}`;
    return `${t(night, { hotel, date: longDate(day.iso, lang) })}${extra.length ? `\n${extra.join(" · ")}` : ""}`;
  }
  return null;
}

// Prima della partenza «Dove dormo?» vuol dire tutti gli alloggi del viaggio
function allStays(days: DayWithActivities[], lang: Lang, t: T): string | null {
  const rows = ordered(days).flatMap((d) =>
    sortedActs(d)
      .filter((a) => a.activity_type === "alloggio" && !/check[\s-]?out/i.test(a.title))
      .map((a) => ({ date: d.day_date?.slice(0, 10) ?? "", name: `${a.title}${a.location && !a.title.includes(a.location) ? `, ${a.location}` : ""}` })),
  );
  const changes = rows.filter((r, i) => i === 0 || r.name !== rows[i - 1].name);
  if (changes.length === 0 || changes.length > 12) return null;
  return `${changes.length === 1 ? t("stay") : t("stays")}:\n${changes.map((r) => `• ${r.date ? t("from", { date: longDate(r.date, lang) }) : ""}${r.name}`).join("\n")}`;
}

function flights(days: DayWithActivities[], today: string, lang: Lang, t: T): string | null {
  const rows: string[] = [];
  for (const d of ordered(days)) {
    const date = d.day_date?.slice(0, 10);
    if (date && date < today) continue;
    for (const a of sortedActs(d)) {
      if (a.activity_type !== "volo") continue;
      const det = a.details ?? {};
      const parts = [
        date ? longDate(date, lang) : "",
        a.start_time ? t("departs", { time: hhmm(a.start_time) }) : "",
        det.orario_arrivo ? t("arrives", { time: hhmm(String(det.orario_arrivo)) }) : "",
      ].filter(Boolean);
      const num = [det.compagnia, det.numero_volo].filter(Boolean).join(" ");
      rows.push(`• ${a.title}${num ? ` (${num})` : ""}${parts.length ? ` — ${parts.join(", ")}` : ""}${det.scalo ? `\n  ${t("stopover", { place: String(det.scalo) })}` : ""}`);
      if (rows.length >= 4) break;
    }
  }
  if (rows.length === 0) return null;
  return `${rows.length === 1 ? t("flight") : t("flights")}:\n${rows.join("\n")}`;
}

function paymentsAnswer(payments: TripPayment[], lang: Lang, t: T): string | null {
  const incassi = payments.filter((p) => p.direction === "incasso");
  if (incassi.length === 0) return null;
  const open = incassi.filter((p) => !p.paid_date).sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"));
  if (open.length === 0) return t("allPaid");
  const total = open.reduce((s, p) => s + Number(p.amount || 0), 0);
  const euro = (n: number) => (lang === "en" ? `€${n.toFixed(2)}` : `€ ${n.toFixed(2)}`);
  const lines = open.map((p) => `• ${euro(Number(p.amount))}${p.due_date ? t("by", { date: longDate(p.due_date, lang) }) : ""}`);
  return `${t("toPay", { total: euro(total) })}\n${lines.join("\n")}`;
}

// Le domande sul viaggio, nelle due lingue. «skip»: parole che spostano la domanda su altro.
type TripIntent = "departure" | "return" | "emergency" | "payments" | "flights" | "sleep" | "programme" | "inPlace";
const has = (test: RegExp, skip?: RegExp) => (q: string) => test.test(q) && !skip?.test(q);
const TRIP_QUESTIONS: Record<Lang, Record<TripIntent, (q: string) => boolean>> = {
  it: {
    departure: has(/\b(quando|che giorno|data)\b.*\b(parto|partiamo|si parte|partenza)\b/),
    return: has(/\b(quando|che giorno|data)\b.*\b(torno|torniamo|rientro|rientriamo|ritorno|si torna)\b/),
    emergency: has(/\b(emergenz|urgent|reperibil|numero (di )?(telefono|assistenza|emergenza)|chi (chiamo|contatto|posso chiamare))/),
    payments: has(/\b(pagar|pagament|saldo|saldare|acconto|rata|rate|versare|bonifico|devo ancora)/, /\b(come|dove|con cosa|carta|contanti)\b/),
    flights: (q) => /\b(volo|voli|aereo|imbarco)\b/.test(q) && /\b(quando|che ora|orario|ora|numero|parte|partenza|mio|nostro|prossimo)\b/.test(q),
    sleep: has(/\b(dove (dormo|dormiamo|alloggio|alloggiamo|pernotto|pernottiamo|sto|stiamo)|quale (hotel|albergo)|che (hotel|albergo)|il (mio|nostro) (hotel|albergo))/),
    programme: has(/\b(programma|cosa (faccio|facciamo|si fa|c'e|ce|abbiamo|ho|e previsto)|che (cosa )?(faccio|facciamo|abbiamo)|attivita|escursion|cosa prevede|com'e la giornata|piano)\b/),
    inPlace: has(/\b(programma|cosa (faccio|facciamo|si fa|abbiamo|e previsto)|quando (siamo|sono|andiamo|vado))\b/),
  },
  en: {
    // «When do we leave?» sì, «When do we leave the hotel?» no: dopo il verbo la frase deve finire
    departure: has(/\b(when|what (day|date)) (do|are|am|does|is|will) (i|we|(my|our|the) (trip|holiday|journey))\b( going to)? ?(leave|leaving|depart|departing|set off|setting off|start|starting|begin)( for (our|my|the) (trip|holiday))?$|\b(what is|what's|when is|when's) (my|our|the) (departure|start)( date| day)?$/),
    return: has(/\b(when|what (day|date)) (do|are|am|does|is|will) (i|we|(my|our|the) (trip|holiday|journey))\b( going to)? ?(return|returning|come back|coming back|get back|getting back|come home|coming home|go home|going home|fly home|flying home|end|ending|finish)( home)?$|\b(what is|what's|when is|when's) (my|our|the) return( date| day)?$/),
    emergency: has(/\b(emergenc(y|ies)|urgent|urgently|who (do|can|should) (i|we) (call|contact|phone|ring)|(phone|contact|assistance) number)\b/, /\b(hotel|restaurant|airline|guide|driver|museum)\b/),
    payments: has(/\b(pay|paid|payments?|balance|deposit|instalments?|outstanding|owe|bank transfer)\b/, /\b(where|with|by|card|cards|cash|tips?|taxis?|tickets?|entrance|museums?|visa|tax|hotel|restaurants?|luggage|baggage)\b|\bhow (do|can|should|to)\b/),
    flights: (q) =>
      /\b(flights?|plane|boarding)\b/.test(q) && /\b(when|what time|time|number|leaves?|depart|departs|departure|my|our|next)\b/.test(q) && !/\b(luggage|baggage|bags?|suitcase|seats?|meal|cancel|cancelled|delay|delayed|change|miss|missed)\b/.test(q),
    sleep: has(/\bwhere (am i|are we|do i|do we|will i|will we)( be)? (sleep|sleeping|stay|staying|spend the night|spending the night)\b|\b(which|what) (hotel|accommodation) (am i|are we|do i|do we|is|will)\b|\b(what is|what's|which is) (my|our) (hotel|accommodation)\b/),
    programme: has(/\b(programme|program|itinerary|schedule|plans?|planned|what (am i|are we) (doing|visiting|seeing|up to)|what (do|will) (i|we) (do|see|visit|have)|what's on|activit(y|ies)|excursions?)\b/),
    inPlace: has(/\b(programme|program|itinerary|schedule|what (am i|are we) (doing|visiting|seeing)|what (do|will) (i|we) (do|see|visit)|when (am i|are we|do we|will we)( be| going| get| arrive)?)\b/),
  },
};

export function answerFromTrip(
  question: string,
  ctx: { trip: Trip; days: DayWithActivities[]; payments: TripPayment[]; today: string; agencyPhone: string | null; agencyName: string; emergency?: string | null },
  lang: Lang = "it",
): string | null {
  const q = normalize(question);
  if (q.length > 160) return null;
  const asks = TRIP_QUESTIONS[lang];
  const t = makeT(ZEFIRO_TRIP_TEXTS, lang);

  if (asks.departure(q) && ctx.trip.start_date) return t("departure", { date: longDate(ctx.trip.start_date, lang) });
  if (asks.return(q) && ctx.trip.end_date) return t("return", { date: longDate(ctx.trip.end_date, lang) });

  if (asks.emergency(q)) {
    return ctx.agencyPhone
      ? `${t("emergency", { agency: ctx.agencyName, phone: ctx.agencyPhone })} ${ctx.emergency ? t("danger", { numbers: ctx.emergency }) : t("dangerLocal")}`
      : null;
  }

  if (asks.payments(q)) return paymentsAnswer(ctx.payments, lang, t);
  if (asks.flights(q)) return flights(ctx.days, ctx.today, lang, t);

  const day = whichDay(q, ctx.today, ctx.days, lang);
  if (asks.sleep(q)) {
    if (!day && ctx.trip.start_date && ctx.today < ctx.trip.start_date.slice(0, 10)) return allStays(ctx.days, lang, t);
    return whereSleep(ctx.days, day ?? { iso: ctx.today, kind: "today" }, lang, t);
  }

  // «Cosa facciamo a Kyoto?»: i giorni del viaggio in quella città
  if (!day && asks.inPlace(q)) {
    const place = programIn(ctx.days, q, lang, t);
    if (place) return place;
  }

  if (day && asks.programme(q)) return dayProgram(ctx.days, day, lang, t);

  return null;
}

// ── Il paese (libreria Grand Route) ─────────────────────────────────────────
// «skip»: parole che spostano la domanda su altro (il bagaglio del volo, la password dell'hotel...)
type CountryIntent = { id: string; topic: Exclude<ZefiroTopicId, "viaggio" | "servizi">; test: RegExp; skip?: RegExp };
const COUNTRY_INTENTS: CountryIntent[] = [
  // parole italiane e inglesi (il Mappamondo si usa anche in inglese)
  { id: "documenti", topic: "paese", test: /\b(document|passaport|visto\b|visti\b|carta d'identita|carta di identita|esta\b|eta\b(?! (minim|mass|dei|dell|per))|e visa|evisa|ingresso nel paese|passport|visas?\b|entry requirement|id card)/, skip: /\b(pers[oa]|perdut|smarrit|rubat|scadut|lost|stolen|expired)/ },
  { id: "moneta", topic: "paese", test: /\b(moneta|valuta|soldi|contanti|cambio|cambiare i soldi|bancomat|carta di credito|carte di credito|si paga con|pagare con (la )?carta|currency|money|cash|atm|cards?\b|exchange rate)/ },
  { id: "fuso", topic: "paese", test: /\b(fuso|differenza (di )?or|che ora e|che ore sono|ora locale|orario locale|quante ore di differenza|time difference|time zone|timezone|local time|what time is it|what s the time|what is the time)/, skip: /\b(a che ora|jet ?lag|smaltire)\b/ },
  { id: "jetlag", topic: "paese", test: /\b(jet ?lag|smaltire (il )?(fuso|cambio)|abituar\w* al fuso)/ },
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
  { id: "eventi", topic: "consigli", test: /\b(eventi|evento|manifestazioni|festival|sagre|feste (popolari|tradizionali|locali|di paese)|events?|festivals?)\b/, skip: /\b(in the event|in caso|biglietti|tickets?)\b/ },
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

// Le zone sconsigliate si ricordano quando si chiede della sicurezza o si nomina uno di quei posti («Cosa vedere a Srinagar?»),
// non a chi chiede la valigia per Phuket. I posti nominati come sicuri («Bangkok… sono fuori da queste zone») non contano.
const SAFE_SENTENCE = /\b(fuori da quest|lontan[aei] da|outside (this|these) area|far from (this|these) area)/;
// Parole con la maiuscola che da sole non dicono un posto, e nomi dei paesi («il confine con la Thailandia»)
const NOT_A_ZONE = new Set("sconsigliata sconsigliate sconsigliati solo only most some central inland strip area islands accanto right north south southern western santa state province tutto everywhere resto rest parte part lake meta manda villa hill tracts norte elena santo gracias dios desert rwandan tunisian".split(" "));
let countryWords: Set<string> | null = null;
export function zoneNames(code: string): string[] {
  countryWords ??= new Set(Object.keys(PRACTICAL).flatMap((c) => [regionName.of(c), regionNameEn.of(c)]).flatMap((n) => normalize(n ?? "").split(" ")));
  const names = (["it", "en"] as const).flatMap((l) =>
    (practicalText(code, "zone", l) ?? "")
      .split(/(?<=\.)\s/)
      .filter((s) => !SAFE_SENTENCE.test(s))
      .flatMap((s) => [...s.matchAll(/(?<![\p{L}])\p{Lu}[\p{L}'-]{3,}/gu)].map((m) => normalize(m[0]))),
  );
  return [...new Set(names)].filter((n) => !NOT_A_ZONE.has(n) && !countryWords!.has(n));
}
function concernsZone(question: string, code: string): boolean {
  const q = normalize(question);
  return countryIntents(q).some((i) => i.id === "sicurezza") || zoneNames(code).some((n) => ` ${q} `.includes(` ${n} `));
}

// Paesi sconsigliati, tutti o in gran parte: l'avviso apre qualunque risposta sul paese, anche «cosa vedere»
export function withSafetyWarning(answer: string, codes: string[], lang: "it" | "en", question: string): string {
  const warnings = codes.flatMap((c) => {
    const text = practicalText(c, "avviso", lang) ?? (concernsZone(question, c) ? practicalText(c, "zone", lang) : null);
    if (!text || answer.includes(text)) return [];
    return [codes.length > 1 ? `${(lang === "en" ? regionNameEn : regionName).of(c) ?? c}: ${text}` : text];
  });
  if (!warnings.length) return answer;
  const update = lang === "en" ? "Situation in December 2026: check viaggiaresicuri.it for updates before deciding." : "Situazione a dicembre 2026: prima di decidere controlla gli aggiornamenti su viaggiaresicuri.it.";
  return [...warnings, update, answer].join("\n\n");
}

/** Per le domande su orario ed eventi: le date del viaggio e i posti che tocca */
type TimeContext = { now?: Date; dates?: string[]; texts?: string; days?: DayWithActivities[] };

export function answerFromCountries(question: string, codes: string[], topics?: ZefiroTopicId[], lang: "it" | "en" = "it", time: TimeContext = {}): string | null {
  const q = normalize(question);
  if (q.length > 160 || codes.length === 0) return null;
  const allowed = (topic: ZefiroTopicId) => !topics || topics.includes(topic);
  const intents = countryIntents(q);

  // Un luogo preciso (una città, un monumento, una zona) viene prima del paese intero
  if (allowed("consigli") && intents.every((i) => i.id === "vedere")) {
    for (const code of codes.slice(0, 4)) {
      const place = answerAboutPlace(question, [code], lang);
      if (place) return withSafetyWarning(place.answer, [code], lang, question);
    }
  }
  if (intents.length === 0 || intents.some((i) => !allowed(i.topic))) return null;
  if (intents.length === 1 && intents[0].id === "clima") {
    for (const code of codes.slice(0, 4)) {
      const season = seasonOfPlace(question, [code], lang);
      if (season) return withSafetyWarning(season, [code], lang, question);
    }
  }
  const answers = intents.map((intent) => {
    if (intent.id === "eventi") return eventsAnswer(question, codes.slice(0, 3), lang, time);
    if (intent.id === "jetlag") return jetLagAnswer(question, codes.slice(0, 3), lang, time);
    if (intent.id === "fuso") {
      // «Che ore sono in Italia?» chiesto da chi è in viaggio
      const home = /\b(ore sono|ora e|time is it)( adesso| ora| now)? (in|a) (italia|italy|roma|rome|milano|milan|casa|home)\b/.test(q);
      const exact = timeAnswer(question, home ? ["IT"] : codes.slice(0, 3), lang, time);
      if (exact) return exact;
    }
    const parts = codes
      .slice(0, 3)
      .map((c) => ({ c, text: countryPart(c, intent.id, lang) }))
      .filter((p): p is { c: string; text: string } => !!p.text);
    if (parts.length <= 1) return parts[0]?.text ?? null;
    return parts.map((p) => `${(lang === "en" ? regionNameEn : regionName).of(p.c) ?? p.c}: ${p.text}`).join("\n\n");
  });
  // se manca una delle due risposte, la domanda resterebbe a metà
  return answers.every(Boolean) ? withSafetyWarning(answers.join("\n\n"), codes.slice(0, 3), lang, question) : null;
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
    now?: Date;
  },
  lang: Lang = "it",
): LocalAnswer | null {
  const emergency = ctx.countries.length === 1 ? practicalText(ctx.countries[0], "emergenze", lang) : null;
  const fromTrip = answerFromTrip(question, { ...ctx, emergency }, lang);
  if (fromTrip) return { answer: fromTrip, source: "viaggio" };
  const faq = bestMatch(question, ctx.faqs, 0.6);
  if (faq) return { answer: faq.answer, source: "faq" };
  const fromCountry = answerFromCountries(question, ctx.countries, ctx.topics, lang, {
    now: ctx.now,
    dates: ctx.days.flatMap((d) => (d.day_date ? [d.day_date] : [])),
    texts: tripPlaceTexts(ctx.days),
    days: ctx.days,
  });
  if (fromCountry) return { answer: fromCountry, source: "paese" };
  const remembered = bestMatch(question, ctx.memory, 0.75);
  if (remembered) return { answer: remembered.answer, source: "memoria" };
  return null;
}
