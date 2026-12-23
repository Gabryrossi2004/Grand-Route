// «Dov'è il punto di incontro?», «Portami all'hotel», «Dov'è l'imbarco?»: Zefiro risponde gratis (nessuna AI)
// con quello che l'agenzia ha scritto nel programma e con i pulsanti per aprirlo su Google Maps e Google Earth.
// Se il punto preciso non è scritto lo dice, e invita a guardare il voucher o a chiedere all'agenzia.

import { detectNearbyCategory } from "@/lib/nearbyPlaces";
import { isAtHotel, tripPlaces } from "@/lib/placeLinks";
import type { PlaceLink } from "@/lib/placeUrls";
import type { Activity, ActivityType, Trip, TripDay } from "@/lib/types";
import { keywords, normalize } from "@/lib/zefiroLocal";

type DayWithActivities = TripDay & { activities: Activity[] };
type Ctx = { trip: Trip; days: DayWithActivities[]; today: string };
type Lang = "it" | "en";
export type PlaceAnswer = { answer: string; places: PlaceLink[]; needsAgency: boolean };

const INTENT =
  /\b(google maps|maps|mappa|google earth|earth|navigatore|portami|portaci|indicazioni|come (ci |si )?(arrivo|arriviamo|arriva|arrivare|raggiungo|raggiungiamo|raggiungere|vado|andiamo|andare)|dov'e|dove (e|si trova|si trovano|sono|devo|dobbiamo|ci (incontriamo|troviamo|vediamo)|trovo|troviamo|parte|partiamo|parto|si parte|mi imbarco|ci imbarchiamo|si entra|entro|entriamo)|(punto|luogo) d(i|') ?(incontro|ritrovo|imbarco|partenza|raccolta|ingresso|entrata)|indirizzo|directions|take (me|us)|navigate|how (do|can) (i|we) (get|go|reach)|where (is|s|are|do|does|should|can) |where's|meeting point|on the map|address)/;
// Domande che usano le stesse parole ma chiedono altro
const NOT_A_PLACE =
  /\b(quanto|costa|costo|prezzo|bigliett|passaport|visto|visti|document|ingresso nel paese|valigi|bagagli[oa]|pagar|bonific|paese|clima|tempo fa|mangi|dorm|pernott|pharmacy|hospital|atm|cost|price|ticket|passport|visa|luggage|pay|sleep|eat)/;

const TYPE_WORDS: { types: ActivityType[]; test: RegExp }[] = [
  { types: ["volo"], test: /\b(aeroporto|volo|voli|aereo|airport|flight|plane)\b/ },
  { types: ["treno"], test: /\b(stazione|treno|binario|station|train)\b/ },
  { types: ["traghetto"], test: /\b(traghetto|aliscafo|ferry)\b/ },
  { types: ["crociera"], test: /\b(crociera|nave|cruise|ship)\b/ },
  { types: ["traghetto", "crociera"], test: /\b(porto|molo|pier|port|harbour|harbor)\b/ },
  { types: ["volo", "traghetto", "crociera"], test: /\b(imbarco|imbarcarci|imbarcarmi|imbarco|imbarchiamo|boarding)\b/ },
  { types: ["alloggio"], test: /\b(hotel|albergo|alloggio|riad|resort|lodge|struttura|accommodation)\b/ },
  { types: ["ristorante"], test: /\b(ristorante|cena|pranzo|restaurant|dinner|lunch)\b/ },
  { types: ["transfer"], test: /\b(transfer|autista|navetta|driver|shuttle|pick up)\b/ },
];
const MEETING = /\b(incontro|incontriamo|ritrovo|vediamo|raccolta|appuntamento|meeting|meet)\b/;
const ENTRANCE = /\b(ingresso|entrata|entra|entro|entriamo|entrance|entry)\b/;

// Parole della domanda che non sono il nome di un luogo
const GENERIC = new Set(
  keywords(
    "google maps mappa earth navigatore portami portaci indicazioni come arrivo arriviamo arriva arrivare raggiungo raggiungiamo raggiungere vado andiamo andare dove dov'è trova trovano troviamo trovo incontriamo vediamo devo dobbiamo punto luogo incontro ritrovo imbarco partenza parte parto partiamo raccolta ingresso entrata entra entro entriamo indirizzo esatto preciso apri aprimi mostrami fammi vedere vorrei sapere dimmi zefiro oggi domani dopodomani stasera mattina sera prossimo prossima nostro nostra vostro mio mia gita visita tour escursione attività guida gruppo aeroporto volo voli aereo stazione treno binario traghetto aliscafo crociera nave porto molo hotel albergo alloggio struttura ristorante cena pranzo transfer autista navetta imbarchiamo imbarcarci imbarcarmi appuntamento directions take there here navigate where what how the get reach our your meeting point meet address exact map show open please today tomorrow tonight next airport flight plane station train ferry cruise ship pier port harbour boarding accommodation restaurant dinner lunch driver shuttle pick entrance entry tour visit guide does should can for and with from",
  ),
);

