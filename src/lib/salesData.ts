import type { SupabaseClient } from "@supabase/supabase-js";
import { agencyClients, agencyIncome, agencyTrips, fetchAll } from "@/lib/fetchAll";
import { agencyMoney } from "@/lib/tripMoneyData";
import { buildQuotes, SALES_TRIP_COLUMNS, type CallbackRow, type SalesRow, type SalesTrip } from "@/lib/salesPhase";

/** Le fasi scelte a mano dall'agenzia. Vuoto se la migrazione 0108 non c'è ancora: restano le fasi automatiche. */
export async function agencySales(supabase: SupabaseClient, companyId: string): Promise<SalesRow[]> {
  try {
    return await fetchAll<SalesRow>((from, to) =>
      supabase.from("trip_sales").select("trip_id, phase, lost_reason, note, auto_key, set_at").eq("owner_id", companyId).order("trip_id").range(from, to),
    );
  } catch (error) {
    console.error("[preventivi] fasi", error);
    return [];
  }
}

/** I giorni scelti per richiamare i clienti. Vuoto se la migrazione 0116 non c'è ancora: resta la regola dei giorni. */
export async function agencyCallbacks(supabase: SupabaseClient, companyId: string): Promise<CallbackRow[]> {
  try {
    return await fetchAll<CallbackRow>((from, to) => supabase.from("trip_callbacks").select("trip_id, call_on, set_at").eq("owner_id", companyId).order("trip_id").range(from, to));
  } catch (error) {
    console.error("[preventivi] richiami", error);
    return [];
  }
}

/** Tutti i preventivi dell'agenzia con la loro fase. */
export async function loadQuotes(supabase: SupabaseClient, companyId: string, today: string) {
  const [{ data: trips }, sales, { data: income }, { data: clients }, money, callbacks] = await Promise.all([
    agencyTrips<SalesTrip>(supabase, companyId, SALES_TRIP_COLUMNS),
    agencySales(supabase, companyId),
    agencyIncome(supabase, companyId),
    agencyClients<{ id: string; full_name: string }>(supabase, companyId, "id, full_name"),
    agencyMoney(supabase, companyId),
    agencyCallbacks(supabase, companyId),
  ]);
  return buildQuotes({ trips, sales, income, clients: new Map(clients.map((c) => [c.id, c.full_name])), money, callbacks, today });
}
