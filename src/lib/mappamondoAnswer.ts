// «Chiedi al Mappamondo»: risposte per l'agenzia dalle schede paese e dalle guide della libreria,
// senza AI. Riconosce il paese (o una zona, es. «Zanzibar» → Tanzania) e l'argomento della domanda.

import { LIBRARY_CODES, librarySheet } from "@/lib/countrySheetLibrary";
import { MONTHS_LONG } from "@/lib/countrySheetShared";
import { countryOfPlace } from "@/lib/zefiroGuide";
import { answerFromCountries, bestMatch, normalize, withSafetyWarning, type FaqItem } from "@/lib/zefiroLocal";

const itNames = new Intl.DisplayNames(["it"], { type: "region" });
const enNames = new Intl.DisplayNames(["en"], { type: "region" });

type Hit = { code: string; area?: string };
let INDEX: { key: string; hit: Hit }[] | null = null;

// Nomi da riconoscere: paesi in italiano e inglese, alcuni nomi comuni, zone delle guide
function index() {
  if (INDEX) return INDEX;
  const list: { key: string; hit: Hit }[] = [];
  const add = (name: string | undefined, hit: Hit) => {
    const key = normalize(name ?? "");
    if (key.length >= 4 && !list.some((x) => x.key === key)) list.push({ key, hit });
  };
  const ALIASES: Record<string, string[]> = {
    US: ["america", "usa", "stati uniti", "chicago", "orlando"],
    GB: ["inghilterra", "scozia", "londra", "regno unito"],
    AE: ["dubai", "abu dhabi", "emirati"],
    NL: ["olanda"],
    CZ: ["praga", "repubblica ceca"],
    // città che la libreria nomina solo di passaggio, o sotto il paese vicino (Barcellona è la porta di Andorra)
    FR: ["nizza", "marsiglia", "lione", "bordeaux", "strasburgo", "disneyland paris", "nice", "marseille", "lyon", "strasbourg"],
    DE: ["monaco di baviera", "colonia", "munich", "cologne"],
    NO: ["lofoten"],
    EG: ["sharm", "sharm el sheikh"],
    KE: ["nairobi"],
    CU: ["avana", "l avana", "havana"],
    BR: ["san paolo", "sao paulo"],
    VN: ["ho chi minh", "saigon"],
    ID: ["lombok"],
    IN: ["mumbai", "rajasthan", "kerala"],
    MY: ["borneo"],
    KR: ["corea", "seul"],
    IT: ["palermo", "cagliari", "sicilia", "sardegna", "napoli", "torino", "bologna", "matera", "capri", "ischia", "verona", "lecce", "genova", "trieste", "naples", "turin", "genoa"],
    MV: ["maldive"],
    PF: ["polinesia", "tahiti", "bora bora"],
    TZ: ["zanzibar"],
    ES: ["baleari", "canarie", "ibiza", "maiorca", "tenerife", "barcellona", "barcelona", "valencia"],
    PT: ["madeira", "azzorre"],
    GR: ["santorini", "mykonos", "creta", "rodi", "karpathos", "isola greca", "isole greche", "isolette greche", "rhodes", "greek islands"],
    MU: ["mauritius"],
    DO: ["santo domingo", "punta cana"],
  };
  const GENERIC = new Set(["nord", "sud", "est", "ovest", "sud ovest", "sud est", "nord ovest", "nord est", "centro", "costa", "interno", "foreste", "montagne", "montagna", "riserve", "continente", "oriente", "mare", "altopiano", "isole", "laghi", "deserto"]);
  // Precedenza: nomi dei paesi, poi zone delle guide, poi nomi comuni
  for (const code of LIBRARY_CODES) {
    add(itNames.of(code), { code });
    add(enNames.of(code), { code });
  }
  for (const code of LIBRARY_CODES) {
    // zone con i nomi italiani e inglesi; la risposta usa poi la scheda nella lingua di chi chiede
    for (const area of [...(librarySheet(code)?.content.areas ?? []), ...(librarySheet(code, "en")?.content.areas ?? [])]) {
      // "Isole Andamane (Phuket, Krabi)": il nome principale e quelli tra parentesi
      const main = area.name.split("(")[0];
      const inside = (area.name.match(/\(([^)]+)\)/)?.[1] ?? "").split(/,| e /);
      for (const n of [main, ...inside]) if (!GENERIC.has(normalize(n))) add(n.trim(), { code, area: area.name });
    }
  }
  for (const code of LIBRARY_CODES) for (const a of ALIASES[code] ?? []) add(a, { code });
  list.sort((a, b) => b.key.length - a.key.length);
  INDEX = list;
  return list;
}

