import data from "@/data/timeZones.json";
import { defineTexts, makeT } from "@/lib/i18n/texts";
import { normalize } from "@/lib/zefiroText";

// Fusi orari senza AI e senza chiamate a servizi: dati generati da scripts/build-time-zones.ts (database IANA, pubblico
// dominio). Coprono gli anni in data.years: rigenerare il file ogni anno, o quando un paese cambia le sue regole.

type ZoneData = {
  years: [number, number];
  rules: number[][]; // scarto da UTC in minuti, poi coppie [istante in minuti, nuovo scarto]
  zones: Record<string, number>;
  countries: Record<string, string[]>;
  names: Record<string, Record<string, string>>; // paese → zona → «nome|nome»
  iata: Record<string, string>;
};
const DATA = data as unknown as ZoneData;
export const HOME_ZONE = "Europe/Rome";

/** Scarto da UTC in minuti; null se la data è fuori dagli anni coperti. */
export function zoneOffset(zone: string, at: Date): number | null {
  const rule = DATA.rules[DATA.zones[zone]];
  const year = at.getUTCFullYear();
  if (!rule || !(year >= DATA.years[0] && year <= DATA.years[1])) return null;
  const minutes = at.getTime() / 60_000;
  let offset = rule[0];
  for (let i = 1; i < rule.length && rule[i] <= minutes; i += 2) offset = rule[i + 1];
  return offset;
}

const noon = (day: string) => new Date(`${day.slice(0, 10)}T12:00:00Z`);

/** Minuti di differenza rispetto all'Italia in un giorno o in un istante (+480 = 8 ore avanti). */
export function minutesFromItaly(zone: string, at: Date | string): number | null {
  const when = typeof at === "string" ? noon(at) : at;
  const there = zoneOffset(zone, when);
  const home = zoneOffset(HOME_ZONE, when);
  return there === null || home === null ? null : there - home;
}

