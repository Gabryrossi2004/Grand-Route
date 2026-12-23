// Luoghi di un'attività da aprire in Google Maps e Google Earth: solo link gratuiti, nessuna chiave e nessun costo.
// Regola: si parte da quello che ha scritto l'agenzia (punto di incontro, aeroporto, stazione, indirizzo).
// (Gli indirizzi dei link stanno in placeUrls.ts, che è leggero e si può usare anche nel browser.)
// Se c'è solo il nome di una città o di una zona NON lo si spaccia per un punto preciso («Portami lì» non compare).

import { CHECK_OUT_DATE_KEY } from "@/lib/activityTypes";
import { SITE_CLOSURES } from "@/data/siteClosures";
import { siteMatches, siteText } from "@/lib/siteClosed";
import cities from "@/lib/geo/cities.json";
import type { ActivityPlaces, PlaceLink, PlaceRole } from "@/lib/placeUrls";
import type { Activity, TripDay } from "@/lib/types";

type PlaceActivity = Pick<Activity, "id" | "title" | "activity_type" | "location" | "details">;
type PlaceDay = Pick<TripDay, "day_date" | "day_order" | "title"> & { activities: PlaceActivity[] };

// ── Lettura dei testi ────────────────────────────────────────────────────────
const clean = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
const flat = (v: string) => siteText(v).trim();

const CITY_NAMES = new Set((cities as (string | number)[][]).flatMap((c) => [c[0], c[1]].filter((v): v is string => typeof v === "string").map(flat)));