// Nomi di posti che in italiano sono anche parole di tutti i giorni: «che pubblico oggi» non è San Marino, «si è fatto male» non è Malé
const NEVER = new Set(["isola", "pubblico", "sole", "luna", "alta", "vino", "bianco", "vulcani", "templi", "atolli", "gorilla", "gorillas", "atolls", "temples", "mountains", "coast", "north", "east", "centre", "quarter", "bird", "volcanoes", "glacier", "delta", "gracias"]);
const MAYBE = new Set(["riga", "noto", "page", "split", "como", "vulcano", "alba", "male", "salta", "cork"]);
const PORTO = / (?:li|lo|la|le|ci|mi|cosa|che|persone|clienti|gruppo|quanto|me) porto /;
/** È davvero il posto? Per i nomi dubbi serve la maiuscola dentro la frase, o «a riga», «per split». */
function isReallyAPlace(key: string, question: string, q: string): boolean {
  if (NEVER.has(key)) return false;
  if (key === "porto") return !PORTO.test(q);
  if (!MAYBE.has(key)) return true;
  const capital = key.charAt(0).toUpperCase() + key.slice(1);
  return new RegExp(`\\S\\s+${capital}(?!\\p{L})`, "u").test(question.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) || new RegExp(` (?:a|ad|da|per|visitare) ${key} `).test(q) || q.trim() === key;
}

