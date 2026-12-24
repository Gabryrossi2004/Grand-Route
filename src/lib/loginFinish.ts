import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverErr } from "@/lib/i18n/serverErrors";
import { syncMailLang } from "@/lib/i18n/mailLang";
import { getProLang, getProT } from "@/lib/i18n/server";
import { LANG_COOKIE } from "@/lib/i18n";
import { decideAccess, safeNext } from "@/lib/areas";
import { TEAM_INVITE_PATH } from "@/lib/teamInvite";
import { parsePersonalLayout } from "@/lib/personalLayout";
import { myClientRows } from "@/lib/clientTrips";

// Gli ultimi passi dell'accesso, quelli che leggono i dati dell'account (profilo, inviti, scheda cliente…).
//
// Con la regola del database sulla verifica in due passaggi (migrazione 0097) chi ha attivato il secondo passaggio NON vede
// nessun dato finché non scrive il codice. Per questo l'accesso chiede prima il codice (se serve) e solo dopo fa questi passi:
// subito, nelle azioni di accesso, se il codice non serve; altrimenti dalla pagina /verifica (o da «Sicurezza» quando il
// secondo passaggio è obbligatorio e va attivato), appena il codice è stato accettato.

export type LoginDoor = "pro" | "client";
export type LoginOutcome = { to: string } | { error: string; otherDoor?: boolean };

type Flags = { is_professional?: boolean | null; is_traveler?: boolean | null; ai_preferences?: unknown } | null;

// Professionisti: entrano solo account professionali; poi invito del collega, invito nel team, lingua e pagina di partenza.
async function finishPro(supabase: SupabaseClient, next: string | null | undefined): Promise<LoginOutcome> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const { data: profile } = await supabase.from("profiles").select("is_professional, is_traveler, ai_preferences").eq("id", user.id).maybeSingle();
  const flags = profile as Flags;
  const decision = decideAccess("pro", { is_professional: flags?.is_professional ?? null, is_traveler: flags?.is_traveler ?? null, has_client_link: false });
  if (!decision.ok) {
    await supabase.auth.signOut();
    return { error: await serverErr("Questo account è di un cliente o di un viaggiatore, non di un professionista del turismo."), otherDoor: true };
  }
  // Chi si è registrato dal link di un collega: lega l'invito (una volta sola; senza la migrazione 0074 non succede nulla)
  await supabase.rpc("claim_referral");
  // Chi si è registrato dall'invito di un'agenzia entra nel suo team (senza la migrazione 0075 non succede nulla)
  const teamToken = (user.user_metadata as { team_invite?: unknown } | null)?.team_invite;
  if (typeof teamToken === "string" && teamToken) {
    const { data: outcome } = await supabase.rpc("accept_team_invite");
    if (typeof outcome === "string" && !["none", "ok", "gia_membro", "usato"].includes(outcome)) {
      // invito non valido (scaduto, email diversa, account con dati…): si spiega una volta sola e si toglie il codice
      await supabase.auth.updateUser({ data: { team_invite: null } });
      return { to: `${TEAM_INVITE_PATH}/${encodeURIComponent(teamToken)}?esito=${outcome}` };
    }
  }
  // Pagina di partenza scelta in Impostazioni → Il tuo gestionale (solo se si entra nel gestionale, senza un link preciso)
  const personal = parsePersonalLayout(flags?.ai_preferences);
  // Lingua scelta in Impostazioni → Il tuo gestionale: torna anche su un computer nuovo
  if (personal.lang) {
    (await cookies()).set(LANG_COOKIE, personal.lang, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
    await syncMailLang(supabase, user, personal.lang);
  }
  return { to: safeNext("pro", next) ?? (decision.to === "/dashboard" ? personal.start : decision.to) };
}

// Clienti e viaggiatori: collega le schede cliente con la stessa email, poi ognuno nella sua area.
async function finishClient(supabase: SupabaseClient, next: string | null | undefined): Promise<LoginOutcome> {
  const { t } = await getProT();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return { error: t("auth.wrongCredentials") };
  // Collega in automatico questo account a ogni scheda cliente (di qualunque agenzia) con la stessa email:
  // così, anche se l'agenzia ha aggiunto il viaggio dopo la registrazione, lo vedi appena accedi.
  await supabase.rpc("claim_client_profiles");
  const [{ data: profile }, { data: link }] = await Promise.all([
    supabase.from("profiles").select("is_professional, is_traveler, ai_preferences").eq("id", user.id).maybeSingle(),
    myClientRows<{ id: string }>(supabase, user.id, "id").then((rows) => ({ data: rows[0] ?? null })),
  ]);
  const flags = profile as Flags;
  const decision = decideAccess("client", { is_professional: flags?.is_professional ?? null, is_traveler: flags?.is_traveler ?? null, has_client_link: !!link });
  if (!decision.ok) {
    await supabase.auth.signOut();
    return { error: t("auth.wrongAreaPro"), otherDoor: true };
  }
  // Lingua scelta dal cliente o dal viaggiatore: torna anche su un telefono nuovo
  const saved = parsePersonalLayout(flags?.ai_preferences).lang;
  if (saved) (await cookies()).set(LANG_COOKIE, saved, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  // Chi vede il sito in inglese perché ha il browser in inglese non ha mai toccato il pulsante IT | EN: si segna adesso,
  // così anche notifiche ed email gli arrivano in inglese
  const lang = saved ?? (await getProLang());
  if (!saved && lang === "en")
    await supabase.from("profiles").update({ ai_preferences: { ...((flags?.ai_preferences as object | null) ?? {}), ui_lang: "en" } }).eq("id", user.id);
  await syncMailLang(supabase, user, lang);
  return { to: safeNext("client", next) ?? decision.to };
}

export async function finishLogin(supabase: SupabaseClient, door: LoginDoor, next: string | null | undefined): Promise<LoginOutcome> {
  return door === "pro" ? finishPro(supabase, next) : finishClient(supabase, next);
}

// Professionista secondo i dati del token (gli stessi che usano il middleware e «Sicurezza»): non legge il database
export function isProByMeta(meta: unknown): boolean {
  const m = (meta ?? {}) as { account_kind?: string; business_kind?: string };
  return m.account_kind !== "traveler" && Boolean(m.business_kind);
}
