import { createHash } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import {
  TRANSLATABLE_DETAIL_KEYS,
  collectItems,
  type TranslationItem,
} from "@/lib/translation";
import type { Lang } from "@/lib/i18n";
import type { Activity, Trip, TripDay } from "@/lib/types";

// Traduzione inglese dell'itinerario già salvata nel database (tabella trip_translations, migrazione 0041).
// Qui si legge soltanto: nessuna pagina avvia traduzioni con l'AI, che si pagano (scelta del 24/12). Se non c'è,
// o se l'agenzia ha cambiato i testi, si mostra l'originale.

type Db = Awaited<ReturnType<typeof createClient>>;
type WithActivities<T extends TripDay, A extends Activity> = T & { activities: A[] };

const MAX_ITEMS = 500;
const MAX_CHARS = 120_000;

const hashOf = (items: TranslationItem[]) => createHash("sha256").update(JSON.stringify(items)).digest("hex");

async function loadItems(supabase: Db, tripId: string, hash: string): Promise<TranslationItem[] | null> {
  const { data, error } = await supabase.rpc("get_trip_translation", { p_trip_id: tripId, p_lang: "en" });
  if (error) {
    console.error("[tripTranslation] lettura (script 0041 eseguito?)", error.message);
    return null;
  }
  const row = (data as { source_hash: string; items: TranslationItem[] }[] | null)?.[0];
  return row && row.source_hash === hash && Array.isArray(row.items) ? row.items : null;
}

type Pair<D> = { trip: Trip; days: D[] };

function withinLimits(items: TranslationItem[]) {
  const chars = items.reduce((sum, i) => sum + i.text.length, 0);
  return items.length > 0 && items.length <= MAX_ITEMS && chars <= MAX_CHARS;
}

// Applica la traduzione già salvata (se c'è e se i testi non sono cambiati); `translated` dice se è stata applicata.
export async function translateItineraryView<D extends WithActivities<TripDay, Activity>>(
  supabase: Db,
  trip: Trip,
  days: D[],
  lang: Lang,
): Promise<Pair<D> & { translated: boolean }> {
  const original = { trip, days, translated: false };
  if (lang !== "en") return original;
  try {
    const items = collectItems(trip, days);
    if (!withinLimits(items)) return original;
    const result = await loadItems(supabase, trip.id, hashOf(items));
    if (!result) return original;

    const map = new Map(result.map((i) => [i.id, i.text]));
    const get = (id: string, fallback: string | null) => map.get(id) ?? fallback;
    return {
      translated: true,
      trip: {
        ...trip,
        title: get("t.title", trip.title) ?? trip.title,
        destination: get("t.destination", trip.destination),
        rate_includes: get("t.rate_includes", trip.rate_includes),
        rate_excludes: get("t.rate_excludes", trip.rate_excludes),
      },
      days: days.map((day, d) => ({
        ...day,
        title: get(`d${d}.title`, day.title),
        activities: (day.activities ?? []).map((activity, a) => {
          const details = { ...((activity.details as Record<string, string> | null) ?? {}) };
          for (const key of TRANSLATABLE_DETAIL_KEYS) {
            const value = map.get(`d${d}a${a}.k.${key}`);
            if (value) details[key] = value;
          }
          return {
            ...activity,
            title: get(`d${d}a${a}.title`, activity.title) ?? activity.title,
            description: get(`d${d}a${a}.desc`, activity.description),
            details,
          };
        }),
      })),
    };
  } catch (error) {
    console.error("[tripTranslation]", (error as Error).message);
    return original;
  }
}
