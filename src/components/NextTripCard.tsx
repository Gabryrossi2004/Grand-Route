import { librarySheet } from "@/lib/countrySheetLibrary";
import { suggestNextWithReason } from "@/lib/nextTrip";
import { destinationDetail, destinationLite, destinationPool, type DestinationLite, type NextTripIdea } from "@/lib/nextTripData";
import { getLang } from "@/lib/i18n/server";
import NextTripShowcase from "@/components/NextTripShowcase";

// «Il tuo prossimo viaggio»: le idee scelte in base ai paesi già visitati (senza AI) e un
// esploratore di tutte le mete con filtri, «Sorprendimi», sogni salvati e il gioco «Indovina la meta».
export default async function NextTripCard({ visited }: { visited: string[] }) {
  const lang = await getLang();
  const pool = destinationPool();
  const picks = suggestNextWithReason(visited, (c) => pool.includes(c) && Boolean(librarySheet(c)?.content.itineraries?.length));
  const ideas = picks.map((p) => destinationDetail(p.code, p.because, lang)).filter((x): x is NextTripIdea => Boolean(x));
  if (ideas.length === 0) return null;
  const seen = new Set(visited.map((c) => c.toUpperCase()));
  const lite = pool
    .filter((c) => !seen.has(c))
    .map((c) => destinationLite(c, lang))
    .filter((x): x is DestinationLite => Boolean(x))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
  return <NextTripShowcase ideas={ideas} pool={lite} hasVisited={visited.length > 0} />;
}
