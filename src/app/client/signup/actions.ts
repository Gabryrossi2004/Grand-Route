"use server";

import { rememberAccount } from "@/lib/knownAccount";
import { createClient } from "@/lib/supabase/server";
import { mailLangData } from "@/lib/i18n/mailLang";
import { getT } from "@/lib/i18n/server";

export async function clientSignup(
  _prevState: { error?: string; success?: boolean; email?: string } | undefined,
  formData: FormData,
) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "");

  const { t, lang } = await getT();
  if (password.length < 8) {
    return { error: t("auth.passwordShort"), email };
  }

  if (!formData.get("acceptTerms")) {
    return { error: t("auth.mustAccept"), email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // account_kind: il database sa subito che è un cliente (non un professionista): serve anche alle registrazioni su invito
    options: { data: { full_name: fullName, account_kind: "client", ...mailLangData(lang) } },
  });

  if (error) {
    return { error: error.message, email };
  }
  // Email già registrata: Supabase non dà errore (per non rivelare chi è iscritto) ma restituisce un utente senza
  // identità e NON cambia la password. Senza questo controllo la persona crede di essersi registrata, poi all'accesso
  // legge «Email o password non corrette».
  if (data.user && (data.user.identities ?? []).length === 0) {
    await rememberAccount(email);
    return { error: t("auth.emailTaken"), email };
  }

  // Se la conferma email non è richiesta, signUp crea già una sessione
  // attiva: colleghiamo subito le schede cliente corrispondenti, invece di
  // aspettare un login separato che potrebbe non arrivare mai.
  await supabase.rpc("claim_client_profiles");
  // Marca l'account come cliente SOLO qui, alla registrazione: mai ad ogni
  // login (vedi 0023_fix_is_professional_on_login.sql).
  await supabase.rpc("mark_current_user_as_client");

  await rememberAccount(email);
  return { success: true, email };
}
