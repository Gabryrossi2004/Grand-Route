// Consigli sui voli, senza AI: chi vola senza scalo, con quale scalo, in quale alleanza, con quali bagagli (solo server).
// Regola di Gabriele (31/12/2026): si combinano SOLO compagnie della stessa alleanza (o la stessa compagnia per tutto il viaggio),
// e l'alleanza si scrive sempre. Mai prezzi, orari o tempi: quelli si guardano sul momento. Regole e aggiornamenti: docs/VOLI.md.
import { BAGS, BAGS_CHECKED } from "@/data/airlineBags";
import { AIRLINES, ALLIANCE_NAME, airlinesIn, type Alliance } from "@/data/airlines";
import { AIRPORT_LINES, ROUTES_CHECKED, ROUTE_LINES } from "@/data/flightRoutes";
import { flightSearchLinks } from "@/lib/airports";
import { MONTHS_LONG } from "@/lib/countrySheetShared";
import { findPlace } from "@/lib/mappamondoAnswer";
import { withSafetyWarning } from "@/lib/zefiroLocal";
import { norm } from "@/lib/zefiroCommand";
import { flightAsk, type FlightAsk } from "@/lib/zefiroFlightAsk";
import type { ListRow } from "@/lib/zefiroTypes";

type Lang = "it" | "en";
type Airport = { lat: number; lng: number; it: string; en: string };
type Leg = { airline: string; a: string; b: string; seasonal: boolean; from: string | null };

export const AIRPORTS = new Map<string, Airport>(
  AIRPORT_LINES.trim().split("\n").map((line) => {
    const [code, lat, lng, ...rest] = line.split(" ");
    const [it, en] = rest.join(" ").split("|");
    return [code, { lat: Number(lat), lng: Number(lng), it, en: en ?? it }];
  }),
);

/** Tutte le tratte senza doppioni: la stessa può comparire nella tabella dei due aeroporti. */
export const LEGS: Leg[] = (() => {
  const all = new Map<string, Leg>();
  for (const line of ROUTE_LINES.trim().split("\n")) {
    const [home, list] = line.split("|");
    for (const part of list.split(";")) {
      const [airline, ...stops] = part.trim().split(" ");
      for (const stop of stops) {
        const [, to, mark, from] = stop.match(/^([A-Z]{3})(~?)(?:>(\d{4}-\d{2}-\d{2}))?$/) ?? [];
        if (!to) throw new Error(`Tratta scritta male: ${home} ${airline} ${stop}`);
        const [a, b] = [home, to].sort();
        const key = `${airline} ${a} ${b}`;
        const old = all.get(key);
        // se le due tabelle non dicono lo stesso, vale la più prudente
        all.set(key, { airline, a, b, seasonal: !!mark || !!old?.seasonal, from: from ?? old?.from ?? null });
      }
    }
  }
  return [...all.values()];
})();

const BY_AIRPORT = new Map<string, Leg[]>();
for (const leg of LEGS) for (const end of [leg.a, leg.b]) BY_AIRPORT.set(end, [...(BY_AIRPORT.get(end) ?? []), leg]);
const other = (leg: Leg, here: string) => (leg.a === here ? leg.b : leg.a);