function dayAsked(q: string, today: string): string | null {
  const plus = (n: number) => new Date(Date.parse(`${today}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  if (/\b(dopodomani|day after tomorrow)\b/.test(q)) return plus(2);
  if (/\b(domani|tomorrow)\b/.test(q)) return plus(1);
  if (/\b(oggi|stasera|stamattina|today|tonight)\b/.test(q)) return today;
  return null;
}

type Item = { activity: Activity; date: string; places: PlaceLink[]; text: Set<string> };

const TEXT = {
  it: {
    from: "Partenza di «{title}»{when}: {name}.",
    to: "Arrivo di «{title}»{when}: {name}.",
    meet: "Punto di incontro per «{title}»{when}: {name}.",
    stay: "Il tuo alloggio{when}: {name}.",
    place: "«{title}»{when}: {name}.",
    area: "Per «{title}»{when} nel programma è indicata solo la zona: {name}.",
    missing: "Per «{title}»{when} nel programma non è indicato il punto preciso.",
    advice: "Il pulsante cerca il luogo sulla mappa: per l'ingresso o il ritrovo esatto fa fede il voucher, e se hai dubbi chiedi all'agenzia.",
    ask: "Guarda il voucher oppure chiedilo all'agenzia.",
    flight: "Terminal e gate possono cambiare: controlla la carta d'imbarco e i monitor dell'aeroporto.",
    preliminary: "L'itinerario è ancora preliminare: questi dettagli possono cambiare.",
    there: "Ecco {name}: tocca «Portami lì» per le indicazioni da dove ti trovi.",
    which: "Questi sono i posti di cui parlavamo: tocca «Portami lì» sotto quello che ti serve.",
    at: "ore",
  },
  en: {
    from: "Departure for “{title}”{when}: {name}.",
    to: "Arrival for “{title}”{when}: {name}.",
    meet: "Meeting point for “{title}”{when}: {name}.",
    stay: "Your accommodation{when}: {name}.",
    place: "“{title}”{when}: {name}.",
    area: "For “{title}”{when} your itinerary only gives the area: {name}.",
    missing: "For “{title}”{when} your itinerary doesn't give the exact place.",
    advice: "The button searches for the place on the map: for the exact entrance or meeting point rely on your voucher, and if in doubt ask the agency.",
    ask: "Check your voucher or ask the agency.",
    flight: "Terminal and gate may change: check your boarding pass and the airport screens.",
    preliminary: "Your itinerary is still preliminary: these details may change.",
    there: "Here is {name}: tap “Take me there” for directions from where you are.",
    which: "These are the places we were talking about: tap “Take me there” under the one you need.",
    at: "at",
  },
} as const;

const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");

function when(item: Item, lang: Lang, withTime = true): string {
  const date = item.date
    ? new Date(`${item.date}T12:00:00Z`).toLocaleDateString(lang === "en" ? "en-GB" : "it-IT", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    : "";
  const time = withTime && item.activity.start_time ? `${TEXT[lang].at} ${item.activity.start_time.slice(0, 5)}` : "";
  const text = [date, time].filter(Boolean).join(lang === "en" ? " " : ", ");
  return text ? ` (${text})` : "";
}

function items({ trip, days }: Ctx): Item[] {
  const places = tripPlaces(days, trip);
  return [...days]
    .sort((a, b) => a.day_order - b.day_order)
    .flatMap((day) =>
      [...(day.activities ?? [])]
        .sort((a, b) => a.activity_order - b.activity_order)
        .map((activity) => ({
          activity,
          date: day.day_date?.slice(0, 10) ?? "",
          places: places.get(activity.id)?.places ?? [],
          text: new Set(keywords([activity.title, activity.location, activity.details?.punto_incontro].filter(Boolean).join(" "))),
        })),
    );
}

const unique = (places: PlaceLink[]) => places.filter((p, i) => places.findIndex((o) => (o.url ?? o.query) === (p.url ?? p.query)) === i);

/** previous: l'ultima risposta di Zefiro, per capire «portami lì» e «come ci arrivo?» */
export function placeAnswer(question: string, ctx: Ctx, lang: Lang, previous?: string): PlaceAnswer | null {
  if (ctx.trip.itinerary_mode === "days") return null; // giornate scritte a testo unico: non ci sono luoghi separati
  const q = normalize(question);
  if (q.length > 160 || !INTENT.test(q)) return null;
  if (NOT_A_PLACE.test(q) || detectNearbyCategory(question)) return null;

  const t = TEXT[lang];
  const all = items(ctx);
  const day = dayAsked(q, ctx.today);
  const types = TYPE_WORDS.find((w) => w.test.test(q))?.types ?? null;
  const meeting = MEETING.test(q);
  const names = keywords(question).filter((w) => !GENERIC.has(w));

  let found = all;
  if (names.length > 0) {
    // Un nome preciso: si risponde solo se nel programma c'è davvero
    const score = (item: Item) => names.filter((w) => item.text.has(w)).length;
    const best = Math.max(0, ...all.map(score));
    if (best < Math.ceil(names.length / 2) || best === 0) return null;
    found = all.filter((item) => score(item) === best);
    const typed = types ? found.filter((item) => types.includes(item.activity.activity_type)) : [];
    if (typed.length > 0) found = typed;
  } else if (types) {
    found = all.filter((item) => types.includes(item.activity.activity_type) && !/check[\s-]?out/i.test(item.activity.title));
  } else if (meeting) {
    found = all.filter((item) => item.activity.details?.punto_incontro);
    if (found.length === 0) found = all.filter((item) => item.activity.activity_type === "attivita");
  } else if (day) {
    found = all.filter((item) => item.places.some((p) => p.exact));
  } else {
    // «Portami lì», «come ci arrivo?»: è il posto dell'ultima risposta; se non si capisce quale, decide l'AI
    const places = previous ? placesInAnswer(previous, ctx) : [];
    return places.length > 0 ? { answer: places.length === 1 ? fill(t.there, { name: places[0].name }) : t.which, places, needsAgency: false } : null;
  }

  if (day) {
    const stay = types?.includes("alloggio") && !found.some((item) => item.date === day);
    // l'alloggio di un giorno è l'ultimo in cui si è entrati
    found = stay ? found.filter((item) => item.date && item.date <= day).slice(-1) : found.filter((item) => item.date === day);
  } else if (names.length === 0) {
    if (types?.includes("alloggio")) {
      const current = found.filter((item) => item.date && item.date <= ctx.today).slice(-1);
      found = current.length > 0 && ctx.today <= (ctx.trip.end_date ?? "") ? current : found.filter((item) => !item.date || item.date >= ctx.today);
    } else {
      found = found.filter((item) => !item.date || item.date >= ctx.today);
    }
    // il prossimo, con quello che c'è nello stesso giorno solo per i ritrovi
    const first = found[0];
    found = first ? (meeting ? found.filter((item) => item.date === first.date) : [first]) : [];
  }
  found = found.slice(0, 3);
  if (found.length === 0) return null;

  const lines: string[] = [];
  const places: PlaceLink[] = [];
  let needsAgency = false;
  let advise = false;
  for (const item of found) {
    const meetText = String(item.activity.details?.punto_incontro ?? "").trim();
    const wanted = meeting && meetText ? item.places.filter((p) => p.role === "meet") : item.places;
    // Per la partenza conta da dove si parte, non dove si arriva
    const from = wanted.find((p) => p.role === "from");
    const shown = from ? [from] : wanted.slice(0, 2);
    const vars = { title: item.activity.title, when: when(item, lang) };
    if (meetText && !shown.some((p) => p.role === "meet")) {
      // «Reception del vostro hotel» e non sappiamo quale: si riporta il testo dell'agenzia
      lines.push(fill(t.meet, { ...vars, name: meetText }));
      if (isAtHotel(meetText)) continue;
    }
    if (shown.length === 0) {
      if (!meetText) {
        lines.push(fill(t.missing, vars));
        needsAgency = true;
      }
      continue;
    }
    for (const place of shown) {
      const name = place.role === "meet" && meetText ? meetText.replace(/https?:\/\/\S+/g, "").trim() || place.name : place.name;
      const text = !place.exact ? t.area : t[place.role];
      lines.push(fill(text, { ...vars, when: place.role === "stay" ? when(item, lang, false) : vars.when, name }));
      if (!place.exact) needsAgency = true;
      else if (place.role !== "stay" && !place.url && item.activity.activity_type !== "volo") advise = true;
      places.push(place);
    }
  }
  if (found.some((item) => item.activity.activity_type === "volo")) lines.push(t.flight);
  else if (needsAgency) lines.push(t.ask);
  else if (advise || ENTRANCE.test(q)) lines.push(t.advice);
  if (ctx.trip.itinerary_stage !== "finale") lines.push(t.preliminary);
  return { answer: lines.join("\n"), places: unique(places).slice(0, 4), needsAgency };
}

/** I luoghi precisi del programma nominati in una risposta: se sono pochi, sotto la risposta compaiono i pulsanti. */
export function placesInAnswer(answer: string, ctx: Ctx): PlaceLink[] {
  if (ctx.trip.itinerary_mode === "days") return [];
  const text = ` ${normalize(answer)} `;
  const all = items(ctx);
  // Vince il nome più lungo: «Visita al tempio Senso-ji» non chiama in causa un'altra «Visita al tempio»
  const names = [...new Set(all.flatMap((item) => [item.activity.title, ...item.places.map((p) => p.name)]).map(normalize))]
    .filter((v) => v.length >= 6)
    .sort((a, b) => b.length - a.length);
  const said = new Set<string>();
  let rest = text;
  for (const name of names) {
    if (!rest.includes(` ${name} `)) continue;
    said.add(name);
    rest = rest.replaceAll(` ${name} `, " | ");
  }
  const named = (value: string) => said.has(normalize(value));
  const hits = all.flatMap((item) =>
    item.places.filter((p) => p.exact && (named(p.name) || (named(item.activity.title) && p.role !== "to"))),
  );
  const list = unique(hits);
  return list.length <= 3 ? list : [];
}
