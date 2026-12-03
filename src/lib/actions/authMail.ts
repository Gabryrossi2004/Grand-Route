"use server";

import { createClient } from "@/lib/supabase/server";

// Rimanda l'email di conferma della registrazione (clienti e viaggiatori). Risponde sempre allo stesso modo,
// così nessuno può scoprire se un indirizzo è registrato.
export async function resendConfirmation(email: string): Promise<{ ok: boolean }> {
  const address = String(email ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: address });
  // «limite di invii raggiunto» è l'unico caso in cui conviene dirlo
  if (error && /rate|seconds|too many/i.test(error.message)) return { ok: false };
  return { ok: true };
}
