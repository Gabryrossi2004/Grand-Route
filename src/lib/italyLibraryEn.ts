// Guida Italia in inglese, con l'italiano per le regioni non ancora tradotte. Si carica solo per chi usa il gestionale in inglese.
import { ITALY_REGIONS, type ItalyRegion } from "@/lib/italyLibrary";
import { ITALY_REGIONS_EN } from "@/data/en/italia";

export const ITALY_REGIONS_IN_EN: Record<string, ItalyRegion> = Object.fromEntries(
  Object.entries(ITALY_REGIONS).map(([code, region]) => [code, ITALY_REGIONS_EN[code] ?? region]),
);

/** Didascalie delle foto (nomi dei luoghi) tradotte per una regione o una sua zona. */
export function italyPhotoNames(code: string): Map<string, string> {
  const it = ITALY_REGIONS[code];
  const en = ITALY_REGIONS_EN[code];
  const names = new Map<string, string>();
  if (!it || !en) return names;
  it.places.forEach((p, i) => en.places[i] && names.set(p.name, en.places[i].name));
  it.zones.forEach((z, zi) => z.highlights.forEach((p, i) => en.zones[zi]?.highlights[i] && names.set(p.name, en.zones[zi].highlights[i].name)));
  return names;
}
