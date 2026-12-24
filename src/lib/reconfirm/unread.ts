import type { SupabaseClient } from "@supabase/supabase-js";

/** Risposte dei fornitori ancora da leggere (0 se la migrazione 0112 non c'è ancora), come quelle mostrate nelle riconferme. */
export async function repliesToRead(supabase: SupabaseClient, companyId: string): Promise<number> {
  const { count, error } = await supabase
    .from("ops_reconfirm_replies")
    .select("id, ops_reconfirm_mails!inner(id)", { count: "exact", head: true })
    .eq("owner_id", companyId)
    .eq("outcome", "da_leggere")
    .is("read_at", null)
    .gte("ops_reconfirm_mails.created_at", new Date(Date.now() - 30 * 86_400_000).toISOString());
  return error ? 0 : (count ?? 0);
}
