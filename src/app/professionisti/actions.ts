"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MFA_PATH, SECURITY_PATH, hasNoSecondStep, mfaRequiredForPros, needsSecondStep } from "@/lib/mfa";
import { finishLogin, isProByMeta } from "@/lib/loginFinish";

export type ProLoginState = { error?: string; otherDoor?: boolean } | undefined;

// Accesso dei professionisti del turismo. Entrano solo account professionali: un cliente o un viaggiatore viene
// rimandato alla sua porta (l'area clienti), senza restare collegato qui.
export async function professionalLogin(_prev: ProLoginState, formData: FormData): Promise<ProLoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  // Account creato ma email non ancora confermata: lo si dice chiaramente (non è la password sbagliata)
  if (error && (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)))
    return { error: await serverErr("Devi ancora confermare l'email: apri il messaggio di Grand Route che ti abbiamo mandato (guarda anche nello spam) e premi il link.") };
  if (error || !data.user) return { error: await serverErr("Email o password non corrette.") };

  // Prima il secondo passaggio, poi i dati: con la regola del database (migrazione 0095) chi ha attivato il secondo
  // passaggio non vede nessun dato finché non scrive il codice. Gli ultimi passi li fa /verifica dopo il codice.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(data.session?.access_token);
  if (needsSecondStep(aal)) redirect(`${MFA_PATH}?porta=pro&next=${encodeURIComponent(next)}`);
  // Obbligatoria per i professionisti (MFA_REQUIRED_PRO=1) e non ancora attivata: prima la attiva (poi «Sicurezza» finisce l'accesso)
  if (mfaRequiredForPros() && hasNoSecondStep(aal) && isProByMeta(data.user.user_metadata))
    redirect(`${SECURITY_PATH}?obbligatoria=1&next=${encodeURIComponent(next)}`);
  const outcome = await finishLogin(supabase, "pro", next);
  if ("error" in outcome) return outcome;
  if (mfaRequiredForPros() && hasNoSecondStep(aal)) redirect(`${SECURITY_PATH}?obbligatoria=1`);
  redirect(outcome.to);
}