// Nei paesi con più fusi: la zona da usare se il viaggio non nomina un posto preciso…
const MAIN_ZONE: Record<string, string> = {
  CL: "America/Santiago", CN: "Asia/Shanghai", EC: "America/Guayaquil", ES: "Europe/Madrid", GL: "America/Nuuk", MN: "Asia/Ulaanbaatar", NZ: "Pacific/Auckland",
  PF: "Pacific/Tahiti", PG: "Pacific/Port_Moresby", PT: "Europe/Lisbon", UA: "Europe/Kyiv",
};
// …o, quando nessuna vale più delle altre, quelle da elencare
const ZONES_TO_LIST: Record<string, string[]> = {
  US: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles"],
  CA: ["America/Toronto", "America/Edmonton", "America/Vancouver"],
  MX: ["America/Mexico_City", "America/Cancun"],
  BR: ["America/Sao_Paulo", "America/Manaus"],
  AU: ["Australia/Sydney", "Australia/Brisbane", "Australia/Darwin", "Australia/Perth"],
  ID: ["Asia/Jakarta", "Asia/Makassar"],
  RU: ["Europe/Moscow", "Asia/Irkutsk", "Asia/Vladivostok"],
  CD: ["Africa/Kinshasa", "Africa/Lubumbashi"],
  FM: ["Pacific/Chuuk", "Pacific/Pohnpei"],
  KI: ["Pacific/Tarawa", "Pacific/Kiritimati"],
};
// Come si chiama la zona per un viaggiatore
const LABELS: Record<string, [string, string]> = {
  "America/New_York": ["New York e costa est", "New York and East Coast"], "America/Chicago": ["Chicago e centro", "Chicago and Central"], "America/Denver": ["Denver e Montagne Rocciose", "Denver and Rockies"],
  "America/Phoenix": ["Arizona", "Arizona"], "America/Los_Angeles": ["Los Angeles e costa ovest", "Los Angeles and West Coast"], "America/Anchorage": ["Alaska", "Alaska"], "Pacific/Honolulu": ["Hawaii", "Hawaii"],
  "America/Toronto": ["Toronto e Montréal", "Toronto and Montreal"], "America/Edmonton": ["Alberta", "Alberta"], "America/Vancouver": ["Vancouver", "Vancouver"], "America/Halifax": ["Nuova Scozia", "Nova Scotia"],
  "America/St_Johns": ["Terranova", "Newfoundland"], "America/Winnipeg": ["Manitoba", "Manitoba"], "America/Whitehorse": ["Yukon", "Yukon"],
  "America/Mexico_City": ["Città del Messico e Yucatán", "Mexico City and Yucatán"], "America/Cancun": ["Cancún e Quintana Roo", "Cancún and Quintana Roo"], "America/Mazatlan": ["Bassa California del Sud", "Baja California Sur"], "America/Tijuana": ["Tijuana", "Tijuana"],
  "America/Sao_Paulo": ["Rio, San Paolo e Bahia", "Rio, São Paulo and Bahia"], "America/Manaus": ["Amazzonia", "Amazon"], "America/Campo_Grande": ["Pantanal", "Pantanal"], "America/Noronha": ["Fernando de Noronha", "Fernando de Noronha"],
  "Australia/Sydney": ["Sydney e Melbourne", "Sydney and Melbourne"], "Australia/Brisbane": ["Queensland", "Queensland"], "Australia/Darwin": ["Darwin e Uluru", "Darwin and Uluru"], "Australia/Adelaide": ["Adelaide", "Adelaide"], "Australia/Perth": ["Perth", "Perth"],
  "Asia/Jakarta": ["Giava e Sumatra", "Java and Sumatra"], "Asia/Makassar": ["Bali, Lombok, Flores e Sulawesi", "Bali, Lombok, Flores and Sulawesi"], "Asia/Jayapura": ["Papua e Raja Ampat", "Papua and Raja Ampat"],
  "Europe/Moscow": ["Mosca e San Pietroburgo", "Moscow and St Petersburg"], "Asia/Irkutsk": ["lago Bajkal", "Lake Baikal"], "Asia/Vladivostok": ["Vladivostok", "Vladivostok"], "Asia/Kamchatka": ["Kamčatka", "Kamchatka"],
  "Africa/Kinshasa": ["Kinshasa", "Kinshasa"], "Africa/Lubumbashi": ["est del paese", "east of the country"], "Pacific/Chuuk": ["Chuuk e Yap", "Chuuk and Yap"], "Pacific/Pohnpei": ["Pohnpei", "Pohnpei"],
  "Pacific/Tarawa": ["Tarawa", "Tarawa"], "Pacific/Kiritimati": ["Kiritimati", "Kiritimati"], "Pacific/Easter": ["Isola di Pasqua", "Easter Island"], "America/Punta_Arenas": ["Patagonia cilena", "Chilean Patagonia"],
  "Pacific/Galapagos": ["Galápagos", "Galápagos"], "Atlantic/Canary": ["Canarie", "Canary Islands"], "Atlantic/Azores": ["Azzorre", "Azores"], "Atlantic/Madeira": ["Madeira", "Madeira"], "Pacific/Marquesas": ["Marchesi", "Marquesas"], "Pacific/Gambier": ["Gambier", "Gambier"],
  "America/Santiago": ["Santiago e Atacama", "Santiago and Atacama"], "America/Guayaquil": ["Ecuador continentale", "mainland Ecuador"], "Europe/Madrid": ["Spagna continentale e Baleari", "mainland Spain and Balearics"], "Europe/Lisbon": ["Portogallo continentale", "mainland Portugal"],
};
// Regioni, isole e parchi che non sono città: «paese:nome|nome» → zona
const PLACES: Record<string, Record<string, string>> = {
  US: {
    "America/New_York": "florida|georgia|manhattan|brooklyn|niagara|new england|cape cod|virginia|carolina|pennsylvania|maine|vermont|massachusetts|key largo|everglades|outer banks|long island|the hamptons",
    "America/Chicago": "texas|louisiana|tennessee|mississippi|alabama|illinois|oklahoma|minnesota|wisconsin",
    "America/Denver": "colorado|utah|new mexico|nuovo messico|wyoming|montana|yellowstone|grand teton|jackson hole|zion|bryce|bryce canyon|arches|canyonlands|moab|monument valley|mesa verde|capitol reef|white sands|mount rushmore|rapid city",
    "America/Phoenix": "arizona|grand canyon|antelope canyon|horseshoe bend|sedona|scottsdale|page|saguaro",
    "America/Los_Angeles": "california|nevada|oregon|hollywood|santa monica|malibu|yosemite|death valley|valle della morte|sequoia|joshua tree|big sur|napa|napa valley|lake tahoe|palm springs|olympic national park|mount rainier|las vegas",
    "America/Anchorage": "alaska|denali|kenai|seward|glacier bay|ketchikan",
    "Pacific/Honolulu": "hawaii|oahu|maui|kauai|big island|waikiki|molokai|lanai",
  },
  CA: {
    "America/Toronto": "ontario|quebec|niagara|tadoussac|charlevoix|gaspesie|mauricie|algonquin|mille isole|thousand islands",
    "America/Edmonton": "alberta|banff|jasper|lake louise|icefields parkway|canmore|moraine lake|calgary",
    "America/Vancouver": "british columbia|columbia britannica|vancouver island|tofino|whistler|okanagan|haida gwaii",
    "America/Halifax": "nova scotia|nuova scozia|cape breton|new brunswick|prince edward island",
    "America/St_Johns": "newfoundland|terranova",
    "America/Winnipeg": "manitoba|churchill",
    "America/Whitehorse": "yukon|dawson city",
  },
  MX: {
    "America/Cancun": "quintana roo|riviera maya|tulum|playa del carmen|cozumel|isla mujeres|holbox|bacalar|akumal|coba|chetumal|puerto morelos",
    "America/Mexico_City": "yucatan|chichen itza|uxmal|valladolid|chiapas|palenque|san cristobal|oaxaca|teotihuacan|campeche|puebla|guanajuato|izamal",
    "America/Mazatlan": "baja california sur|bassa california del sud|los cabos|cabo san lucas|la paz|loreto|todos santos",
    "America/Tijuana": "ensenada|valle de guadalupe",
  },
  BR: {
    "America/Sao_Paulo": "bahia|salvador|iguacu|iguassu|iguazu|cascate di iguazu|paraty|buzios|ilha grande|minas gerais|ouro preto|lencois maranhenses|jericoacoara|chapada diamantina|trancoso|nordeste|pernambuco|ceara",
    "America/Manaus": "amazzonia|amazonas|amazon",
    "America/Campo_Grande": "pantanal|bonito|cuiaba|campo grande",
    "America/Noronha": "fernando de noronha|noronha",
  },
  AU: {
    "Australia/Sydney": "blue mountains|byron bay|great ocean road|phillip island|tasmania|cradle mountain|new south wales|victoria",
    "Australia/Brisbane": "queensland|whitsunday|whitsundays|hamilton island|fraser island|k gari|barriera corallina|great barrier reef|port douglas|daintree|gold coast|airlie beach|noosa",
    "Australia/Darwin": "uluru|ayers rock|red centre|kakadu|kings canyon|kata tjuta|litchfield|northern territory",
    "Australia/Adelaide": "kangaroo island|barossa|coober pedy|flinders ranges",
    "Australia/Perth": "western australia|rottnest|margaret river|ningaloo|exmouth|broome|kimberley|monkey mia|pinnacles",
  },
  ID: {
    "Asia/Jakarta": "giava|java|sumatra|borobudur|prambanan|bromo|ijen|lago toba|lake toba|bukit lawang|tanjung puting",
    "Asia/Makassar": "bali|ubud|seminyak|canggu|sanur|jimbaran|nusa dua|nusa penida|nusa lembongan|lombok|gili|gili trawangan|sumbawa|flores|komodo|rinca|sumba|sulawesi|toraja|tana toraja|bunaken|wakatobi|kelimutu",
    "Asia/Jayapura": "raja ampat|papua|baliem|molucche|moluccas|banda|ambon",
  },
  RU: { "Asia/Irkutsk": "bajkal|baikal|olkhon|listvyanka", "Asia/Kamchatka": "kamchatka|kamcatka", "Europe/Moscow": "anello d oro|golden ring|carelia|karelia|suzdal|solovki" },
  CD: { "Africa/Lubumbashi": "goma|virunga|kahuzi biega|bukavu|nyiragongo|katanga" },
  CL: { "Pacific/Easter": "isola di pasqua|easter island|isla de pascua|rapa nui|hanga roa", "America/Punta_Arenas": "patagonia|torres del paine|puerto natales|punta arenas|tierra del fuego|terra del fuoco", "America/Santiago": "atacama|valparaiso|chiloe|san pedro de atacama" },
  EC: { "Pacific/Galapagos": "galapagos|santa cruz island|isabela|puerto ayora|baltra" },
  ES: { "Atlantic/Canary": "canarie|canary islands|canarias|tenerife|gran canaria|lanzarote|fuerteventura|la palma|la gomera|el hierro" },
  PT: { "Atlantic/Azores": "azzorre|azores|acores|sao miguel|ponta delgada|terceira|faial|pico|flores", "Atlantic/Madeira": "madeira|madera|funchal|porto santo" },
  PF: { "Pacific/Marquesas": "marchesi|marquesas|nuku hiva|hiva oa", "Pacific/Gambier": "gambier|mangareva" },
  GL: { "America/Thule": "qaanaaq|thule" },
};
// Un nome di città seguito da queste parole è una via o un monumento altrove («Madison Square Garden» è a New York)
const NOT_CITY = /^(square|street|st|avenue|ave|road|memorial|center|centre|garden|gardens|park|tower|bridge|museum|hotel|building|hall|university|airlines?|house|room)\b/;

