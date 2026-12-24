"use server";

import { mailLangData } from "@/lib/i18n/mailLang";
import { getProLang } from "@/lib/i18n/server";
import { serverErr } from "@/lib/i18n/serverErrors";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanReferralCode } from "@/lib/referral";
import { isBusinessKind, isTradeKind } from "@/lib/network/kinds";
import { formToRecord, hasBusinessInput, validateNetworkProfile } from "@/lib/network/validate";
import { INVITE_MESSAGES, checkSignupInvite, cleanInviteCode, signupInviteOnly } from "@/lib/signupInvite";

type State = { error?: string; errors?: Record<string, string>; success?: boolean } | undefined;

export async function signup(_prevState: State, formData: FormData): Promise<State> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "agenzia");
  const kind = isBusinessKind(kindRaw) ? kindRaw : "agenzia";

  if (fullName.length < 2) return { error: await serverErr("Scrivi nome e cognome.") };
  if (password.length < 8) {
    return { error: await serverErr("La password deve avere almeno 8 caratteri.") };
  }
  if (!formData.get("acceptTerms")) {
    return { error: await serverErr("Devi accettare i Termini di Servizio e l'Informativa sulla Privacy.") };
  }

  // Dati dell'attività: obbligatori per i fornitori, facoltativi per agenzie e tour operator (si completano nella Rete)
  const record = formToRecord(formData);
  const referral = cleanReferralCode(formData.get("referral"));
  for (const k of ["email", "fullName", "kind", "acceptTerms", "acceptTruth", "referral", "accountMode", "signup_invite"]) delete record[k];
  const trade = isTradeKind(kind);
  // Account aziendale (con il team) o individuale: il team è per agenzie, tour operator e DMC
  const accountMode = trade && formData.get("accountMode") === "azienda" ? "azienda" : "individuale";
  let draft: Record<string, unknown> | null = null;
  if (!trade || hasBusinessInput(record)) {
    const checked = validateNetworkProfile(kind, record);
    if (!checked.ok) return { error: await serverErr("Controlla i campi evidenziati."), errors: checked.errors };
    if (!formData.get("acceptTruth")) return { error: await serverErr("Conferma che i dati dell'attività sono veritieri."), errors: { acceptTruth: "Obbligatorio." } };
    draft = record;
  }

  // Registrazione su invito (migrazione 0086): il link personale vale per questa sola email e si usa una volta
  const inviteCode = cleanInviteCode(formData.get("signup_invite"));
  if (await signupInviteOnly()) {
    if (!inviteCode) return { error: await serverErr("In questa fase la registrazione è solo su invito: apri il link personale che hai ricevuto.") };
    const check = await checkSignupInvite(inviteCode, email);
    if (check.state !== "ok") return { error: await serverErr(INVITE_MESSAGES[check.state] ?? INVITE_MESSAGES.non_trovato) };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        business_kind: kind,
        account_mode: accountMode,
        ...mailLangData(await getProLang()),
        ...(inviteCode ? { signup_invite: inviteCode } : {}),
        ...(referral ? { referral_code: referral } : {}),
        ...(draft ? { network_draft: draft } : {}),
      },
    },
  });

  if (error) {
    return { error: await serverErr(error.message) };
  }
  // Email già registrata: Supabase non dà errore e non cambia la password (utente senza identità)
  if (data.user && (data.user.identities ?? []).length === 0) {
    return { error: await serverErr("Con questa email c'è già un account. Accedi con la tua password, oppure usa «Password dimenticata?» se non la ricordi.") };
  }

  // Se la conferma dell'email è spenta l'account è già attivo: si entra subito (niente «controlla la tua email» a vuoto)
  if (data.session) redirect(trade ? "/dashboard" : "/rete/home");

  return { success: true };
}
