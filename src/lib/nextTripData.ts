import { librarySheet } from "@/lib/countrySheetLibrary";
import { countryNameIn, nameItOfCode } from "@/lib/geo/countryCodes";
import { localeFor, type Lang } from "@/lib/i18n";
import { makeT } from "@/lib/i18n/texts";
import { NEXT_TRIP_TEXTS } from "@/components/nextTrip.texts";
import { photoSrc } from "@/lib/photoSrc";
import { TRAVEL_FACTS } from "@/data/travelFacts";
import { TRAVEL_FACTS_EN } from "@/data/en/travelFacts";
import { TRAVEL_MOODS, type Mood } from "@/data/travelMoods";

// Dati per «Il tuo prossimo viaggio»: la scheda completa di una meta e la versione leggera per l'esploratore e il gioco

export type NextTripIdea = {
  code: string;
  name: string;
  because: string | null;
  tagline: string;
  photos: { src: string; title: string; credit: string }[];
  facts: string[];
  food: string[];
  experiences: string[];
  bestPeriod: string;
  flight: string;
  season: { now: boolean; text: string } | null;
  itinerary: { title: string; days: number; route: string; description: string };
  // titolo della richiesta di preventivo: lo legge l'agenzia, resta in italiano
  quoteTitle: string;
};

export type DestinationLite = {
  code: string;
  name: string;
  tagline: string;
  photos: string[];
  fact: string | null;
  moods: Mood[];
  seasonNow: boolean;
};

function seasonHint(seasons: string[], month: number, lang: Lang): { now: boolean; text: string } | null {
  const good = Array.from({ length: 12 }, (_, i) => seasons.some((s) => s[i] === "O"));
  if (!good.some(Boolean)) return null;
  const t = makeT(NEXT_TRIP_TEXTS, lang);
  if (good[month]) return { now: true, text: t("seasonNow") };
  for (let i = 1; i < 12; i++) {
    const m = (month + i) % 12;
    if (good[m]) return { now: false, text: t("seasonFrom", { month: new Date(2026, m, 15).toLocaleDateString(localeFor(lang), { month: "long" }) }) };
  }
  return null;
}

// Le mete che si possono proporre: con atmosfere, itinerari pronti e almeno due foto
export function destinationPool(): string[] {
  return Object.keys(TRAVEL_MOODS).filter((c) => {
    const s = librarySheet(c);
    return Boolean(s?.content.itineraries?.length) && (s?.photos.length ?? 0) >= 2;
  });
}

const cleanCredit = (c: string) => c.replace(/\[\S+\s+([^\]]+)\]/g, "$1").trim();

const factsOf = (code: string, lang: Lang) => (lang === "en" ? TRAVEL_FACTS_EN : TRAVEL_FACTS)[code] ?? [];

export function destinationDetail(code: string, because: string | null = null, lang: Lang = "it"): NextTripIdea | null {
  const sheet = librarySheet(code, lang);
  const first = sheet?.content.itineraries?.[0];
  const firstIt = librarySheet(code)?.content.itineraries?.[0];
  if (!sheet || !first || !firstIt) return null;
  const { content, photos } = sheet;
  return {
    code,
    name: countryNameIn(code, lang),
    because: because ? countryNameIn(because, lang) : null,
    tagline: content.tagline,
    photos: photos.slice(0, 4).map((p) => ({ src: photoSrc(p.url), title: p.title, credit: cleanCredit(p.credit) })),
    facts: factsOf(code, lang),
    food: (content.food ?? []).slice(0, 4),
    experiences: (content.experiences ?? []).slice(0, 5).map((e) => e.name),
    bestPeriod: content.facts.bestPeriod,
    flight: content.facts.flight,
    season: seasonHint((content.areas ?? []).map((a) => a.seasons), new Date().getMonth(), lang),
    itinerary: { title: first.title, days: first.days, route: first.route, description: first.description },
    quoteTitle: `${nameItOfCode(code)}: ${firstIt.title} (${firstIt.days} giorni)`,
  };
}

export function destinationLite(code: string, lang: Lang = "it"): DestinationLite | null {
  const sheet = librarySheet(code, lang);
  if (!sheet) return null;
  const month = new Date().getMonth();
  return {
    code,
    name: countryNameIn(code, lang),
    tagline: sheet.content.tagline,
    photos: sheet.photos.slice(0, 3).map((p) => photoSrc(p.url, 500)),
    fact: factsOf(code, lang)[0] ?? null,
    moods: TRAVEL_MOODS[code] ?? [],
    seasonNow: Boolean(seasonHint((sheet.content.areas ?? []).map((a) => a.seasons), month, lang)?.now),
  };
}
