// Legge il blocco «Strutture consigliate da Zefiro» (testo salvato in trips.ai_notes / note agente)
// e lo trasforma in dati per mostrarlo ordinato, con i link. Nessun import dal server: serve anche ai componenti.
//
// Formato scritto da hotelSuggestAi.ts:
//   Strutture consigliate da Zefiro (ricerca sul web del …; verifica …):
//   Giorno 2 – Titolo (Luogo):
//     – Nome | zona | perché | https://…
//   Giorno 5 – Titolo: nessuna struttura trovata, da cercare.

export const HOTEL_NOTE_PREFIX = "Strutture consigliate da Zefiro";

export type HotelOption = { name: string; area: string; why: string; url: string | null };
export type HotelStay = { head: string; location: string | null; options: HotelOption[]; empty: boolean };
export type HotelBlock = { title: string; stays: HotelStay[] };

export function isHotelNoteLine(line: string): boolean {
  return line.replace(/^•\s*/, "").trim().startsWith(HOTEL_NOTE_PREFIX);
}

function httpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function parseHotelBlock(lines: string[]): HotelBlock {
  const clean = lines.map((l) => l.replace(/^•\s*/, "").replace(/\s+$/, "")).filter((l) => l.trim());
  const title = clean[0] ?? HOTEL_NOTE_PREFIX;
  const stays: HotelStay[] = [];
  for (const raw of clean.slice(1)) {
    const line = raw.trim();
    if (/^[–-]\s/.test(line) && stays.length > 0) {
      const parts = line.replace(/^[–-]\s*/, "").split("|").map((p) => p.trim());
      if (parts.length >= 2) {
        const [name, area = "", why = "", url = ""] = parts;
        if (name) stays[stays.length - 1].options.push({ name, area, why, url: url ? officialSiteOrNull(httpUrl(url), name) : null });
        continue;
      }
      // Vecchio formato «Nome, zona: perché https://…»
      const urlMatch = line.match(/https?:\/\/\S+/);
      const text = line.replace(/^[–-]\s*/, "").replace(/https?:\/\/\S+/, "").trim();
      const [nameArea, ...rest] = text.split(": ");
      const [name, ...area] = nameArea.split(", ");
      if (name) stays[stays.length - 1].options.push({ name, area: area.join(", "), why: rest.join(": "), url: urlMatch ? officialSiteOrNull(httpUrl(urlMatch[0]), name) : null });
      continue;
    }
    const emptyMatch = line.match(/^(.*?):?\s*nessuna struttura trovata, da cercare\.?$/);
    const head = (emptyMatch ? emptyMatch[1] : line).replace(/:$/, "").trim();
    const location = head.match(/\(([^()]+)\)\s*$/)?.[1] ?? null;
    stays.push({ head, location, options: [], empty: !!emptyMatch });
  }
  return { title, stays };
}

// Link «Booking»: la pagina della struttura su Booking solo se è comparsa davvero nei risultati della
// ricerca (verificata dal server). Altrimenti una ricerca Google del nome su booking.com: l'agente clicca
// il risultato giusto. Niente «Mi sento fortunato» né ricerca interna di Booking: davano pagine vuote o la città.
export function bookingSearchUrl(option: { name: string; area: string; bookingUrl?: string | null }, stayLocation: string | null): string {
  if (option.bookingUrl) return option.bookingUrl;
  const place = (option.area || stayLocation || "").split(",")[0].trim();
  const query = [option.name, place, "booking.com"].filter(Boolean).join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

// Chiave per confrontare due indirizzi Booking della stessa struttura (senza lingua né parametri).
export function bookingPageKey(value: string): string | null {
  try {
    const url = new URL(value);
    if (!url.hostname.toLowerCase().endsWith("booking.com") || !url.pathname.startsWith("/hotel/")) return null;
    return url.pathname.toLowerCase().replace(/\.[a-z]{2}(-[a-z]{2})?\.html$/, ".html");
  } catch {
    return null;
  }
}

// Tiene solo una vera pagina di struttura su booking.com (senza parametri di tracciamento).
export function bookingHotelPageOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || !(host === "booking.com" || host.endsWith(".booking.com")) || !url.pathname.startsWith("/hotel/")) return null;
    return `https://www.booking.com${url.pathname}`;
  } catch {
    return null;
  }
}

