// Link gratuiti a Google Maps e Google Earth (nessuna chiave, nessun costo).
// File leggero: si usa anche nel browser. Le regole per leggere i luoghi stanno in placeLinks.ts.

/** meet = punto di incontro, from/to = partenza e arrivo, stay = alloggio, place = il luogo dell'attività */
export type PlaceRole = "meet" | "from" | "to" | "stay" | "place";
export type PlaceLink = {
  role: PlaceRole;
  name: string;
  /** testo cercato sulla mappa (oppure le coordinate) */
  query: string;
  /** false: è una città o una zona, non un punto */
  exact: boolean;
  /** link già scritto dall'agenzia, da aprire al posto della ricerca */
  url?: string;
};
export type RouteLink = { from: string; to: string; transit: boolean };
export type ActivityPlaces = { places: PlaceLink[]; route: RouteLink | null };

// ── Link (https://developers.google.com/maps/documentation/urls/get-started) ─
const enc = (v: string) => encodeURIComponent(v.slice(0, 300));
export const mapsSearchUrl = (query: string) => `https://www.google.com/maps/search/?api=1&query=${enc(query)}`;
/** Senza punto di partenza: Google Maps parte dalla posizione di chi apre il link. */
export const mapsGoUrl = (query: string) => `https://www.google.com/maps/dir/?api=1&destination=${enc(query)}`;
export const mapsRouteUrl = (r: RouteLink) =>
  `https://www.google.com/maps/dir/?api=1&origin=${enc(r.from)}&destination=${enc(r.to)}${r.transit ? "&travelmode=transit" : ""}`;
export const earthUrl = (query: string) => `https://earth.google.com/web/search/${enc(query)}`;
