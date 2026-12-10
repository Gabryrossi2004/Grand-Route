"use server";

import { getCachedUser } from "@/lib/supabase/server";
import { findCountryPhotos, type SheetPhoto } from "@/lib/countryPhotos";
import { ITALY_REGIONS } from "@/lib/italyLibrary";
import curated from "@/data/italia/photos.json";
import { getProLang } from "@/lib/i18n/server";
import { italyPhotoNames } from "@/lib/italyLibraryEn";

// Foto scelte a mano per regioni e zone (chiave «regione» o «regione/zona»): hanno la precedenza sulla ricerca automatica
const CURATED = curated as unknown as Record<string, SheetPhoto[]>;

/** 4 foto libere (Wikimedia Commons) per una regione o una zona della libreria Italia. */
export async function getItalyPhotos(region: string, zone?: string): Promise<SheetPhoto[]> {
  const user = await getCachedUser();
  if (!user || typeof region !== "string") return [];
  const r = ITALY_REGIONS[region];
  if (!r) return [];
  const z = zone ? r.zones.find((x) => x.id === zone) : undefined;
  if (zone && !z) return [];
  const fixed = CURATED[z ? `${region}/${zone}` : region];
  // in inglese le didascalie (nomi dei luoghi) si traducono
  const names = (await getProLang()) === "en" ? italyPhotoNames(region) : null;
  const relabel = (list: SheetPhoto[]) => (names?.size ? list.map((p) => (names.has(p.title) ? { ...p, title: names.get(p.title)! } : p)) : list);
  if (fixed && fixed.length >= 2) return relabel(fixed.slice(0, 4));
  const places = z ? z.highlights : r.places;
  try {
    // le risposte di Wikipedia restano in cache: la seconda apertura è immediata
    return relabel(await Promise.race([
      findCountryPhotos(places.map((p) => ({ query: p.search || p.name, title: p.name }))),
      new Promise<SheetPhoto[]>((resolve) => setTimeout(() => resolve([]), 15_000)),
    ]));
  } catch {
    return [];
  }
}