export function findPlace(question: string): (Hit & { key?: string }) | null {
  const words = (text: string) => ` ${text.replace(/'/g, " ")} `; // «l'India» contiene «India»
  const q = words(normalize(question));
  const known = index().find(({ key }) => q.includes(words(key)) && isReallyAPlace(key, question, q));
  const found = countryOfPlace(question);
  const place = found && !isReallyAPlace(found.key, question, q) ? null : found;
  // vince il nome più lungo: «New York» non è lo York inglese
  if (known && (!place || known.key.length >= place.key.length)) return { ...known.hit, key: known.key };
  if (place) return { code: place.code, key: place.key };
  // troppo corti per l'indice
  const short = q.match(/ (hue|kos|goa|fes) /)?.[1];
  if (short) return { code: { hue: "VN", kos: "GR", goa: "IN", fes: "MA" }[short]!, key: short };
  if (/\bU\.?S\.?A\b/.test(question)) return { code: "US" }; // solo maiuscolo: «si usa» è un'altra cosa
  return null;
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthsList = (seasons: string, level: string, lang: "it" | "en") =>
  [...seasons].map((c, i) => (c.toUpperCase() === level ? (lang === "en" ? MONTHS_EN : MONTHS_LONG)[i] : null)).filter(Boolean).join(", ");

// Le frasi delle risposte, in italiano e in inglese
const W = {
  it: { great: "Mesi ottimi", avoid: "Sconsigliati", best: "periodo migliore", itins: "itinerari consigliati", days: "giorni", todo: "cosa fare", tips: "consigli per l'agente" },
  en: { great: "Best months", avoid: "Not recommended", best: "best time to go", itins: "suggested itineraries", days: "days", todo: "things to do", tips: "tips for the agent" },
};

export type MappamondoAnswer = { answer: string; source: "faq" | "paese" | "memoria"; country?: string };

// Le risposte su un paese sconsigliato, del tutto o in parte, si aprono sempre con l'avviso di sicurezza
export function answerAgencyQuestion(question: string, extra: { faqs: FaqItem[]; memory: FaqItem[] }, lang: "it" | "en" = "it"): MappamondoAnswer | null {
  const found = agencyAnswer(question, extra, lang);
  return found?.country ? { ...found, answer: withSafetyWarning(found.answer, [found.country], lang, question) } : found;
}

function agencyAnswer(question: string, extra: { faqs: FaqItem[]; memory: FaqItem[] }, lang: "it" | "en" = "it"): MappamondoAnswer | null {
  const w = W[lang];
  const faq = bestMatch(question, extra.faqs, 0.6);
  if (faq) return { answer: faq.answer, source: "faq" };

  const place = findPlace(question);
  const q = normalize(question);
  if (place) {
    const sheet = librarySheet(place.code, lang)?.content;
    const name = (lang === "en" ? enNames : itNames).of(place.code) ?? place.code;
    // Periodo per una zona precisa: dalla tabella «Quando andare»
    if (sheet && /\b(quando|periodo|stagione|mesi|clima|monsoni?|piogge|when|season|months|climate|monsoons?|rains?|weather|best time)\b/.test(q)) {
      // la zona trovata può avere il nome nell'altra lingua: si cerca per posizione
      const idxIt = librarySheet(place.code)?.content.areas?.findIndex((a) => a.name === place.area) ?? -1;
      const idxEn = librarySheet(place.code, "en")?.content.areas?.findIndex((a) => a.name === place.area) ?? -1;
      const at = idxIt >= 0 ? idxIt : idxEn;
      const area = place.area && at >= 0 ? (sheet.areas?.[at] ?? null) : null;
      if (area) {
        const best = monthsList(area.seasons, "O", lang);
        const bad = monthsList(area.seasons, "X", lang);
        return {
          answer: `${area.name} (${name}): ${area.seasonNote}${best ? `\n${w.great}: ${best}.` : ""}${bad ? `\n${w.avoid}: ${bad}.` : ""}`,
          source: "paese",
          country: place.code,
        };
      }
      if (sheet.areas?.length) {
        const lines = sheet.areas.map((a) => `• ${a.name}: ${a.seasonNote}`);
        return { answer: `${name} — ${w.best}: ${sheet.facts.bestPeriod}.\n${lines.join("\n")}`, source: "paese", country: place.code };
      }
    }
    // Documenti: per l'agenzia anche i consigli riservati
    if (sheet && /\b(document|passaport|visto|visti|esta|eta|ingresso|vaccin|passport|visa|entry)/.test(q)) {
      const tips = (sheet.agentTips ?? []).filter((t) => /visto|eta|esta|passaport|document|ingresso|vaccin|febbre gialla|autorizzazion|visa|passport|entry|yellow fever|authoris/i.test(t));
      return { answer: `${name}: ${sheet.facts.documents}${tips.length ? `\n${tips.map((t) => `• ${t}`).join("\n")}` : ""}`, source: "paese", country: place.code };
    }
    if (sheet && /\b(itinerari|itinerario|quanti giorni|tour|giro|itinerary|itineraries|how many days|route)\b/.test(q) && sheet.itineraries?.length) {
      return {
        answer: `${name} — ${w.itins}:\n${sheet.itineraries.map((i) => `• ${i.title} (${i.days} ${w.days}): ${i.route}`).join("\n")}`,
        source: "paese",
        country: place.code,
      };
    }
    if (sheet && /\b(cosa fare|esperienz|attivita|things to do|what to do|experiences?|activities)\b/.test(q) && sheet.experiences?.length) {
      return { answer: `${name} — ${w.todo}:\n${sheet.experiences.slice(0, 8).map((e) => `• ${e.name}: ${e.description}`).join("\n")}`, source: "paese", country: place.code };
    }
    if (sheet && /\b(consigli|attenzione|errori|cosa sapere|tips|advice|mistakes|what to know)\b/.test(q) && sheet.agentTips?.length) {
      return { answer: `${name} — ${w.tips}:\n${sheet.agentTips.map((t) => `• ${t}`).join("\n")}`, source: "paese", country: place.code };
    }
    const general = answerFromCountries(question, [place.code], undefined, lang);
    if (general) return { answer: general.startsWith(name) ? general : `${name}: ${general}`, source: "paese", country: place.code };
  }

  const remembered = bestMatch(question, extra.memory, 0.75);
  if (remembered) return { answer: remembered.answer, source: "memoria" };
  return null;
}

// Parole che indicano una domanda sul lavoro dell'agenzia (clienti, viaggi, incassi), non sul paese
const OWN_WORK = /\b(chi|who|client\w*|viaggi|viaggio (di|del|della|dei)|leav(e|es|ing)|depart\w*|preventiv\w*|fattur\w*|incass\w*|guadagn\w*|pagament\w*|part(e|ono|iti|iranno)|vendut\w*|fornitor\w*|passegger\w*|abbiamo|nostr\w*|mi[ao]|miei|mie|quotes?|invoices?|customers?|trips|suppliers?|our|my)\b/;

// Per la barra di Zefiro: risponde solo se la domanda nomina un paese o un luogo e non parla del lavoro dell'agenzia
export function countryAnswer(question: string, lang: "it" | "en" = "it"): string | null {
  if (OWN_WORK.test(normalize(question))) return null;
  return answerAgencyQuestion(question, { faqs: [], memory: [] }, lang)?.answer ?? null;
}