// ── Sito ufficiale ──────────────────────────────────────────────────────
// La ricerca a volte dà la pagina di una recensione o di un portale invece del sito dell'hotel.
// Si tiene il link solo se il dominio non è un sito di recensioni/prenotazione e contiene una parola
// del nome della struttura (es. «casapepe.mx» per «Casa Pepe», «fourseasons.com» per «Four Seasons …»).
// Meglio nessun link che un link sbagliato: in quel caso l'agenzia ha «Cerca il sito».

const NOT_OFFICIAL = [
  "tripadvisor", "booking.", "expedia", "hotels.com", "agoda", "trivago", "kayak", "momondo", "skyscanner", "priceline",
  "orbitz", "travelocity", "hotelscombined", "holidaycheck", "hrs.", "edreams", "opodo", "lastminute", "logitravel", "volagratis",
  "airbnb", "vrbo", "hostelworld", "google.", "goo.gl", "bing.", "yelp", "lonelyplanet", "fodors", "frommers", "cntraveler",
  "travelandleisure", "timeout", "telegraph", "theguardian", "nytimes", "forbes", "usnews", "michelin", "smithhotels", "tablethotels",
  "wikipedia", "wikivoyage", "facebook", "instagram", "youtube", "tiktok", "reddit", "x.com", "twitter", "pinterest", "medium.com",
  "blogspot", "wordpress.com", "trip.com", "ctrip", "hotelplanner", "reservations.com", "splendia", "jetsetter",
  "mrandmrssmith", "kiwi.com", "viator", "getyourguide", "planetofhotels", "hotelmix", "zenhotels", "ostrovok", "almosafer",
];

const GENERIC_WORDS = new Set([
  "hotel", "hotels", "resort", "resorts", "suite", "suites", "boutique", "spa", "and", "the", "inn", "lodge", "villa", "villas",
  "casa", "hostal", "hostel", "residence", "apartments", "apartment", "apart", "camping", "beach", "playa", "grand", "gran",
  "palace", "palazzo", "club", "collection", "house", "home", "rooms", "room", "guest", "guesthouse", "bed", "breakfast",
  "della", "delle", "dello", "degli", "dei", "del", "les", "las", "los", "des", "das", "dos", "city", "centro", "center", "centre",
]);

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function notOfficial(host: string): boolean {
  const labels = host.split(".");
  return NOT_OFFICIAL.some((bad) => {
    if (bad.endsWith(".")) return labels.includes(bad.slice(0, -1));
    if (bad.includes(".")) return host === bad || host.endsWith(`.${bad}`);
    return labels.some((label) => label.includes(bad));
  });
}

// place: zona/città della sistemazione; le sue parole non contano come prova (es. «oaxaca.travel» per «Quinta Real Oaxaca»).
export function officialSiteOrNull(value: string | null | undefined, hotelName: string, place?: string | null): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = plain(url.hostname.replace(/^www\./, ""));
  if (notOfficial(host)) return null;
  const placeWords = new Set(plain(place ?? "").split(/[^a-z0-9]+/));
  const words = plain(hotelName)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !GENERIC_WORDS.has(w) && !placeWords.has(w));
  // Nomi fatti solo di parole generiche (es. «Hotel Centro»): si confronta il nome intero senza spazi.
  const joined = plain(hotelName).replace(/[^a-z0-9]/g, "");
  const domain = host.replace(/[^a-z0-9.]/g, "");
  const ok = words.length > 0 ? words.some((w) => domain.includes(w)) : joined.length >= 6 && domain.replace(/\./g, "").includes(joined);
  return ok ? url.toString() : null;
}

// «Cerca il sito»: ricerca Google del solo nome della struttura (Gabriele, 17/12: l'agente sceglie il sito che vuole).
export function siteSearchUrl(name: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(name)}`;
}
