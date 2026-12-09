import type { SupabaseClient } from "@supabase/supabase-js";

export type Lang = "it" | "en";

// Lingua del gestionale di chi riceve un'email o una notifica automatica (scelta nelle preferenze).
// Se la funzione del database non c'è ancora (migrazione 0094) o qualcosa va storto: italiano.
export async function langsOf(supabase: SupabaseClient, users: (string | null | undefined)[], secret?: string): Promise<Map<string, Lang>> {
  const out = new Map<string, Lang>();
  const ids = [...new Set(users.filter((u): u is string => !!u))];
  if (!ids.length) return out;
  try {
    const { data, error } = await supabase.rpc("ui_langs", { p_users: ids, p_secret: secret ?? null });
    if (error) return out;
    for (const r of (data ?? []) as { user_id: string; lang: string }[]) out.set(r.user_id, r.lang === "en" ? "en" : "it");
  } catch {
    /* italiano */
  }
  return out;
}

export async function langOf(supabase: SupabaseClient, user: string | null | undefined, secret?: string): Promise<Lang> {
  if (!user) return "it";
  return (await langsOf(supabase, [user], secret)).get(user) ?? "it";
}

// L'altra parte di un ordine o di una fattura (utente collegato)
export async function partyLang(supabase: SupabaseClient, ref: { order?: string; invoice?: string }): Promise<Lang> {
  try {
    const { data, error } = await supabase.rpc("network_party_lang", { p_order: ref.order ?? null, p_invoice: ref.invoice ?? null });
    return !error && data === "en" ? "en" : "it";
  } catch {
    return "it";
  }
}

// Data in formato del paese: 31/12/2026 per entrambi (inglese britannico)
export const dmy = (d: string) => d.split("-").reverse().join("/");
