import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

// Dalla migrazione 0102 il cliente non legge più la tabella dei viaggi: legge i suoi con client_trips(), che dà le
// stesse colonne ma con i campi interni dell'agenzia vuoti (note per Zefiro, budget, costo netto e commissione se
// non sono mostrati…). Finché la 0102 non è eseguita la funzione non c'è e si legge la tabella come prima.
const missingFunction = (error: { code?: string; message?: string } | null) =>
  Boolean(error && (error.code === "PGRST202" || error.code === "42883" || /client_trips/.test(error.message ?? "")));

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
