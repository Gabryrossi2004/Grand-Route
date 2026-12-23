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

/** Tutti i viaggi dell'agenzia, anche oltre i 1.000 (dal più recente). In caso di errore restituisce un elenco vuoto. */
export async function agencyTrips<T>(supabase: SupabaseClient, companyId: string, columns: string): Promise<{ data: T[] }> {
  try {
    return {
      data: await fetchAll<T>((from, to) => supabase.from("trips").select(columns).eq("owner_id", companyId).order("created_at", { ascending: false }).order("id").range(from, to)),
    };
  } catch (error) {
    console.error("[viaggi] lettura", error);
    return { data: [] };
  }
}

/**
 * Incassi registrati su tutti i viaggi dell'agenzia. Si filtra dal viaggio collegato e non con l'elenco degli id:
 * con centinaia di viaggi l'indirizzo della richiesta diventerebbe troppo lungo.
 */
export async function agencyIncome(supabase: SupabaseClient, companyId: string): Promise<{ data: { trip_id: string; amount: number; paid_date: string }[] }> {
  try {
    return {
      data: await fetchAll((from, to) =>
        supabase
          .from("trip_payments")
          .select("trip_id, amount, paid_date, trips!inner(owner_id)")
          .eq("trips.owner_id", companyId)
          .eq("direction", "incasso")
          .not("paid_date", "is", null)
          .order("id")
          .range(from, to),
      ),
    };
  } catch (error) {
    console.error("[incassi] lettura", error);
    return { data: [] };
  }
}