type Place = { name: string; zone: string; country: string };
const placeCache = new Map<string, Map<string, Place>>();
function placesOf(country: string): Map<string, Place> {
  let list = placeCache.get(country);
  if (!list) {
    list = new Map();
    for (const source of [PLACES[country], DATA.names[country]])
      for (const [zone, names] of Object.entries(source ?? {}))
        for (const name of names.split("|")) if (!list.has(name)) list.set(name, { name, zone, country });
    placeCache.set(country, list);
  }
  return list;
}

/** I posti nominati in un testo, tra quelli dei paesi indicati, nell'ordine in cui compaiono («Roma-Tokyo» → Roma, Tokyo). */
function placesIn(text: string | null | undefined, countries: string[]): Place[] {
  const words = normalize(text ?? "").split(" ").filter(Boolean);
  const found: Place[] = [];
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(4, words.length - i); n > 0; n--) {
      const name = words.slice(i, i + n).join(" ");
      const place = countries.map((c) => placesOf(c).get(name)).find(Boolean);
      if (!place || NOT_CITY.test(words.slice(i + n).join(" "))) continue;
      found.push(place);
      i += n - 1;
      break;
    }
  }
  return found;
}

let iataZones: Map<string, string> | null = null;
/** La zona di un aeroporto scritto come «NRT – Tokyo Narita» o «NRT» («LOS ANGELES» non è LOS, Lagos). */
function airportZone(text: string | null | undefined): string | null {
  iataZones ??= new Map(Object.entries(DATA.iata).flatMap(([zone, codes]) => (codes.match(/.{3}/g) ?? []).map((c) => [c, zone] as [string, string])));
  const code = (text ?? "").match(/(?:^|\()\s*([A-Z]{3})\s*(?:$|[–—\-(),:/|])/)?.[1];
  return code ? (iataZones.get(code) ?? null) : null;
}

const allSame = (zones: string[]) => new Set(zones.map((z) => DATA.zones[z])).size === 1;
/** L'unica zona di un paese (o quella principale); null se dipende dal posto. */
export function countryZone(country: string): string | null {
  const zones = DATA.countries[country];
  if (!zones?.length) return null;
  return MAIN_ZONE[country] ?? (allSame(zones) ? zones[0] : null);
}
const manyZones = (country: string) => Boolean(DATA.countries[country]) && !allSame(DATA.countries[country]);

// ── Il viaggio ──────────────────────────────────────────────────────────────
type TripActivity = { activity_type: string; title: string; location?: string | null; start_time?: string | null; details?: Record<string, string> | null };
export type TripDayPlaces = { day_date: string | null; title: string | null; activities: TripActivity[] };

export type Leg = {
  dep: string; // «13:05», ora del posto di partenza
  arr: string; // ora del posto di arrivo
  nights: number; // 0 = arriva lo stesso giorno, 1 = il giorno dopo…
  hours: number; // durata, tenendo conto del fuso quando si conosce
  from: string | null;
  to: string | null;
};
const hhmm = (v: string | null | undefined) => (v && /^\d{1,2}:\d{2}/.test(v) ? v.slice(0, 5).padStart(5, "0") : null);
const minutesOf = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));

