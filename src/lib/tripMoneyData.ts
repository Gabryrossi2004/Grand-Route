import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "@/lib/fetchAll";
import { MONEY_COLUMNS, type MoneyRow } from "@/lib/tripMoney";

/** La tabella non c'è ancora: manca la migrazione 0114. */
export const moneyMissing = (error: { code?: string } | null | undefined) => error?.code === "42P01" || error?.code === "PGRST205";

/** Budget e totali di tutti i viaggi dell'agenzia. Vuoto se la migrazione 0114 non c'è ancora: restano i prezzi mostrati al cliente. */
export async function agencyMoney(supabase: SupabaseClient, companyId: string): Promise<Map<string, MoneyRow>> {
  try {
    const rows = await fetchAll<MoneyRow>((from, to) => supabase.from("trip_money").select(MONEY_COLUMNS).eq("owner_id", companyId).order("trip_id").range(from, to));
    return new Map(rows.map((r) => [r.trip_id, r]));
  } catch (error) {
    console.error("[budget e totali]", error);
    return new Map();
  }
}

export async function tripMoney(supabase: SupabaseClient, tripId: string): Promise<MoneyRow | null> {
  const { data } = await supabase.from("trip_money").select(MONEY_COLUMNS).eq("trip_id", tripId).maybeSingle();
  return data as MoneyRow | null;
}

/** Copia di un viaggio: una variante tiene il budget del cliente e riparte dal conto; una traduzione tiene tutto. */
export async function copyTripMoney(supabase: SupabaseClient, companyId: string, from: string, to: string, what: "budget" | "tutto"): Promise<void> {
  const row = await tripMoney(supabase, from);
  if (!row || (what === "budget" && row.budget === null)) return;
  const { budget, budget_people, net, gross, pct, calc } = row;
  const { error } = await supabase
    .from("trip_money")
    .insert({ trip_id: to, owner_id: companyId, budget, budget_people, ...(what === "tutto" ? { net, gross, pct, calc } : {}) });
  if (error) console.error("[copyTripMoney]", error.code, error.message);
}
