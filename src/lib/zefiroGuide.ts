// Zefiro come guida: racconta un luogo o elenca cosa vedere in una città, con quello che c'è già nelle schede paese
// e negli itinerari della libreria. Nessuna AI: se il luogo non è nelle schede, si passa oltre.

import { LIBRARY_CODES, librarySheet } from "@/lib/countrySheetLibrary";
import { ITALY_REGIONS } from "@/lib/italyLibrary";
import { ITALY_REGIONS_EN } from "@/data/en/italia";
import type { LibraryItinerary } from "@/lib/libraryItinerary";
import { keywords, normalize } from "@/lib/zefiroText";

type Lang = "it" | "en";
type Entry = { name: string; text: string; kind: "place" | "area" | "experience" };
type City = { name: string; todo: { title: string; note: string }[] };
type Area = { name: string; seasons: string; seasonNote: string };
type CountryIndex = { entries: Map<string, Entry[]>; cities: Map<string, City>; areas: Map<string, Area> };

const CACHE = new Map<string, CountryIndex>();

// Parole che da sole non indicano un luogo preciso
const GENERIC = new Set(
  "nord sud est ovest centro costa interno mare laghi isole montagne montagna deserto spiaggia spiagge natura cultura citta capitale reale nazionale grande vecchio nuovo vecchia nuova santuario tempio museo castello palazzo parco mercato safari trekking crociera snorkeling immersioni north south east west centre coast inland islands lakes mountains desert beach beaches city capital royal national great temple museum castle palace park market cruise diving hiking"
    .split(" "),
);
// «Monte Fuji» si trova anche scrivendo solo «Fuji»
const HEAD = /^(monte|lago|tempio|santuario|castello|palazzo|cascate|vulcano|mount|lake|temple|castle|palace|falls) (di |del |della |dell'|d'|of )?/;
const SKIP_TODO = /^(rientro|partenza|arrivo|trasfer|tempo libero|giornata libera|giornata di riposo|mattina libera|pomeriggio libero|ultima giornata|ultimo |ultime |return|departure|arrival|free |day at leisure|last |rest day|transfer)|hotel|valigi|luggage|suitcase|(giornata|pomeriggio|mattina) liber[ao]|free (day|time|afternoon|morning)/i;

