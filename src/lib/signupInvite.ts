import { createClient } from "@/lib/supabase/server";

// Registrazioni su invito (migrazione 0086). Senza la migrazione la registrazione resta libera, come prima.
export const INVITE_MESSAGES: Record<string, string> = {
  non_trovato: "Questo link non è valido: controlla di averlo copiato per intero.",
  revocato: "Questo invito è stato annullato.",
  usato: "Con questo invito l’account è già stato creato. Accedi con la tua email e la password che hai scelto; se non la ricordi o non funziona, usa «Password dimenticata» nella pagina di accesso.",
  scaduto: "Questo invito è scaduto: chiedi a Grand Route di mandartene uno nuovo.",
  email_diversa: "Questo invito è personale: è stato fatto per un'altra email e non si può usare con questa.",
};

export async function signupInviteOnly(): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("signup_invite_only");
  if (error) return false;
  return data === true;
}

export async function checkSignupInvite(code: string | null | undefined, email?: string | null): Promise<{ state: string; email: string | null }> {
  if (!code) return { state: "non_trovato", email: null };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("signup_invite_check", { p_code: code, p_email: email ?? null });
  const row = (Array.isArray(data) ? data[0] : null) as { state?: string; email?: string | null } | null;
  if (error || !row?.state) return { state: "non_trovato", email: null };
  return { state: row.state, email: row.email ?? null };
}

// Il codice nel link: solo lettere e numeri, di lunghezza giusta
export const cleanInviteCode = (v: unknown): string | null => {
  const s = typeof v === "string" ? v.trim() : "";
  return /^[a-f0-9]{32,128}$/.test(s) ? s : null;
};