/** Da dove a dove va un volo, se si capisce dagli aeroporti, dal luogo o dal titolo. */
export function flightZones(a: TripActivity, countries: string[]): { from: string | null; to: string | null } {
  const where = [...new Set(["IT", ...countries])]; // prima l'Italia: c'è una Roma anche in Australia
  const last = (text: string | null | undefined) => placesIn(text, where).at(-1)?.zone ?? null;
  const inTitle = placesIn(a.title.split(/\b(?:con scal|scalo|via|stopover|with a stop)/i)[0], where); // lo scalo non è l'arrivo
  const from = airportZone(a.details?.aeroporto_partenza) ?? last(a.details?.aeroporto_partenza) ?? (inTitle.length > 1 ? inTitle[0].zone : null) ?? last(a.location);
  const to = airportZone(a.details?.aeroporto_arrivo) ?? last(a.details?.aeroporto_arrivo) ?? inTitle.at(-1)?.zone ?? null;
  return { from, to: inTitle.length < 2 && !a.details?.aeroporto_arrivo && to === from ? null : to };
}

/** Partenza, arrivo e durata di uno spostamento. Senza i fusi, un arrivo «prima» della partenza vuol dire il giorno dopo. */
export function transportLeg(a: TripActivity, date: string | null | undefined, countries: string[]): Leg | null {
  const dep = hhmm(a.start_time);
  const arr = hhmm(a.details?.orario_arrivo);
  if (!dep || !arr || dep === arr) return null;
  const { from, to } = a.activity_type === "volo" ? flightZones(a, countries) : { from: null, to: null };
  const day = date?.slice(0, 10);
  if (from && to && day) {
    const offsets = [zoneOffset(from, noon(day)), zoneOffset(to, noon(day))];
    if (offsets[0] !== null && offsets[1] !== null) {
      const sameDay = minutesOf(arr) - minutesOf(dep) + offsets[0] - offsets[1];
      // il primo giorno in cui la durata torna: dalla vigilia (si attraversa la linea del cambio di data) a due giorni dopo.
      // Più fusi si attraversano, più il volo è lungo: Milano-Sydney non può durare 40 minuti
      const gap = Math.abs(offsets[1] - offsets[0]);
      const shortest = Math.max(20, Math.min(gap, 1440 - gap) * 0.6);
      const nights = [-1, 0, 1, 2].find((n) => sameDay + n * 1440 >= shortest);
      if (nights !== undefined) return { dep, arr, nights, hours: (sameDay + nights * 1440) / 60, from, to };
    }
  }
  const nights = arr < dep ? 1 : 0;
  return { dep, arr, nights, hours: (minutesOf(arr) - minutesOf(dep) + nights * 1440) / 60, from, to };
}

