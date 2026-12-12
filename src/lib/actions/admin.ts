"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

// Sospende (con un motivo) o riattiva (motivo vuoto) un account. Solo amministratori: lo controlla anche il database.
export async function setUserSuspended(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const id = String(formData.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  await supabase.rpc("admin_set_suspended", { p_user: id, p_reason: reason });
  revalidatePath("/dashboard/admin/utenti");
  revalidatePath("/dashboard/admin");
}

// Toglie la verifica in due passaggi di un account (telefono perso) e chiude le sue sessioni. Solo amministratori.
export async function resetUserMfa(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const id = String(formData.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  await supabase.rpc("admin_reset_mfa", { p_user: id });
  revalidatePath("/dashboard/admin/utenti");
  revalidatePath("/dashboard/admin/registro");
}

// Chiude l'account di un professionista che l'ha chiesto (migrazione 0092)
export async function closeAccount(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const id = String(formData.get("user_id") ?? "");
  if (!UUID.test(id)) return;
  await supabase.rpc("admin_close_account", { p_user: id });
  revalidatePath("/dashboard/admin/eliminazioni");
  revalidatePath("/dashboard/admin/registro");
}

export async function handleReport(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const id = String(formData.get("report_id") ?? "");
  const action = String(formData.get("action") ?? "");
  if (!UUID.test(id) || !["gestita", "rimuovi", "riapri"].includes(action)) return;
  await supabase.rpc("admin_handle_report", { p_id: id, p_action: action });
  revalidatePath("/dashboard/admin/segnalazioni");
  revalidatePath("/dashboard/admin");
}

// Profili di prova per vedere il sito «pieno»: si creano e si tolgono da Amministrazione
export async function createDemoData(): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("admin_demo_create");
  // profili delle nuove famiglie di fornitori (senza la migrazione 0085 si salta)
  await supabase.rpc("admin_demo_add_families");
  await supabase.rpc("admin_log_write", { p_action: "demo_crea", p_target: null, p_label: "Profili di prova", p_detail: null });
  revalidatePath("/dashboard/admin");
}

export async function removeDemoData(): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("admin_demo_remove");
  await supabase.rpc("admin_log_write", { p_action: "demo_rimuovi", p_target: null, p_label: "Profili di prova", p_detail: null });
  revalidatePath("/dashboard/admin");
}

// Registrazioni su invito (migrazione 0086): link personali per la fase di prova
export async function createSignupInvite(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim().slice(0, 200);
  const days = Math.min(60, Math.max(1, Number(formData.get("days")) || 14));
  const { error } = await supabase.rpc("admin_signup_invite_create", { p_email: email, p_note: note, p_days: days });
  if (!error) await supabase.rpc("admin_log_write", { p_action: "invito_crea", p_target: null, p_label: email.slice(0, 200), p_detail: `Valido ${days} giorni${note ? ` · ${note}` : ""}` });
  revalidatePath("/dashboard/admin/inviti");
}

export async function revokeSignupInvite(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const { error } = await supabase.rpc("admin_signup_invite_revoke", { p_id: id });
  if (!error) await supabase.rpc("admin_log_write", { p_action: "invito_revoca", p_target: null, p_label: "Invito alla registrazione", p_detail: null });
  revalidatePath("/dashboard/admin/inviti");
}

export async function setSignupInviteOnly(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const on = formData.get("on") === "1";
  const { error } = await supabase.rpc("admin_signup_set_invite_only", { p_on: on });
  if (!error) await supabase.rpc("admin_log_write", { p_action: "solo_invito", p_target: null, p_label: "Registrazione", p_detail: on ? "Solo su invito: acceso" : "Aperta a tutti" });
  revalidatePath("/dashboard/admin/inviti");
  revalidatePath("/signup");
}

// Obbligo del secondo passaggio per i professionisti nel database (migrazione 0097). Va acceso insieme a MFA_REQUIRED_PRO=1
// su Vercel: lo controlla il database (solo amministratori, dopo il codice) e lo scrive nel registro delle azioni.
export async function setMfaRequiredPro(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const on = String(formData.get("on") ?? "") === "1";
  await supabase.rpc("admin_set_mfa_required_pro", { p_on: on });
  revalidatePath("/dashboard/admin");
}
