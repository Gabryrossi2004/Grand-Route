import { GAZETTEER } from "@/data/placesGazetteer";
import { countriesIn } from "@/lib/import/trips";
import { normalize } from "@/lib/zefiroText";

type TripPlaces = { title?: string | null; destination?: string | null; countries?: string[] | null; auto_countries?: string[] | null };
type DayPlaces = { title: string | null; activities?: { activity_type: string | null; location: string | null }[] };

function codesIn(text: string | null | undefined): string[] {
  if (!text) return [];
  const words = ` ${normalize(text)} `;
  return [...countriesIn(text), ...GAZETTEER.filter((p) => p.aliases.some((a) => words.includes(` ${normalize(a)} `))).map((p) => p.country)];
}

/**
 * I paesi di un viaggio (codici ISO). `auto_countries` si ricalcola solo aprendo il Mappamondo e torna null a ogni modifica
 * dell'itinerario: finché manca, i paesi si leggono dalla destinazione, dal titolo o dai giorni, senza servizi esterni.
 */
export function tripCountryCodes(trip: TripPlaces, days: DayPlaces[] = []): string[] {
  const known = [...(trip.countries ?? []), ...(trip.auto_countries ?? [])];
  if (trip.auto_countries || known.length > 0) return [...new Set(known)];
  const written = [codesIn(trip.destination), codesIn(trip.title)].find((c) => c.length > 0);
  // nei giorni i voli non contano: l'aeroporto di partenza non è una meta
  return [...new Set(written ?? days.flatMap((d) => [d.title, ...(d.activities ?? []).map((a) => (a.activity_type === "volo" ? null : a.location))].flatMap(codesIn)))];
}
