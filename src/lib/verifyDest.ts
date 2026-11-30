import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/areas";

// Dove portare l'utente dopo il codice: la pagina che aveva chiesto (se è sua), altrimenti la sua Home
export async function afterVerifyPath(next: string | null | undefined, door: string | null | undefined): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const meta = (data?.claims?.user_metadata ?? {}) as { account_kind?: string; business_kind?: string };
  const asked = safeNext("pro", next) ?? safeNext("client", next);
  if (asked) return asked;
  if (meta.account_kind === "traveler") return "/viaggiatore";
  if (meta.business_kind || door === "pro") return "/dashboard";
  return "/client";
}
