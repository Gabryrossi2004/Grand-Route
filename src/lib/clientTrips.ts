import type { SupabaseClient } from "@supabase/supabase-js";

type Db = SupabaseClient;

// Dalla migrazione 0102 il cliente non legge più la tabella dei viaggi: legge i suoi con client_trips(), che dà le
// stesse colonne ma con i campi interni dell'agenzia vuoti (note per Zefiro, budget, costo netto e commissione se
// non sono mostrati…). Finché la 0102 non è eseguita la funzione non c'è e si legge la tabella come prima.
const missingFunction = (error: { code?: string; message?: string } | null) =>
  Boolean(error && (error.code === "PGRST202" || error.code === "42883" || /client_trips|my_client_records|pro_directory|my_agency_profiles/.test(error.message ?? "")));

// I viaggi delle schede cliente indicate (area clienti), dal più recente.
export async function clientTripRows<T>(supabase: Db, columns: string, clientIds: string[]): Promise<T[]> {
  if (clientIds.length === 0) return [];
  const viaRpc = await supabase.rpc("client_trips").select(columns).in("client_id", clientIds).order("start_date", { ascending: false });
  if (!missingFunction(viaRpc.error)) return ((viaRpc.data ?? []) as T[]);
  const { data } = await supabase.from("trips").select(columns).in("client_id", clientIds).order("start_date", { ascending: false });
  return ((data ?? []) as T[]);
}

// Un viaggio per chi lo guarda: l'agenzia lo legge intero dalla tabella, il cliente collegato con client_trips().
export async function tripForViewer<T>(supabase: Db, tripId: string, columns = "*"): Promise<T | null> {
  const { data } = await supabase.from("trips").select(columns).eq("id", tripId).maybeSingle();
  if (data) return data as T;
  const viaRpc = await supabase.rpc("client_trips").select(columns).eq("id", tripId).maybeSingle();
  return viaRpc.error ? null : ((viaRpc.data ?? null) as T | null);
}

// Dalla migrazione 0103 il cliente legge le proprie schede con my_client_records(): stesse colonne, senza le note
// che l'agenzia scrive solo per sé. Prima della 0103 si legge la tabella come prima.
export async function myClientRows<T>(supabase: Db, userId: string | null | undefined, columns: string): Promise<T[]> {
  if (!userId) return [];
  const viaRpc = await supabase.rpc("my_client_records").select(columns);
  if (!missingFunction(viaRpc.error)) return ((viaRpc.data ?? []) as T[]);
  const { data } = await supabase.from("clients").select(columns).eq("user_id", userId);
  return ((data ?? []) as T[]);
}

export type ProName = { id: string; full_name: string | null; agency_name: string | null; logo_url: string | null };

// Dalla 0103 degli altri professionisti si leggono solo nome, agenzia e logo (pro_directory). Prima si legge la tabella.
export async function proNames(supabase: Db, ids: string[]): Promise<ProName[]> {
  if (ids.length === 0) return [];
  const viaRpc = await supabase.rpc("pro_directory", { p_ids: ids });
  if (!missingFunction(viaRpc.error)) return ((viaRpc.data ?? []) as ProName[]);
  const { data } = await supabase.from("profiles").select("id, full_name, agency_name, logo_url").in("id", ids);
  return ((data ?? []) as ProName[]);
}

// Dalla 0104 il cliente legge il profilo della sua agenzia con my_agency_profiles(): stesse colonne, piene solo quelle
// che servono all'area clienti (nome, logo, colori, condizioni, telefono d'emergenza, preferenze dello Zefiro cliente).
// Prima della 0104 si legge la tabella come prima.
export async function agencyProfiles<T>(supabase: Db, ids: string[], columns = "*"): Promise<T[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return [];
  const viaRpc = await supabase.rpc("my_agency_profiles").select(columns).in("id", unique);
  if (!missingFunction(viaRpc.error)) return ((viaRpc.data ?? []) as T[]);
  const { data } = await supabase.from("profiles").select(columns).in("id", unique);
  return ((data ?? []) as T[]);
}
