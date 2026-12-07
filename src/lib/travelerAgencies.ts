import { mediaUrl } from "@/lib/network/media";
import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

// Un'agenzia della vetrina per i viaggiatori, con le foto già pronte da mostrare
export type ShowcaseAgency = {
  id: string;
  name: string;
  logo: string | null;
  color: string;
  blurb: string | null;
  countries: string[];
  city: string | null;
  address: string | null;
  cover: string | null;
  gallery: string[];
};

// Una richiesta del viaggiatore a un'agenzia
export type MyAgencyRequest = {
  id: string;
  trip_id: string | null;
  agency_id: string;
  agency_name: string;
  status: string;
  created_at: string;
  exclusive_until: string | null;
  country: string | null;
  summary: string | null;
};

type Row = {
  id: string;
  agency_name: string;
  logo_url: string | null;
  logo_path: string | null;
  brand_color: string | null;
  blurb: string | null;
  countries: string[] | null;
  city: string | null;
  address: string | null;
  cover: string | null;
  gallery: string[] | null;
};

const hex = (v: string | null) => (v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : "#233c5e");

// Elenco della vetrina (prima le specialiste del paese indicato). null = serve la migrazione 0093.
export async function loadShowcaseAgencies(db: Db, country: string | null): Promise<ShowcaseAgency[] | null> {
  const { data, error } = await db.rpc("traveler_agencies", { p_country: country });
  if (error) return null;
  return ((data as Row[] | null) ?? []).map((r) => ({
    id: r.id,
    name: r.agency_name,
    logo: r.logo_url || mediaUrl(r.logo_path, 330),
    color: hex(r.brand_color),
    blurb: r.blurb,
    countries: r.countries ?? [],
    city: r.city,
    address: r.address,
    cover: mediaUrl(r.cover, 960),
    gallery: (r.gallery ?? []).map((g) => mediaUrl(g, 960)).filter((g): g is string => Boolean(g)),
  }));
}

export async function loadMyAgencyRequests(db: Db): Promise<MyAgencyRequest[]> {
  const { data } = await db.rpc("my_traveler_requests");
  return (data as MyAgencyRequest[] | null) ?? [];
}

// Esclusiva ancora valida (l'agenzia non ha chiuso la richiesta e il viaggiatore non l'ha ritirata)
export const exclusiveActive = (r: MyAgencyRequest, now = Date.now()) =>
  Boolean(r.exclusive_until && new Date(r.exclusive_until).getTime() > now && (r.status === "nuova" || r.status === "contattata"));

export const REQUEST_STATUS: Record<string, string> = {
  nuova: "Inviata, in attesa di risposta",
  contattata: "L'agenzia ti ha contattato",
  cliente: "Sei diventato cliente",
  archiviata: "Chiusa dall'agenzia",
  ritirata: "Ritirata da te",
};

export const mapsLink = (address: string, city: string | null) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, city].filter(Boolean).join(", "))}`;