export type TripTimes = {
  zones: (string | null)[]; // la zona in cui ci si trova alla fine di ogni giorno (null = non si capisce)
  jetLag: { index: number; hours: number; east: boolean }[]; // giorno di arrivo e ore di fuso
};
/** Da quante ore di differenza si avvisa di alleggerire l'arrivo. */
export const JET_LAG_HOURS = 5;

/** Dove ci si trova ogni giorno e quando si arriva con molte ore di fuso. Se il primo volo non dice da dove si parte, si parte dall'Italia. */
export function tripTimes(days: TripDayPlaces[], countries: string[]): TripTimes {
  const unique = [...new Set(countries)];
  const single = unique.length === 1 ? countryZone(unique[0]) : null;
  const arrivals = new Map<number, string>(); // giorno → zona dell'ultimo volo arrivato
  const inFlight = new Set<number>(); // giorni che finiscono in aereo: si conta ancora il fuso di partenza
  let home: string | null = null;
  let flights = 0;
  days.forEach((day, i) => {
    for (const a of day.activities) {
      if (a.activity_type !== "volo") continue;
      flights++;
      const { from, to: known } = flightZones(a, countries);
      const nights = Math.max(0, transportLeg(a, day.day_date, countries)?.nights ?? 0);
      if (flights === 1 && from) home = from;
      // il volo di andata non dice dove arriva, ma il viaggio è in un paese solo
      const to = known ?? (flights === 1 && i <= 1 ? single : null);
      if (to) arrivals.set(i + nights, to);
      for (let n = 0; n < nights; n++) inFlight.add(i + n);
    }
  });
  const named = (i: number) => {
    const day = days[i];
    const where = [...new Set(countries)];
    const texts = [...day.activities.filter((a) => a.activity_type !== "volo").map((a) => a.location), day.title];
    const found = texts.flatMap((text) => placesIn(text, where));
    return found.at(-1)?.zone ?? null;
  };
  const zones: (string | null)[] = [];
  let here: string | null = null;
  days.forEach((_, i) => {
    here = arrivals.get(i) ?? (inFlight.has(i) ? null : named(i)) ?? here ?? (flights === 0 ? single : null);
    zones.push(here);
  });

  const start = home ?? HOME_ZONE;
  const offset = (zone: string | null, i: number) => {
    const day = days[i]?.day_date;
    return zone && day ? zoneOffset(zone, noon(day)) : null;
  };
  const jetLag: TripTimes["jetLag"] = [];
  let used = start; // il fuso a cui il corpo è abituato
  let since = 0;
  days.forEach((_, i) => {
    const now = offset(zones[i], i);
    const body = offset(used, i);
    if (now === null || body === null || zones[i] === used) return;
    let diff = (now - body) / 60;
    if (diff > 12) diff -= 24;
    if (diff < -12) diff += 24;
    if (Math.abs(diff) >= JET_LAG_HOURS) {
      // un secondo volo subito dopo il primo prolunga lo stesso arrivo
      const last = jetLag.at(-1);
      if (last && i - last.index <= 1 && since === last.index) jetLag.pop();
      jetLag.push({ index: i, hours: Math.abs(diff), east: diff > 0 });
      used = zones[i]!;
      since = i;
    } else if (i - since >= 3) {
      used = zones[i]!;
      since = i;
    }
  });
  return { zones, jetLag };
}