const COORDS = /(-?\d{1,2}\.\d{3,})\s*[,;]\s*(-?\d{1,3}\.\d{3,})/;
const MAP_URL = /https:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google\.[a-z.]{2,6}|(?:www\.)?google\.[a-z.]{2,6}\/maps|earth\.google\.com)\/?[^\s<>"']*/i;
const IATA = /\(([A-Z]{3})\)|^([A-Z]{3})$/;

// Parole che indicano un punto riconoscibile e non una città o una zona
const POINT_WORDS =
  /\b(aeroporto|airport|terminal|stazione|station|gare|porto|port|molo|pier|dock|imbarcadero|banchina|gate|hotel|hostel|ostello|riad|resort|lodge|b b|agriturismo|museo|museum|galleria|gallery|tempio|temple|santuario|shrine|monastero|monastery|chiesa|church|basilica|cattedrale|duomo|cathedral|moschea|mosque|sinagoga|palazzo|palace|castello|castle|fortezza|forte|fort|torre|tower|ponte|bridge|piazza|plaza|praca|square|via|viale|corso|largo|vicolo|calle|rua|rue|street|road|avenue|giardini|giardino|gardens|garden|parco|park|mercato|market|souk|stadio|stadium|teatro|theatre|theater|ristorante|restaurant|taberna|trattoria|osteria|bar|cafe|caffe|spiaggia|beach|cascata|cascate|waterfall|belvedere|viewpoint|rovine|scavi|anfiteatro|arena|terme|onsen|zoo|acquario|aquarium|funivia|cable car|centro visitatori|visitor center|visitor centre)\b/;
const VAGUE_AREA = /^(centro|centro storico|centro citta|citta vecchia|old town|city centre|city center|downtown|medina|periferia|zona|quartiere|dintorni)\b/;
// «Hotel», «reception», «hall del vostro albergo»: è l'alloggio di quel giorno
const AT_HOTEL =
  /^(?:(?:presso|davanti|di fronte|nella|nel|in|alla|al|all|la|il|l|a|at|the|in|your|of|del|dell|della|vostro|vostra|tuo|tua|vs|cliente|clienti|reception|lobby|hall|ingresso|terrazza|pick up|pickup|prelievo|hotel|albergo|riad|resort|alloggio|struttura|lodge)\s*)+$/;
const HOTEL_WORD = /\b(reception|lobby|hall|hotel|albergo|riad|resort|alloggio|struttura|lodge)\b/;

function coordinates(text: string): string | null {
  const m = COORDS.exec(text);
  if (!m || Math.abs(Number(m[1])) > 90 || Math.abs(Number(m[2])) > 180) return null;
  return `${m[1]},${m[2]}`;
}

const DIRECTIONS = /^(davanti|di fronte|sotto|sopra|vicino|accanto|lato|\d+ minut|minuti|con |la guida|il guida|l'autista|presentarsi|chiedere|circa|in front|next to|near|under|please)/i;
const LEADING = /^(?:presso|(?:davanti|di fronte|accanto|vicino) (?:alla |allo |alle |agli |all['’]|al |ai |a )|in front of |outside |at the |at )\s*(?=\p{Lu}|\p{Ll}{4})/iu;

/** Toglie orari, parentesi e indicazioni a parole («davanti alla fontana»), che confondono la ricerca sulla mappa. */
export function searchable(text: string): string {
  const parts = clean(text)
    .replace(/\((?![A-Z]{3}\))[^)]*\)/g, " ")
    .replace(/\b(?:alle|ore|h|at)?\s*(?:ore\s*)?\d{1,2}[:.]\d{2}\b(?:\s*[ap]m\b)?/gi, " ")
    .split(/\s*[;,]\s*|\s+[–—-]\s+/)
    .map(clean)
    .filter((p, i) => p && (i === 0 || !DIRECTIONS.test(p)));
  if (parts[0]) parts[0] = parts[0].replace(LEADING, "");
  return parts.join(", ");
}

/** È solo una città, una zona o un paese? In dubbio risponde di sì: meglio non promettere un punto preciso. */
export function isArea(location: string, tripDestination?: string | null): boolean {
  const parts = clean(location).split(/\s*,\s*/).filter(Boolean);
  if (parts.length === 0) return true;
  const first = flat(parts[0]);
  if (IATA.test(parts[0]) || /\d/.test(parts[0])) return false;
  if (VAGUE_AREA.test(first) || /\b(centro|centre|center)$/.test(first)) return true;
  if (CITY_NAMES.has(first) || first === flat(tripDestination ?? "")) return true;
  if (POINT_WORDS.test(first)) return false;
  return parts.length < 2; // «Taktsang, Paro» è un luogo; «Punakha» da solo no
}

/** Il nome proprio di un alloggio scritto nel titolo («Check-in Hotel Avenida Palace»); null se è una descrizione. */
export function stayName(title: string, location: string): string | null {
  const name = clean(title)
    .replace(/^(?:colazione e |breakfast and )?check[\s-]?(?:in|out)\b(?:\s+(?:e|and)\s+\p{Ll}+)?/iu, "")
    .replace(/^\s*[:–—-]?\s*(?:(?:presso|al|alla|allo|all['’]|a|at|the|in|dal|dalla|dall['’]|il|la)(?:\s+|(?<=['’])))*/iu, "")
    .replace(/\s*\([^)]*\)/g, "")
    .trim();
  const words = name.split(/\s+/).filter((w) => w.length > 3);
  if (words.length === 0 || words.some((w) => /^\p{Ll}/u.test(w))) return null;
  const place = new Set(flat(location).split(" "));
  const own = flat(name).split(" ").filter((w) => w.length > 2 && !place.has(w) && !CITY_NAMES.has(w) && !/^(hotel|hostel|riad|resort|lodge|albergo|appartamento|pernottamento|notte|notti|sistemazione|arrivo|partenza|alloggio|overnight|stay)$/.test(w));
  return own.length > 0 ? name : null;
}

const TRANSPORT = new Set(["volo", "transfer", "treno", "traghetto", "crociera"]);

/** «Khao Sok - Ao Nang» → partenza e arrivo (solo per gli spostamenti). */
function pair(location: string): [string, string] | null {
  const parts = location.split(/\s+(?:[–—→>-]|->)\s+/).map(clean).filter(Boolean);
  if (parts.length < 2) return null;
  return [parts[0], parts[parts.length - 1].split(",")[0].trim()];
}

const regionIt = new Intl.DisplayNames(["it"], { type: "region" });

export type PlaceContext = {
  destination?: string | null;
  countries?: string[] | null;
  /** l'alloggio di quella notte, per i ritrovi «in hotel» */
  stay?: PlaceLink | null;
};

// Il paese aiuta la mappa quando il nome da solo è ambiguo («Stazione centrale»)
function withCountry(query: string, ctx: PlaceContext): string {
  if (query.includes(",") || (ctx.countries ?? []).length !== 1) return query;
  const country = regionIt.of(ctx.countries![0]);
  return country && !flat(query).includes(flat(country)) ? `${query}, ${country}` : query;
}

/** Il testo del punto di ritrovo è «in hotel», «alla reception»…? */
export const isAtHotel = (text: string) => {
  const plain = flat(searchable(text));
  return AT_HOTEL.test(plain) && HOTEL_WORD.test(plain);
};

function written(role: PlaceRole, raw: string, near: string, ctx: PlaceContext): PlaceLink | null {
  const text = clean(raw);
  if (!text) return null;
  const url = MAP_URL.exec(text)?.[0];
  const name = clean(text.replace(MAP_URL, "").replace(/[\s:–—-]+$/, ""));
  const point = coordinates(text);
  if (url || point) return { role, name: name || near || point || "Google Maps", query: point ?? (searchable(name) || near), exact: true, url };
  if (isAtHotel(name)) return ctx.stay ? { ...ctx.stay, role } : null;
  const query = searchable(name);
  if (!query) return null;
  const area = isArea(query, ctx.destination) && role !== "meet";
  const nearCity = near && !pair(near) && !flat(query).includes(flat(near.split(",").at(-1)!)) ? near : "";
  return { role, name, query: nearCity ? `${query}, ${nearCity}` : withCountry(query, ctx), exact: !area };
}

const airport = (link: PlaceLink | null): PlaceLink | null => {
  if (!link || link.url) return link;
  const code = IATA.exec(link.name)?.slice(1).find(Boolean);
  if (/\b(aeroporto|airport|terminal)\b/i.test(link.name)) return { ...link, query: link.query.split(", ")[0], exact: true };
  // «Bangkok» ha due aeroporti: senza codice o nome dell'aeroporto non si indovina
  return code ? { ...link, query: link.name === code ? `${code} airport` : `Aeroporto ${link.name}`, exact: true } : null;
};

// «Civitavecchia» scritto nel campo del porto è il porto, non la città
const port = (v: string | undefined) => (v && !/\b(porto|port|molo|pier|dock|terminal|banchina|marina)\b/i.test(v) && !MAP_URL.test(v) ? `Porto di ${clean(v)}` : v);

/** I luoghi di un'attività, dal più utile. Nessuna invenzione: solo quello che c'è scritto. */
export function activityPlaces(a: PlaceActivity, ctx: PlaceContext = {}): ActivityPlaces {
  const d = (a.details ?? {}) as Record<string, string>;
  const location = clean(a.location);
  const none: ActivityPlaces = { places: [], route: null };
  if (a.activity_type === "info" && !location) return none;

  if (TRANSPORT.has(a.activity_type)) {
    const ends = pair(location);
    const start = d.aeroporto_partenza || port(d.porto_partenza) || (ends ? ends[0] : location);
    const end = d.aeroporto_arrivo || d.luogo_arrivo || d.stazione_arrivo || port(d.porto_arrivo) || (ends ? ends[1] : "");
    // Voli e navi possono arrivare in un altro paese: qui il paese del viaggio non si aggiunge
    const abroad = a.activity_type === "volo" || a.activity_type === "crociera" || a.activity_type === "traghetto";
    const where = abroad ? { ...ctx, countries: [] } : ctx;
    let from = written("from", start, "", where);
    let to = written("to", end, "", where);
    if (a.activity_type === "volo") {
      from = airport(from);
      to = airport(to);
      // Il blocco «Arrivo a Bangkok (BKK)» creato in automatico
      const landing = !location && /^(?:arrivo|arrival)\b.*\(([A-Z]{3})\)/i.exec(a.title);
      if (landing && !from && !to) to = airport(written("to", landing[1], "", ctx));
    }
    const places = [from, to].filter((p): p is PlaceLink => !!p && p.exact);
    const route =
      places.length === 0 && a.activity_type !== "volo" && a.activity_type !== "crociera" && from && to && !from.url && !to.url && flat(from.query) !== flat(to.query)
        ? { from: from.query, to: to.query, transit: a.activity_type === "treno" || a.activity_type === "traghetto" }
        : null;
    if (places.length === 0 && !route && from && !ends) places.push(from);
    return { places, route };
  }

  const places: PlaceLink[] = [];
  const meet = written("meet", d.punto_incontro ?? "", location, ctx);
  if (meet) places.push(meet);
  const role: PlaceRole = a.activity_type === "alloggio" ? "stay" : "place";
  let place = written(role, location, "", ctx);
  if (a.activity_type === "alloggio" && !place?.url) {
    // Il nome dell'hotel nel titolo, se nel luogo non c'è già («Via Nazionale 22, Roma»)
    const name = stayName(a.title, location);
    if (name && !flat(location).includes(flat(name))) place = { role, name, query: location ? `${name}, ${location}` : withCountry(name, ctx), exact: true };
  } else if (a.activity_type === "attivita" && !(place && place.exact)) {
    // Un luogo famoso già verificato nei nostri dati, nominato nel titolo («Visita ai Musei Vaticani»)
    const text = siteText(a.title);
    const known = new Set(ctx.countries ?? []);
    const site = SITE_CLOSURES.filter((s) => siteMatches(s, text, known));
    if (site.length === 1) place = { role, name: site[0].name.it, query: location ? `${site[0].name.it}, ${location}` : site[0].name.it, exact: true };
  }
  if (place && !(meet && (!place.exact || flat(place.query) === flat(meet.query)))) places.push(place);
  return { places, route: null };
}

/** Per ogni attività i suoi luoghi, sapendo dove si dorme quel giorno. */
export function tripPlaces(days: PlaceDay[], trip: { destination?: string | null; countries?: string[] | null; auto_countries?: string[] | null }): Map<string, ActivityPlaces> {
  const ctx: PlaceContext = {
    destination: trip.destination,
    countries: [...new Set([...(trip.countries ?? []), ...(trip.auto_countries ?? [])])],
  };
  const out = new Map<string, ActivityPlaces>();
  let current: { link: PlaceLink; until: string } | null = null;
  for (const day of [...days].sort((a, b) => a.day_order - b.day_order)) {
    const date = day.day_date?.slice(0, 10) ?? "";
    // Il giorno del check-out ci si trova ancora in quell'hotel; il giorno dopo no
    if (current && current.until && date && date > current.until) current = null;
    const morning: PlaceLink | null = current?.link ?? null;
    let checkedIn = false;
    for (const a of day.activities) {
      const stay: PlaceLink | null = checkedIn || !morning ? (current?.link ?? null) : morning;
      const found = activityPlaces(a, { ...ctx, stay });
      out.set(a.id, found);
      if (a.activity_type !== "alloggio") continue;
      if (/check[\s-]?out/i.test(a.title)) {
        current = null;
        continue;
      }
      const link = found.places.find((p) => p.role === "stay" && p.exact);
      current = link ? { link, until: String(a.details?.[CHECK_OUT_DATE_KEY] ?? "").slice(0, 10) } : null;
      checkedIn = true;
    }
  }
  return out;
}