function keysOf(name: string): string[] {
  const inside = (name.match(/\(([^)]+)\)/)?.[1] ?? "").split(/,|\/| e | and /);
  const main = name.replace(/\([^)]*\)/g, " ");
  // «Tokyo e dintorni» si trova con «Tokyo»
  const parts = [main, ...main.split(/,|\/| – /), ...inside].map((p) => p.replace(/ (e dintorni|and surroundings|and around)\s*$/i, ""));
  const keys = new Set<string>();
  for (const p of parts) {
    const k = normalize(p).replace(/^(il|lo|la|i|gli|le|l'|the) ?/, "");
    if (k.length < 3 || GENERIC.has(k)) continue;
    keys.add(k);
    const tail = k.replace(HEAD, "");
    if (tail !== k && tail.length >= 4 && !tail.includes(" ") && !GENERIC.has(tail)) keys.add(tail);
  }
  return [...keys];
}

function indexOf(code: string, lang: Lang): CountryIndex | null {
  const id = `${code}-${lang}`;
  const hit = CACHE.get(id);
  if (hit) return hit;
  const sheet = librarySheet(code, lang)?.content;
  if (!sheet) return null;
  const entries = new Map<string, Entry[]>();
  const add = (entry: Entry) => {
    for (const key of keysOf(entry.name)) {
      const list = entries.get(key) ?? [];
      if (!list.some((x) => x.text === entry.text)) entries.set(key, [...list, entry]);
    }
  };
  for (const p of sheet.places) add({ name: p.name, text: p.description, kind: "place" });
  for (const a of sheet.areas ?? []) add({ name: a.name, text: a.description, kind: "area" });
  for (const x of sheet.experiences ?? []) add({ name: x.name, text: x.description, kind: "experience" });

  // L'Italia ha anche la sua libreria: 20 regioni con zone e luoghi
  if (code === "IT") {
    for (const region of Object.values(lang === "en" ? ITALY_REGIONS_EN : ITALY_REGIONS)) {
      add({ name: region.name, text: region.description[0] ?? region.tagline, kind: "area" });
      for (const zone of region.zones ?? []) {
        add({ name: zone.name, text: zone.description[0] ?? zone.tagline, kind: "area" });
        for (const p of zone.highlights ?? []) add({ name: p.name, text: p.description, kind: "place" });
      }
      for (const p of region.places ?? []) add({ name: p.name, text: p.description, kind: "place" });
    }
  }

  const areas = new Map<string, Area>();
  for (const a of sheet.areas ?? []) for (const key of keysOf(a.name)) if (!areas.has(key)) areas.set(key, a);

  // Le città: cosa si fa in ognuna secondo gli itinerari della libreria (righe «tipo|titolo|nota|luogo»)
  const cities = new Map<string, City>();
  for (const it of (sheet.itineraries ?? []) as LibraryItinerary[]) {
    for (const day of it.plan ?? []) {
      for (const row of day.a) {
        const [type, title = "", note = "", where = ""] = row.split("|");
        const key = normalize(where);
        if (type !== "attivita" || key.length < 3 || GENERIC.has(key) || !title || SKIP_TODO.test(title)) continue;
        const city = cities.get(key) ?? { name: where, todo: [] };
        const words = new Set(keywords(title));
        const known = city.todo.some((t) => {
          const other = keywords(t.title);
          const common = other.filter((w) => words.has(w)).length;
          return common > 0 && common >= Math.min(words.size, other.length) / 2;
        });
        if (!known) city.todo.push({ title, note });
        cities.set(key, city);
      }
    }
  }
  const built = { entries, cities, areas };
  CACHE.set(id, built);
  return built;
}

// Il nome più lungo della mappa che compare nella domanda come parole intere
function longestKey(q: string, keys: Iterable<string>): string | null {
  let best: string | null = null;
  for (const key of keys) if ((!best || key.length > best.length) && ` ${q.replace(/'/g, "' ")} `.replace(/' /g, " ' ").includes(` ${key.replace(/'/g, " ' ")} `)) best = key;
  return best;
}

const ABOUT = /\b(parlami|parlaci|parla|raccont\w*|dimmi (qualcosa|di|del\w*|su\w*)|cos'e|cosa e|cos e|com'e|descriv\w*|informazioni|info|vale la pena|merita|storia|perche e famos\w*|tell me|what is|what's|about|worth|describe|history|famous)\b/;
const TODO = /\b(cosa (c'e da |ce da |posso |possiamo |si puo |mi consigli\w* di |consigli\w* di )?(fare|vedere|visitare)|da (vedere|visitare|fare|non perdere)|visitare|what (to|can (i|we)) (see|do|visit)|things to (see|do)|must see|places to visit|highlights)\b/;

// Domande sul viaggio di chi scrive o su servizi precisi: non bastano le schede
const NOT_A_PLACE = /\b(hotel|albergo|alloggio|camera|volo|voli|treno|transfer|guida|ristorant\w*|quanto costa|prezz\w*|bigliett\w*|orari\w*|distanza|quanto dista|quanto tempo|come (arriv\w*|si arriva|raggiung\w*)|room|flight|train|price|tickets?|how (much|far|long|do)|restaurants?|opening)\b/;

const W = {
  it: { todo: (c: string) => `Cosa vedere e fare ${/^a/i.test(c) ? "ad" : "a"} ${c}` },
  en: { todo: (c: string) => `What to see and do in ${c}` },
};

export type GuideAnswer = { answer: string; topic: "consigli" };

// «Cosa vedere a Kyoto?», «Parlami di Fushimi Inari», «Vale la pena Nara?»
export function answerAboutPlace(question: string, codes: string[], lang: Lang = "it"): GuideAnswer | null {
  const q = normalize(question);
  if (!q || q.length > 160 || NOT_A_PLACE.test(q)) return null;
  const about = ABOUT.test(q);
  const todo = TODO.test(q);
  for (const code of codes.slice(0, 4)) {
    const idx = indexOf(code, lang);
    if (!idx) continue;
    const cityKey = longestKey(q, idx.cities.keys());
    const entryKey = longestKey(q, idx.entries.keys());
    const key = [cityKey, entryKey].filter((k): k is string => !!k).sort((a, b) => b.length - a.length)[0];
    if (!key) continue;
    // solo il nome del luogo («Fushimi Inari?») vale come «parlamene»
    const rest = keywords(q).filter((w) => !keywords(key).includes(w));
    if (!about && !todo && rest.length > 0) continue;

    const entries = (entryKey === key ? idx.entries.get(key) : undefined) ?? [];
    const city = cityKey === key ? idx.cities.get(key) : undefined;
    const lines: string[] = [];
    if (!todo || !city || city.todo.length < 2) for (const e of entries.slice(0, 2)) lines.push(`${e.name}: ${e.text}`);
    if (city && city.todo.length >= 2) {
      const list = city.todo.slice(0, 8).map((t) => `• ${t.title}${t.note ? `: ${t.note}` : ""}`).join("\n");
      lines.push(`${W[lang].todo(city.name)}:\n${list}`);
    }
    if (lines.length === 0 && city?.todo.length === 1) lines.push(`${city.name}: ${city.todo[0].title}${city.todo[0].note ? `. ${city.todo[0].note}` : ""}`);
    if (lines.length) return { answer: lines.join("\n\n"), topic: "consigli" };
  }
  return null;
}

// In quale paese è la città o il luogo della domanda («Cosa vedere a Kyoto?» → JP). Se il nome è in più paesi
// (Bangkok è una tappa anche negli itinerari della Cambogia) vale HOME, poi il paese che ne parla almeno il doppio; se no, nessuno.
const HOME: Record<string, string> = Object.fromEntries(
  Object.entries({
    IS: "circolo d'oro,golden circle,blue lagoon", NO: "oslo", NL: "amsterdam", IT: "catania,modica,sanremo,san leo", HR: "dubrovnik", MC: "monaco",
    BE: "bruxelles,brussels", CH: "zurigo,zurich", LT: "vilnius,siauliai", LV: "rundale", EE: "parnu", AL: "tirana", MK: "matka", AM: "sevan",
    JO: "amman", TZ: "ngorongoro,serengeti,zanzibar", MG: "nosy be", SN: "dakar,sine saloum,joal fadiouth", ET: "addis abeba,addis ababa",
    ZA: "kruger", MZ: "maputo", BJ: "cotonou", SL: "freetown", ZM: "south luangwa", SA: "riad,riyadh",
    TH: "bangkok,krabi", KH: "angkor", ID: "bali,uluwatu", NP: "kathmandu", PH: "el nido", MY: "kuala lumpur,kuching", UZ: "samarcanda,samarkand", KG: "issyk kul,bishkek",
    US: "los angeles,miami", MX: "tulum,bacalar", CU: "trinidad", CR: "monteverde", PE: "cusco", AR: "el calafate,el chalten", BR: "pantanal",
    GT: "antigua,citta del guatemala,guatemala city", SR: "paramaribo,brownsberg", CW: "curacao",
    AU: "sydney,uluru,daintree,brisbane", NZ: "auckland,waitomo,rotorua,matamata,queenstown,wanaka", PF: "bora bora", ES: "granada",
  }).flatMap(([code, names]) => names.split(",").map((name) => [name, code])),
);
let WHERE: Map<string, string | null> | null = null;
export function countryOfPlace(question: string): { code: string; key: string } | null {
  if (!WHERE) {
    const weights = new Map<string, Map<string, number>>();
    for (const code of LIBRARY_CODES) {
      for (const lang of ["it", "en"] as const) {
        const idx = indexOf(code, lang);
        if (!idx) continue;
        const add = (key: string, weight: number) => {
          if (key.length < 4 || weight === 0) return;
          const by = weights.get(key) ?? new Map<string, number>();
          by.set(code, (by.get(code) ?? 0) + weight);
          weights.set(key, by);
        };
        for (const [key, city] of idx.cities) add(key, city.todo.length);
        for (const [key, list] of idx.entries) add(key, list.filter((e) => e.kind === "place").length);
      }
    }
    WHERE = new Map([...weights].map(([key, by]) => {
      const [first, second] = [...by].sort((a, b) => b[1] - a[1]);
      return [key, HOME[key] ?? (!second || first[1] >= second[1] * 2 ? first[0] : null)];
    }));
  }
  const key = longestKey(normalize(question), WHERE.keys());
  const code = key && WHERE.get(key);
  return code ? { code, key } : null;
}

// Il periodo giusto per una zona precisa: «Quando andare a Phuket?»
export function seasonOfPlace(question: string, codes: string[], lang: Lang = "it"): string | null {
  const q = normalize(question);
  for (const code of codes.slice(0, 4)) {
    const idx = indexOf(code, lang);
    const key = idx && longestKey(q, idx.areas.keys());
    if (!idx || !key) continue;
    const area = idx.areas.get(key)!;
    return `${area.name}: ${area.seasonNote}`;
  }
  return null;
}