// ── I testi ─────────────────────────────────────────────────────────────────
const TEXTS = defineTexts({
  same: { it: "stessa ora dell'Italia", en: "same time as Italy" },
  ahead: { it: "{h} avanti", en: "{h} ahead" },
  behind: { it: "{h} indietro", en: "{h} behind" },
  hour: { it: "1 ora", en: "1 hour" },
  hours: { it: "{n} ore", en: "{n} hours" },
  hourMin: { it: "1 ora e {m} minuti", en: "1 hour {m} minutes" },
  hoursMin: { it: "{n} ore e {m} minuti", en: "{n} hours {m} minutes" },
  minutes: { it: "{m} minuti", en: "{m} minutes" },
  fromDay: { it: "{a}, dal {date} {b}", en: "{a}, from {date} {b}" },
  now: { it: "{place}: adesso sono le {time} di {weekday}, {diff}.", en: "{place}: it's now {time} on {weekday}, {diff}." },
  nowItaly: { it: "{place}: adesso sono le {time} di {weekday}.", en: "{place}: it's now {time} on {weekday}." },
  aheadOf: { it: "{h} avanti rispetto all'Italia", en: "{h} ahead of Italy" },
  behindOf: { it: "{h} indietro rispetto all'Italia", en: "{h} behind Italy" },
  inTrip: { it: "Nelle date del viaggio: {list}.", en: "On your trip dates: {list}." },
  jet: {
    it: "La differenza di fuso è di {h}. In media il corpo si abitua di circa {rate} al giorno, quindi servono più o meno {days} giorni.",
    en: "The time difference is {h}. On average the body adjusts by about {rate} a day, so allow roughly {days} days.",
  },
  jetSmall: { it: "Differenza di fuso con l'Italia: {h}. Il jet lag di solito è leggero o non si sente.", en: "Time difference with Italy: {h}. Jet lag is usually mild or not noticeable." },
  jetTips: {
    it: "Qualche consiglio: segui subito gli orari del posto per pasti e sonno, stai all'aperto con la luce del giorno, fai al massimo un riposino di 20-30 minuti, bevi acqua e tieni leggero il primo giorno.{side}\nSe prendi medicine a orari fissi, chiedi al tuo medico come regolarti.",
    en: "A few tips: switch to local meal and sleep times straight away, spend time outdoors in daylight, nap for 20-30 minutes at most, drink water and keep the first day light.{side}\nIf you take medicines at set times, ask your doctor how to adjust.",
  },
  jetEast: { it: " Andando verso est conviene andare a letto un'ora prima già nei 2-3 giorni prima della partenza.", en: " Travelling east, it helps to go to bed an hour earlier in the 2-3 days before you leave." },
  jetWest: { it: " Andando verso ovest cerca di restare sveglio fino all'ora di dormire del posto.", en: " Travelling west, try to stay awake until local bedtime." },
});

