import type { SupabaseClient } from "@supabase/supabase-js";
import { readLines, type QuickQuote } from "@/lib/quickQuote";

/** Un preventivo rapido dell'agenzia, da trasformare in viaggio. Nullo se non c'è (o non è suo). */
export async function ownQuickQuote(supabase: SupabaseClient, companyId: string, id: string): Promise<(QuickQuote & { id: string }) | null> {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return null;
  const { data, error } = await supabase.from("quick_quotes").select("id, title, client_name, notes, lines").eq("id", id).eq("owner_id", companyId).maybeSingle();
  if (error) console.error("[preventivo rapido → viaggio]", error.code, error.message);
  return data ? { ...data, lines: readLines(data.lines) } : null;
}
