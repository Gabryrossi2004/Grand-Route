"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { LANG_COOKIE } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/server";
import { decideAccess, safeNext } from "@/lib/areas";
import { MFA_PATH, SECURITY_PATH, hasNoSecondStep, mfaRequiredForPros, needsSecondStep } from "@/lib/mfa";
import { TEAM_INVITE_PATH } from "@/lib/teamInvite";
import { parsePersonalLayout } from "@/lib/personalLayout";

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

  const { data: profile } = await supabase.from("profiles").select("is_professional, is_traveler, ai_preferences").eq("id", data.user.id).maybeSingle();
  const decision = decideAccess("pro", {
    is_professional: (profile as { is_professional?: boolean | null } | null)?.is_professional ?? null,
    is_traveler: (profile as { is_traveler?: boolean | null } | null)?.is_traveler ?? null,
    has_client_link: false,
  });
  if (!decision.ok) {
    await supabase.auth.signOut();
    return { error: await serverErr("Questo account è di un cliente o di un viaggiatore, non di un professionista del turismo."), otherDoor: true };
  }
  // Chi si è registrato dal link di un collega: lega l'invito (una volta sola; senza la migrazione 0074 non succede nulla)
  await supabase.rpc("claim_referral");
  // Chi si è registrato dall'invito di un'agenzia entra nel suo team (senza la migrazione 0075 non succede nulla)
  const teamToken = (data.user.user_metadata as { team_invite?: unknown } | null)?.team_invite;
  if (typeof teamToken === "string" && teamToken) {
    const { data: outcome } = await supabase.rpc("accept_team_invite");
    if (typeof outcome === "string" && !["none", "ok", "gia_membro", "usato"].includes(outcome)) {
      // invito non valido (scaduto, email diversa, account con dati…): si spiega una volta sola e si toglie il codice
      await supabase.auth.updateUser({ data: { team_invite: null } });
      redirect(`${TEAM_INVITE_PATH}/${encodeURIComponent(teamToken)}?esito=${outcome}`);
    }
  }
  // Pagina di partenza scelta in Impostazioni → Il tuo gestionale (solo se si entra nel gestionale, senza un link preciso)
  const personal = parsePersonalLayout((profile as { ai_preferences?: unknown } | null)?.ai_preferences);
  const start = personal.start;
  // Lingua scelta in Impostazioni → Il tuo gestionale: torna anche su un computer nuovo
  if (personal.lang) (await cookies()).set(LANG_COOKIE, personal.lang, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  const target = safeNext("pro", next) ?? (decision.to === "/dashboard" ? start : decision.to);
  // Ha attivato la verifica in due passaggi: prima il codice dell'app
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(data.session?.access_token);
  if (needsSecondStep(aal)) redirect(`${MFA_PATH}?porta=pro&next=${encodeURIComponent(target)}`);
  // Obbligatoria per i professionisti (MFA_REQUIRED_PRO=1) e non ancora attivata: prima la attiva
  if (mfaRequiredForPros() && hasNoSecondStep(aal)) redirect(`${SECURITY_PATH}?obbligatoria=1`);
  redirect(target);
}