const regionName = { it: new Intl.DisplayNames(["it"], { type: "region" }), en: new Intl.DisplayNames(["en-GB"], { type: "region" }) };

/** «8 ore», «5 ore e 30 minuti» */
export function hoursText(minutes: number, lang: "it" | "en"): string {
  const t = makeT(TEXTS, lang);
  const abs = Math.abs(minutes);
  const n = Math.floor(abs / 60);
  const m = abs % 60;
  if (n === 0) return t("minutes", { m });
  if (m === 0) return n === 1 ? t("hour") : t("hours", { n });
  return n === 1 ? t("hourMin", { m }) : t("hoursMin", { n, m });
}
/** «8 ore avanti», «6 ore indietro», «stessa ora dell'Italia» */
export function diffText(minutes: number, lang: "it" | "en"): string {
  const t = makeT(TEXTS, lang);
  return minutes === 0 ? t("same") : t(minutes > 0 ? "ahead" : "behind", { h: hoursText(minutes, lang) });
}
/** «8 ore avanti rispetto all'Italia» */
function diffFromItaly(minutes: number, lang: "it" | "en"): string {
  return minutes === 0 ? diffText(0, lang) : makeT(TEXTS, lang)(minutes > 0 ? "aheadOf" : "behindOf", { h: hoursText(minutes, lang) });
}
export function placeLabel(country: string, zone: string, lang: "it" | "en"): string {
  const name = regionName[lang].of(country) ?? country;
  const label = LABELS[zone]?.[lang === "it" ? 0 : 1];
  return manyZones(country) && label ? `${name} (${label})` : name;
}
/** La zona con cui descrivere un posto: le città con le stesse regole di quella principale si dicono con il suo nome. */
function mainOf(country: string, zone: string): string {
  if (LABELS[zone]) return zone;
  return Object.keys(LABELS).find((z) => DATA.countries[country]?.includes(z) && DATA.zones[z] === DATA.zones[zone]) ?? zone;
}
function zonesFor(country: string, text: string): string[] {
  const named = manyZones(country) ? [...new Set(placesIn(text, [country]).map((p) => mainOf(country, p.zone)))] : [];
  if (named.length > 0) return named;
  const main = countryZone(country);
  return main ? [main] : (ZONES_TO_LIST[country] ?? []);
}