const km = (x: string, y: string) => {
  const [p, q] = [AIRPORTS.get(x)!, AIRPORTS.get(y)!];
  const r = Math.PI / 180;
  const h = Math.sin(((q.lat - p.lat) * r) / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(((q.lng - p.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

// ——— Da dove si parte ———
const ITALY: Record<string, string[]> = {
  roma: ["FCO"], rome: ["FCO"], fiumicino: ["FCO"], milano: ["MXP", "LIN"], milan: ["MXP", "LIN"], malpensa: ["MXP"], linate: ["LIN"], venezia: ["VCE"], venice: ["VCE"],
  bologna: ["BLQ"], napoli: ["NAP"], naples: ["NAP"], torino: ["TRN"], turin: ["TRN"], verona: ["VRN"], firenze: ["FLR"], florence: ["FLR"], pisa: ["PSA"], genova: ["GOA"], genoa: ["GOA"],
  bari: ["BRI"], brindisi: ["BDS"], catania: ["CTA"], palermo: ["PMO"], cagliari: ["CAG"], trieste: ["TRS"], "lamezia terme": ["SUF"], lamezia: ["SUF"], "reggio calabria": ["REG"], alghero: ["AHO"],
};
const ITALIAN = new Set(Object.values(ITALY).flat());
/** Città italiane senza un elenco di tratte: si risponde da Roma e Milano, dicendolo. */
const NO_LIST = /\b(?:bergamo|orio|treviso|ciampino|olbia|perugia|ancona|pescara|rimini|parma|cuneo|bolzano|trapani|comiso|crotone|salerno|foggia|forli)\b/;

// ——— Dove si va: nomi in più oltre a quelli degli aeroporti ———
const CITIES: Record<string, string[]> = {
  tokyo: ["HND", "NRT"], tokio: ["HND", "NRT"], "new york": ["JFK", "EWR"], maldive: ["MLE"], maldives: ["MLE"], male: ["MLE"], denpasar: ["DPS"], saigon: ["SGN"], mahe: ["SEZ"], seychelles: ["SEZ"],
  tahiti: ["PPT"], "bora bora": ["PPT"], polinesia: ["PPT"], polynesia: ["PPT"], "capo verde": ["SID", "BVC"], "cape verde": ["SID", "BVC"], kilimangiaro: ["JRO"], arusha: ["JRO"], serengeti: ["JRO"], samarcanda: ["TAS"], samarkand: ["TAS"],
  "nuova delhi": ["DEL"], "new delhi": ["DEL"], bombay: ["BOM"], katmandu: ["KTM"], angkor: ["SAI"], "sao paulo": ["GRU"], "san paolo": ["GRU"], "victoria falls": ["VFA"], "cascate vittoria": ["VFA"], cusco: ["LIM"],
  galapagos: ["UIO"], "riviera maya": ["CUN"], tulum: ["CUN"], "playa del carmen": ["CUN"], santiago: ["SCL"], krabi: ["HKT"], petra: ["AMM"], muscat: ["MCT"], teheran: [], cairo: ["CAI"], sharm: ["SSH"], "marsa alam": ["RMF"], kuwait: ["KWI"], bahrain: ["BAH"],
  "hong kong": ["HKG"], singapore: ["SIN"], mauritius: ["MRU"], zanzibar: ["ZNZ"], corea: ["ICN"], filippine: ["MNL"], alula: ["RUH", "JED"], avana: ["HAV"], "san jose": ["SJO"],
};
const COUNTRY_AIRPORTS: Record<string, string[]> = {
  TH: ["BKK", "HKT"], SG: ["SIN"], MY: ["KUL"], ID: ["DPS", "CGK"], VN: ["HAN", "SGN"], PH: ["MNL"], JP: ["HND", "NRT", "KIX"], KR: ["ICN"], HK: ["HKG"], CN: ["PEK", "PVG"], TW: ["TPE"], KH: ["KTI", "SAI"],
  IN: ["DEL", "BOM"], LK: ["CMB"], MV: ["MLE"], NP: ["KTM"], UZ: ["TAS"], JO: ["AMM"], OM: ["MCT"], SA: ["RUH", "JED"], AE: ["DXB", "AUH"], QA: ["DOH"], TR: ["IST"], EG: ["CAI", "SSH"], MA: ["CMN"], TN: ["TUN"],
  US: ["JFK", "EWR", "BOS", "MIA", "ORD", "LAX", "SFO"], CA: ["YYZ", "YUL", "YVR"], MX: ["MEX", "CUN"], CU: ["HAV"], DO: ["PUJ", "SDQ"], CR: ["SJO"], PA: ["PTY"], CO: ["BOG"], EC: ["UIO"], PE: ["LIM"], BR: ["GRU", "GIG"], AR: ["EZE"], CL: ["SCL"],
  KE: ["NBO"], TZ: ["ZNZ", "JRO"], ET: ["ADD"], ZA: ["JNB", "CPT"], NA: ["WDH"], ZW: ["VFA"], MU: ["MRU"], SC: ["SEZ"], MG: ["TNR"], CV: ["SID", "BVC"], SN: ["DSS"], AU: ["SYD", "MEL"], NZ: ["AKL"], PF: ["PPT"],
};
/** Dell'Europa l'elenco non comprende le low cost: meglio non rispondere a metà. Istanbul e il resto della Turchia sì. */
const EUROPE = new Set("AMS ARN ATH BCN BER BRU BUD CDG CPH DUB EDI FRA GVA HEL KEF LCY LGW LHR LIS LUX LYS MAD MAN MLA MRS MUC NCE OPO ORY OSL PRG SKG VIE WAW ZAG ZRH".split(" "));

/** Le parti della frase che nominano un luogo di arrivo. */
function destination(question: string, said: string): { airports: string[]; country: boolean; code?: string } | null {
  let best: { key: string; codes: string[] } | null = null;
  const look = (key: string, codes: string[]) => {
    if (key.length >= 3 && ` ${said} `.includes(` ${key} `) && (!best || key.length > best.key.length)) best = { key, codes };
  };
  for (const [name, codes] of Object.entries(CITIES)) look(name, codes);
  for (const [code, a] of AIRPORTS) if (!ITALIAN.has(code) && code !== "CIA") for (const name of new Set([norm(a.it), norm(a.en)])) look(name, [code]);
  const city = best as { key: string; codes: string[] } | null;
  if (city) return city.codes.length && !EUROPE.has(city.codes[0]) ? { airports: city.codes, country: false, code: findPlace(AIRPORTS.get(city.codes[0])!.it)?.code } : null;
  // le città italiane non sono la meta: si tolgono prima di cercare il Paese; «Qatar» accanto ad «Airways» è la compagnia
  const cleaned = question.replace(/\b(?:qatar|thai|singapore|malaysia|kenya|vietnam|oman|china|japan|korean?) (?:airways|airlines|air|eastern)\b/gi, " ").replace(new RegExp(`\\b(?:${Object.keys(ITALY).join("|")})\\b`, "gi"), " ");
  const place = findPlace(cleaned);
  const codes = place && COUNTRY_AIRPORTS[place.code];
  return codes ? { airports: codes, country: true, code: place.code } : null;
}

// ——— Le soluzioni ———
export type OneStop = { airline: string; hub: string; first: string[]; from: string; seasonal: boolean; since: string | null; detour: number };
/** Oltre questo il giro è troppo lungo per consigliarlo (Roma – Doha – New York sarebbe più del doppio). */
const MAX_DETOUR = 1.4;
/** Scali che non si propongono da soli: servono controlli e autorizzazioni in più. */
const NO_HUB = new Set(["TLV"]);
/** Voli con uno scalo: la stessa compagnia per tutto il viaggio, oppure due della stessa alleanza. Mai altro. */
export function oneStops(from: string[], to: string): OneStop[] {
  const found = new Map<string, OneStop>();
  for (const second of BY_AIRPORT.get(to) ?? []) {
    const hub = other(second, to);
    if (from.includes(hub) || NO_HUB.has(hub)) continue;
    for (const start of from) {
      const detour = (km(start, hub) + km(hub, to)) / km(start, to);
      if (detour > MAX_DETOUR) continue;
      for (const first of BY_AIRPORT.get(start) ?? []) {
        if (other(first, start) !== hub) continue;
        const ally = AIRLINES[second.airline].ally;
        if (first.airline !== second.airline && (!ally || AIRLINES[first.airline].ally !== ally)) continue;
        const key = `${second.airline} ${hub}`;
        const old = found.get(key);
        const since = [first.from, second.from].filter(Boolean).sort().at(-1) ?? null;
        const seasonal = first.seasonal || second.seasonal;
        if (!old) found.set(key, { airline: second.airline, hub, first: [first.airline], from: start, seasonal, since, detour });
        else {
          // se il primo volo lo fa la compagnia stessa, basta lei; e un volo tutto l'anno vale più di uno stagionale
          if (first.airline === second.airline && !old.first.includes(first.airline)) Object.assign(old, { first: [first.airline], from: start, seasonal, since });
          else if (!old.first.includes(second.airline) && !old.first.includes(first.airline)) old.first.push(first.airline);
          if (old.seasonal && !seasonal && !since) Object.assign(old, { seasonal, since, from: start });
        }
      }
    }
  }
  return [...found.values()].sort((a, b) => Number(b.first.includes(b.airline)) - Number(a.first.includes(a.airline)) || Number(a.seasonal) - Number(b.seasonal) || a.detour - b.detour);
}

export const directs = (from: string[], to: string) =>
  (BY_AIRPORT.get(to) ?? []).filter((leg) => from.includes(other(leg, to))).sort((a, b) => Number(a.seasonal) - Number(b.seasonal) || Number(!AIRLINES[a.airline].ally) - Number(!AIRLINES[b.airline].ally));

const T = {
  it: {
    head: (from: string, to: string) => `Da ${from} a ${to}`,
    direct: "Senza scalo",
    noDirect: "Senza scalo: nell'elenco non risulta nessuna compagnia.",
    one: "Con uno scalo, sempre nella stessa alleanza:",
    none: "Con uno scalo nella stessa alleanza non trovo una soluzione nell'elenco: guarda su Google Voli.",
    alone: "Fuori dalle alleanze (tutto il viaggio con la stessa compagnia)",
    via: "via", or: "o", and: "e", first: "primo volo", seasonal: "solo in alcune stagioni", since: "dal", more: (n: number) => (n === 1 ? "e un'altra" : `e altre ${n}`),
    rule: "Combino solo voli della stessa compagnia o della stessa alleanza. Chiedi un biglietto unico, con il bagaglio spedito fino a destinazione: con due biglietti separati, se si perde la coincidenza il secondo volo è a carico del cliente.",
    checked: `Tratte controllate a ${ROUTES_CHECKED.it}, l'elenco può non essere completo. Giorni, orari e prezzi vanno verificati.`,
    askFrom: "Parto da Roma e Milano: se il cliente parte da un'altra città, scrivimela.",
    noList: "Per questa città non ho l'elenco delle tratte: ecco le soluzioni da Roma e Milano.",
    cities: "Per gli scali scrivimi la città di arrivo, per esempio «voli da Napoli per",
    google: "Orari e prezzi su Google Voli",
    notWith: (who: string) => `Con ${who} non trovo un collegamento in questo elenco. Ecco le altre soluzioni.`,
    in: (a: string, ally: string) => `${a} fa parte di ${ally}.`,
    out: (a: string) => `${a} non fa parte di nessuna delle tre alleanze.`,
    yes: (names: string, ally: string) => `Sì: ${names} sono nella stessa alleanza, ${ally}, quindi si possono combinare. Chiedi comunque un biglietto unico e controlla che il bagaglio arrivi fino a destinazione.`,
    no: (names: string) => `No, ${names} non sono nella stessa alleanza: non le combinerei. Fanno eccezione gli accordi diretti tra due compagnie: valgono solo se il sistema di prenotazione propone un biglietto unico.`,
    members: "Fanno parte di", three: "Le tre alleanze, controllate il 31 dicembre 2026:", flies: (a: string) => `${a} dall'Italia, voli senza scalo:`,
    cabin: "In cabina", free: "borsa piccola gratis", paid: "Il trolley", isPaid: "si paga a parte o con una tariffa superiore", under: "borsa sotto il sedile", noKg: "peso non indicato dalla compagnia", both: "in tutto", hold: "In stiva",
    depends: "In stiva: dipende dalla tariffa. Le più basse spesso non comprendono la valigia e a volte nemmeno il trolley: fa fede il biglietto.",
    bagRule: `Misure in centimetri, controllate il ${BAGS_CHECKED.it}. Valgono le regole scritte sul biglietto; se il viaggio usa più compagnie, chiedi quale regola si applica.`,
    aliDate: "Controllato il 31 dicembre 2026.",
  },
  en: {
    head: (from: string, to: string) => `From ${from} to ${to}`,
    direct: "Nonstop",
    noDirect: "Nonstop: no airline in the list.",
    one: "With one stop, always within the same alliance:",
    none: "I can't find a one-stop option within one alliance in the list: check Google Flights.",
    alone: "Outside the alliances (the whole trip on the same airline)",
    via: "via", or: "or", and: "and", first: "first flight", seasonal: "seasonal", since: "from", more: (n: number) => `and ${n} more`,
    rule: "I only combine flights on the same airline or in the same alliance. Ask for a single ticket, with bags checked through to the destination: on two separate tickets, a missed connection means the client pays for the second flight again.",
    checked: `Routes checked in ${ROUTES_CHECKED.en}; the list may be incomplete. Days, times and fares need checking.`,
    askFrom: "I started from Rome and Milan: if the client leaves from another city, tell me which one.",
    noList: "I have no route list for this city: here are the options from Rome and Milan.",
    cities: "For connections, tell me the arrival city, for example “flights from Naples to",
    google: "Times and fares on Google Flights",
    notWith: (who: string) => `I can't find a connection with ${who} in this list. Here are the other options.`,
    in: (a: string, ally: string) => `${a} is a member of ${ally}.`,
    out: (a: string) => `${a} is not a member of any of the three alliances.`,
    yes: (names: string, ally: string) => `Yes: ${names} are in the same alliance, ${ally}, so they can be combined. Still ask for a single ticket and check that bags go through to the destination.`,
    no: (names: string) => `No, ${names} are not in the same alliance: I wouldn't combine them. The exception is a direct agreement between two airlines, which only counts if the booking system offers a single ticket.`,
    members: "Members of", three: "The three alliances, checked on 31 December 2026:", flies: (a: string) => `${a} from Italy, nonstop flights:`,
    cabin: "Cabin", free: "small bag free", paid: "The cabin case", isPaid: "costs extra or comes with a higher fare", under: "bag under the seat", noKg: "weight not stated by the airline", both: "in total", hold: "Checked",
    depends: "Checked: it depends on the fare. The lowest ones often don't include a checked bag and sometimes not even a cabin case: the ticket is what counts.",
    bagRule: `Sizes in centimetres, checked on ${BAGS_CHECKED.en}. The rules on the ticket apply; if the trip uses more than one airline, ask which rule applies.`,
    aliDate: "Checked on 31 December 2026.",
  },
};
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const listed = (items: string[], word: string) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${word} ${items.at(-1)}`);
const day = (iso: string, lang: Lang) => `${Number(iso.slice(8, 10))} ${(lang === "en" ? MONTHS_EN : MONTHS_LONG)[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

function routeAnswer(question: string, said: string, lang: Lang, today: string): { text: string; rows: ListRow[] } | null {
  const t = T[lang];
  const goal = destination(question, said);
  if (!goal) return null;
  const name = (code: string) => AIRPORTS.get(code)![lang];
  const start = Object.keys(ITALY).sort((a, b) => b.length - a.length).find((city) => ` ${said} `.includes(` ${city} `));
  // «dalla Spagna», «da Londra»: si parte da un posto che non conosciamo
  if (!start && !NO_LIST.test(said) && /\b(?:da|dal|dalla|dall|dagli|from) (?!italia|italy|qui|noi|sol|un|consigl|propo|usare|prend|scegl|dove)[a-z]{3}/.test(said)) return null;
  const notes = (seasonal: boolean, since: string | null) => [seasonal ? t.seasonal : "", since && since > today ? `${t.since} ${day(since, lang)}` : ""].filter(Boolean).join(", ");
  const wrap = (text: string) => (text ? ` (${text})` : "");
  const origins = start ? [ITALY[start]] : [["FCO"], ["MXP", "LIN"]];
  const cityName = (codes: string[]) => (codes.length > 1 || codes[0] === "MXP" ? (codes.length > 1 ? (lang === "en" ? "Milan" : "Milano") : name(codes[0])) : codes[0] === "FCO" ? (lang === "en" ? "Rome" : "Roma") : name(codes[0]));
  // un Paese con molte porte d'ingresso (Stati Uniti): si dicono i voli diretti e si chiede la città
  const many = goal.country && goal.airports.length > 3;
  const wanted = airlinesIn(said);
  const ally = (["star", "sky", "one"] as Alliance[]).find((a) => ({ star: /star ?alliance/, sky: /sky ?tea/, one: /one ?world/ })[a].test(said));
  const fits = (code: string) => (!wanted.length || wanted.includes(code)) && (!ally || AIRLINES[code].ally === ally);

  const blocks: string[] = [];
  let missed = false;
  for (const from of origins) {
    const goals = goal.country ? goal.airports : [goal.airports.join("+")];
    for (const target of goals.slice(0, many ? 9 : goal.country && !start ? 1 : 3)) {
      const codes = target.split("+");
      const pick = <X extends { airline: string }>(list: X[], also: (x: X) => boolean = () => false) => {
        const chosen = list.filter((x) => fits(x.airline) || also(x));
        return chosen;
      };
      const allDirect = codes.flatMap((to) => directs(from, to).map((leg) => ({ ...leg, to })));
      const allStops = codes.flatMap((to) => oneStops(from, to));
      let direct = pick(allDirect);
      let stops = pick(allStops, (x) => wanted.length > 0 && x.first.some((f) => wanted.includes(f)));
      if ((wanted.length || ally) && !direct.length && !stops.length) {
        missed = true;
        direct = allDirect;
        stops = allStops;
      }
      const cityTo = codes.length > 1 && codes.includes("HND") ? "Tokyo" : codes.length > 1 && codes.includes("JFK") ? "New York" : name(codes[0]);
      const lines: string[] = [];
      const airline = (code: string) => AIRLINES[code].name;
      const airports = (code: string) => (from.length > 1 ? (code === "LIN" ? "Linate" : "") : "");
      const seen = new Set<string>();
      const directNames = direct.filter((leg) => !seen.has(leg.airline) && seen.add(leg.airline)).map((leg) => {
        const a = AIRLINES[leg.airline].ally;
        return `${airline(leg.airline)}${wrap([a ? ALLIANCE_NAME[a] : "", airports(other(leg, leg.to)), notes(leg.seasonal, leg.from)].filter(Boolean).join(", "))}`;
      });
      if (many) {
        if (directNames.length) blocks.push(`• ${t.head(cityName(from), cityTo)}: ${directNames.join(", ")}`);
        continue;
      }
      lines.push(`${t.head(cityName(from), cityTo)}`, directNames.length ? `${t.direct}: ${directNames.join(", ")}.` : t.noDirect);
      // con uno scalo, divise per alleanza
      const groups: string[] = [];
      for (const group of ["star", "sky", "one", null] as (Alliance | null)[]) {
        const by = new Map<string, OneStop[]>();
        for (const stop of stops) if ((AIRLINES[stop.airline].ally ?? null) === group) by.set(stop.airline, [...(by.get(stop.airline) ?? []), stop]);
        if (!by.size) continue;
        const max = start ? 5 : 3;
        const rows = [...by].slice(0, max).map(([code, list]) => {
          const seenHub = new Set<string>();
          const parts = list.filter((x) => !seenHub.has(x.hub) && seenHub.add(x.hub)).slice(0, 3).map((x) => {
            const helper = x.first.includes(code) ? "" : `${t.first} ${listed(x.first.slice(0, 3).map(airline), t.or)}`;
            return `${name(x.hub)}${wrap([helper, x.from === "LIN" ? "Linate" : "", notes(x.seasonal, x.since)].filter(Boolean).join(", "))}`;
          });
          return `${airline(code)} ${t.via} ${listed(parts, t.or)}`;
        });
        groups.push(`• ${group ? ALLIANCE_NAME[group] : t.alone}: ${rows.join("; ")}${by.size > max ? `; ${t.more(by.size - max)}` : ""}.`);
      }
      lines.push(...(groups.length ? [t.one, ...groups] : [t.none]));
      blocks.push(lines.join("\n"));
    }
  }
  if (!blocks.length) return null;
  const top = missed ? `${t.notWith([...wanted.map((w) => AIRLINES[w].name), ...(ally ? [ALLIANCE_NAME[ally]] : [])].join(", "))}\n\n` : "";
  const place = goal.airports[0];
  const tail = [many ? `${t.cities} ${name(place)}»`.replace("»", lang === "en" ? "”." : "».") : "", start ? "" : NO_LIST.test(said) ? t.noList : t.askFrom, many ? "" : t.rule, t.checked].filter(Boolean).join("\n");
  const links = flightSearchLinks(start ? cityName(origins[0]) : "Roma", name(place), null, place);
  const text = `${top}${blocks.join(many ? "\n" : "\n\n")}\n\n${tail}`;
  // un Paese sconsigliato si apre sempre con l'avviso, come in tutte le altre risposte
  return { text: goal.code ? withSafetyWarning(text, [goal.code], lang, question) : text, rows: many ? [] : [{ label: t.google, sub: t.head(cityName(origins[0]), name(place)), href: links.google }] };
}

function bagsAnswer(said: string, lang: Lang): string | null {
  const t = T[lang];
  const blocks = airlinesIn(said).filter((code) => BAGS[code]).slice(0, 4).map((code) => {
    const b = BAGS[code];
    const kg = b.kg ? `${b.kg} kg${b.together ? ` ${t.both}` : ""}` : t.noKg;
    const lines = [AIRLINES[code].name];
    if (b.cabin) {
      const small = b.under ? `${t.under} ${b.under}${b.underKg && !b.together ? `, ${b.underKg} kg` : ""}` : "";
      lines.push(b.paid ? `• ${t.cabin}: ${t.free}, ${b.under}${b.underKg && !b.together ? `, ${b.underKg} kg` : ""}. ${t.paid} ${b.cabin}, ${kg}, ${t.isPaid}.` : `• ${t.cabin}: 1 × ${b.cabin}, ${kg}${small ? `, + ${small}` : ""}.${b.note ? ` ${b.note[lang]}` : ""}`);
    }
    lines.push(b.hold ? `• ${t.hold}: ${b.hold[lang]}` : `• ${t.depends}`);
    return lines.join("\n");
  });
  return blocks.length ? `${blocks.join("\n\n")}\n\n${t.bagRule}` : null;
}

const members = (ally: Alliance) => Object.values(AIRLINES).filter((a) => a.ally === ally).map((a) => a.name).sort((a, b) => a.localeCompare(b, "it")).join(", ");
function allianceAnswer(said: string, lang: Lang): string {
  const t = T[lang];
  const codes = airlinesIn(said);
  const named = (["star", "sky", "one"] as Alliance[]).filter((a) => ({ star: /star ?alliance/, sky: /sky ?tea/, one: /one ?world/ })[a].test(said));
  const one = (code: string) => (AIRLINES[code].ally ? t.in(AIRLINES[code].name, ALLIANCE_NAME[AIRLINES[code].ally!]) : t.out(AIRLINES[code].name));
  if (codes.length >= 2) {
    const allies = new Set(codes.map((c) => AIRLINES[c].ally ?? c));
    const names = listed(codes.map((c) => AIRLINES[c].name), t.and);
    const same = allies.size === 1 ? AIRLINES[codes[0]].ally : undefined;
    return [same ? t.yes(names, ALLIANCE_NAME[same]) : t.no(names), ...(same ? [] : codes.map((c) => `• ${one(c)}`)), t.aliDate].join("\n");
  }
  if (codes.length) return `${one(codes[0])}${AIRLINES[codes[0]].ally ? `\n${t.members} ${ALLIANCE_NAME[AIRLINES[codes[0]].ally!]}: ${members(AIRLINES[codes[0]].ally!)}.` : ""}\n${t.aliDate}`;
  if (named.length) return `${named.map((a) => `${t.members} ${ALLIANCE_NAME[a]}: ${members(a)}.`).join("\n\n")}\n${t.aliDate}`;
  return `${t.three}\n${(["star", "sky", "one"] as Alliance[]).map((a) => `• ${ALLIANCE_NAME[a]}: ${members(a)}.`).join("\n")}\n${t.rule}`;
}

function networkAnswer(said: string, lang: Lang, today: string): string | null {
  const t = T[lang];
  const code = airlinesIn(said)[0];
  const by = new Map<string, string[]>();
  for (const leg of LEGS) {
    if (leg.airline !== code) continue;
    const home = ITALIAN.has(leg.a) ? leg.a : ITALIAN.has(leg.b) ? leg.b : null;
    if (!home || (ITALIAN.has(leg.a) && ITALIAN.has(leg.b))) continue;
    const note = [leg.seasonal ? t.seasonal : "", leg.from && leg.from > today ? `${t.since} ${day(leg.from, lang)}` : ""].filter(Boolean).join(", ");
    by.set(home, [...(by.get(home) ?? []), `${AIRPORTS.get(other(leg, home))![lang]}${note ? ` (${note})` : ""}`]);
  }
  if (!by.size) return null;
  const lines = [...by].sort((a, b) => b[1].length - a[1].length).map(([home, to]) => `• ${AIRPORTS.get(home)![lang]}: ${to.sort((a, b) => a.localeCompare(b, lang)).join(", ")}`);
  return `${t.flies(AIRLINES[code].name)}\n${lines.join("\n")}\n\n${t.checked}`;
}

/** La risposta sui voli, o null se non è una domanda a cui si può rispondere da qui (e allora la barra fa come sempre). */
export function flightAnswer(question: string, lang: Lang, today: string, ask: FlightAsk | null = flightAsk(norm(question))): { text: string; rows?: ListRow[] } | null {
  const said = norm(question);
  if (ask === "route") return routeAnswer(question, said, lang, today);
  const text = ask === "bags" ? bagsAnswer(said, lang) : ask === "alliance" ? allianceAnswer(said, lang) : ask === "network" ? networkAnswer(said, lang, today) : null;
  return text ? { text } : null;
}
