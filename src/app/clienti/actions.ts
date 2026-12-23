"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProT } from "@/lib/i18n/server";
import { finishLogin } from "@/lib/loginFinish";
import { MFA_PATH, needsSecondStep } from "@/lib/mfa";
import { forgetAccount, rememberAccount } from "@/lib/knownAccount";

export type ClientLoginState = { error?: string; otherDoor?: boolean; unconfirmedEmail?: string; email?: string; wrongCredentials?: boolean } | undefined;

// Accesso dei clienti: uguale per i clienti di un'agenzia e per i viaggiatori che si organizzano da soli.
// Poi ognuno va nella sua area. Un account professionale non entra da qui (ha la sua porta).
export async function clientsLogin(_prev: ClientLoginState, formData: FormData): Promise<ClientLoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "");

  const { t } = await getProT();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error && (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message))) {
    await rememberAccount(email);
    return { error: t("auth.emailNotConfirmed"), unconfirmedEmail: email, email };
  }
  // email resta scritta e, accanto all'errore, il link per creare l'account: chi arriva la prima volta spesso scrive
  // email e password qui invece di registrarsi
  if (error || !data.user) return { error: t("auth.wrongCredentials"), email, wrongCredentials: true };
  // Da qui in poi questo dispositivo sa che la persona ha un account: la prossima volta vede subito «Accedi»
  await rememberAccount(email);

  // Prima il secondo passaggio, poi i dati: con la regola del database (migrazione 0097) chi ha attivato il secondo
  // passaggio non vede nessun dato finché non scrive il codice. Gli ultimi passi li fa /verifica dopo il codice.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(data.session?.access_token);
  if (needsSecondStep(aal)) redirect(`${MFA_PATH}?porta=client&next=${encodeURIComponent(next)}`);
  const outcome = await finishLogin(supabase, "client", next);
  if ("error" in outcome) return outcome;
  redirect(outcome.to);
}

// «Non sei tu? Crea l'account»: il dispositivo smette di proporre l'accesso con l'email ricordata
export async function notMyAccount() {
  await forgetAccount();
}