/** La differenza con l'Italia nei giorni indicati, anche se cambia a metà viaggio: «7 ore avanti, dal 28 marzo 6 ore avanti». */
export function diffOnDays(zone: string, dates: string[], lang: "it" | "en", ofItaly = false): { text: string; zero: boolean } | null {
  const t = makeT(TEXTS, lang);
  const list = dates.map((d) => ({ d, m: minutesFromItaly(zone, d) })).filter((x): x is { d: string; m: number } => x.m !== null);
  if (list.length === 0) return null;
  const change = list.find((x) => x.m !== list[0].m);
  const fmt = new Intl.DateTimeFormat(lang === "it" ? "it" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  const first = ofItaly ? diffFromItaly(list[0].m, lang) : diffText(list[0].m, lang);
  const text = change ? t("fromDay", { a: first, date: fmt.format(noon(change.d)), b: diffText(change.m, lang) }) : first;
  return { text, zero: list.every((x) => x.m === 0) };
}

/** Per ogni paese del viaggio (tranne l'Italia) la differenza di orario nelle date indicate; vuoto se è sempre la stessa ora. */
export function tripTimeDifferences(countries: string[], texts: string, dates: string[], lang: "it" | "en"): string[] {
  return [...new Set(countries)].flatMap((country) =>
    country === "IT"
      ? []
      : zonesFor(country, texts).flatMap((zone) => {
          const diff = diffOnDays(zone, dates, lang);
          return diff && !diff.zero ? [`${placeLabel(country, zone, lang)} ${diff.text}`] : [];
        }),
  );
}

/** Una riga per la scheda di un paese: «7 ore avanti rispetto all'Italia»; null se non si può dire con precisione. */
export function countryTimeNote(country: string, texts: string, dates: string[], lang: "it" | "en"): string | null {
  const zones = zonesFor(country, texts);
  const parts = zones.map((zone) => ({ zone, diff: diffOnDays(zone, dates, lang, true) }));
  if (parts.length === 0 || parts.some((p) => !p.diff)) return null;
  const label = (zone: string) => LABELS[zone]?.[lang === "it" ? 0 : 1];
  return parts.map((p) => (parts.length > 1 && label(p.zone) ? `${label(p.zone)}: ${p.diff!.text}` : p.diff!.text)).join("; ");
}

/** «Che ore sono in Giappone?»: l'ora di adesso e la differenza, anche nelle date del viaggio. */
export function timeAnswer(question: string, countries: string[], lang: "it" | "en", opts: { now?: Date; dates?: string[]; texts?: string } = {}): string | null {
  const t = makeT(TEXTS, lang);
  const now = opts.now ?? new Date();
  const locale = lang === "it" ? "it-IT" : "en-GB";
  const lines: string[] = [];
  const later: string[] = [];
  for (const country of countries.filter((c) => c !== "IT" || countries.length === 1)) {
    // il posto nominato nella domanda, altrimenti quelli del viaggio, altrimenti le zone principali
    const zones = placesIn(question, [country]).length ? zonesFor(country, question) : zonesFor(country, opts.texts ?? "");
    for (const zone of zones) {
      const offset = zoneOffset(zone, now);
      const diff = minutesFromItaly(zone, now);
      if (offset === null || diff === null) return null;
      const there = new Date(now.getTime() + offset * 60_000);
      lines.push(
        t(country === "IT" ? "nowItaly" : "now", {
          place: placeLabel(country, zone, lang),
          time: there.toISOString().slice(11, 16),
          weekday: there.toLocaleDateString(locale, { weekday: "long", timeZone: "UTC" }),
          diff: diffFromItaly(diff, lang),
        }),
      );
      const inTrip = opts.dates?.length ? diffOnDays(zone, opts.dates, lang) : null;
      if (inTrip && inTrip.text !== diffText(diff, lang)) later.push(zones.length + countries.length > 2 ? `${placeLabel(country, zone, lang)} ${inTrip.text}` : inTrip.text);
    }
  }
  if (lines.length === 0) return null;
  return [...lines, ...(later.length ? [t("inTrip", { list: later.join("; ") })] : [])].join("\n");
}

/** «Come evito il jet lag?»: ritmi di adattamento e consigli del CDC Yellow Book (Jet Lag Disorder), niente farmaci. */
export function jetLagAnswer(question: string, countries: string[], lang: "it" | "en", opts: { now?: Date; dates?: string[]; texts?: string } = {}): string | null {
  const t = makeT(TEXTS, lang);
  const at = opts.dates?.[0] ?? opts.now ?? new Date();
  const diffs = countries
    .filter((c) => c !== "IT")
    .flatMap((c) => (placesIn(question, [c]).length ? zonesFor(c, question) : zonesFor(c, opts.texts ?? "")))
    .map((z) => minutesFromItaly(z, at))
    .filter((m): m is number => m !== null);
  if (diffs.length === 0) return null;
  let diff = diffs.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  const shown = hoursText(diff, lang);
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  const hours = Math.abs(diff) / 60;
  if (hours < 3) return diff === 0 ? `${diffText(0, lang).replace(/^./, (c) => c.toUpperCase())}.` : t("jetSmall", { h: shown });
  const east = diff > 0;
  const rate = east ? t("hour") : lang === "it" ? "un'ora e mezza" : "an hour and a half";
  return `${t("jet", { h: shown, rate, days: Math.round(hours / (east ? 1 : 1.5)) })}\n${t("jetTips", { side: t(east ? "jetEast" : "jetWest") })}`;
}

/** I posti scritti in un viaggio (titoli dei giorni e luoghi), per capire quali fusi tocca nei paesi che ne hanno più di uno. */
export function tripPlaceTexts(days: TripDayPlaces[]): string {
  return days.flatMap((d) => [d.title, ...d.activities.flatMap((a) => [a.location, a.activity_type === "volo" ? a.title : null])]).filter(Boolean).join(" · ");
}

/** Tutti i giorni tra due date comprese (al massimo un anno). */
export function datesBetween(start: string | null | undefined, end: string | null | undefined): string[] {
  if (!start) return [];
  const from = noon(start).getTime();
  const to = end ? noon(end).getTime() : from;
  return Array.from({ length: Math.min(366, Math.max(0, Math.round((to - from) / 86_400_000)) + 1) }, (_, i) => new Date(from + i * 86_400_000).toISOString().slice(0, 10));
}
