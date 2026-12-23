import type { SupabaseClient } from "@supabase/supabase-js";

// Il database restituisce al massimo 1.000 righe per richiesta: con le importazioni una rubrica può superarle.
// Legge tutte le pagine (l'ordine della richiesta deve essere stabile, quindi finire con «id»).
export async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>, max = 20000): Promise<T[]> {
  const out: T[] = [];
  const size = 1000;
  for (let from = 0; from < max; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < size) break;
  }
  return out;
}

/** Tutti i clienti dell'agenzia, anche oltre i 1.000. In caso di errore restituisce un elenco vuoto, come le altre letture. */
export async function agencyClients<T>(supabase: SupabaseClient, companyId: string, columns: string): Promise<{ data: T[] }> {
  try {
    return { data: await fetchAll<T>((from, to) => supabase.from("clients").select(columns).eq("owner_id", companyId).order("id").range(from, to)) };
  } catch (error) {
    console.error("[clienti] lettura", error);
    return { data: [] };
  }
}
