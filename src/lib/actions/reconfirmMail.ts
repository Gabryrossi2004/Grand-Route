"use server";

import { senderName } from "@/lib/senderName";
import { z } from "zod";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { sendMail } from "@/lib/email";
import { bodyToHtml } from "@/lib/reminders/template";
import { serverErr } from "@/lib/i18n/serverErrors";
import { getProLang } from "@/lib/i18n/server";
import { replyAddress, replyDomain } from "@/lib/reconfirm/config";
import { loadReconfirmMails, type ReconfirmMail } from "@/lib/reconfirm/inbox";
import { setOpsStatus } from "@/lib/actions/opsSheet";

/** left: quante email si possono ancora mandare oggi dal sito; null = funzione spenta, si usa il programma di posta. */
export type ReconfirmInbox = { left: number | null; mails: ReconfirmMail[] };

const EMPTY: ReconfirmInbox = { left: null, mails: [] };

/** Richieste dell'ultimo mese con le risposte. Se la funzione non è accesa o manca la migrazione 0112: niente. */
export async function getReconfirmInbox(): Promise<ReconfirmInbox> {
  const user = await getCachedUser();
  if (!user) return EMPTY;
  const companyId = await companyIdOf(user.id);
  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [leftRes, mails] = await Promise.all([
    replyDomain() ? supabase.rpc("ops_reconfirm_left") : Promise.resolve({ data: null, error: null }),
    loadReconfirmMails(supabase, companyId, { since }),
  ]);
  return { left: typeof leftRes.data === "number" ? leftRes.data : null, mails };
}

const input = z.object({
  rowIds: z.array(z.string().uuid()).min(1).max(200),
  supplier: z.string().trim().max(500),
  to: z.string().trim().max(320).pipe(z.email()),
  subject: z.string().trim().min(1).max(300),
  text: z.string().trim().min(1).max(20_000),
});

/** limit: per oggi gli invii dal sito sono finiti, il pulsante torna ad aprire il programma di posta. */
export async function sendReconfirmMail(raw: unknown): Promise<{ ok: true; left: number } | { ok: false; error: string; limit?: true }> {
  const parsed = input.safeParse(raw);
  const user = await getCachedUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  if (!parsed.success) return { ok: false, error: await serverErr("Controlla l'indirizzo email del fornitore e il testo.") };
  const domain = replyDomain();
  const FAILED = "L'email non è partita. Riprova, oppure usa il tuo programma di posta.";
  if (!domain) return { ok: false, error: await serverErr(FAILED) };
  const { rowIds, supplier, to, subject, text } = parsed.data;

  const supabase = await createClient();
  const companyId = await companyIdOf(user.id);
  const { data, error } = await supabase.rpc("ops_reconfirm_prepare", { p_rows: rowIds, p_supplier: supplier, p_email: to });
  const prepared = data as { id?: string; token?: string; error?: string } | null;
  if (error || !prepared?.id || !prepared.token) {
    if (error) console.error("[riconferme] preparazione", error.message);
    if (prepared?.error === "limit") return { ok: false, limit: true, error: await serverErr("Per oggi le email inviate dal sito sono finite: usa il tuo programma di posta.") };
    if (prepared?.error === "rows") return { ok: false, error: await serverErr("Alcuni servizi non sono più disponibili: ricarica la pagina.") };
    return { ok: false, error: await serverErr(prepared?.error === "email" ? "Controlla l'indirizzo email del fornitore e il testo." : FAILED) };
  }

  const { data: profile } = await supabase.from("profiles").select("agency_name, email").eq("id", companyId).maybeSingle();
  const agency = (profile?.agency_name as string | null)?.trim() || "Grand Route";
  const contact = (user.email ?? (profile?.email as string | null) ?? "").trim();
  const en = (await getProLang()) === "en";
  const note = en
    ? `To reconfirm, just reply to this email: your answer goes straight to ${agency}.${contact ? ` To send attachments, write to ${contact}.` : ""}`
    : `Per riconfermare basta rispondere a questa email: la risposta arriva a ${agency}.${contact ? ` Per inviare allegati scrivi a ${contact}.` : ""}`;
  const body = `${text}\n\n${note}`;
  const sent = await sendMail({ to, subject, text: body, html: bodyToHtml(body), replyTo: replyAddress(prepared.token, domain, agency), fromName: senderName(agency) });
  const { error: markError } = await supabase.rpc("ops_reconfirm_sent", { p_id: prepared.id, p_ok: sent.ok });
  if (markError) console.error("[riconferme] esito invio", markError.message);
  if (!sent.ok) return { ok: false, error: await serverErr(sent.error === "invalid" ? "Controlla l'indirizzo email del fornitore e il testo." : FAILED) };

  const { data: open } = await supabase.from("ops_rows").select("id").in("id", rowIds).eq("owner_id", companyId).not("status", "in", "(riconfermato,cancellato)");
  const ids = (open ?? []).map((r) => r.id as string);
  if (ids.length) await setOpsStatus(ids, "riconferma_inviata");
  const { data: left } = await supabase.rpc("ops_reconfirm_left");
  return { ok: true, left: typeof left === "number" ? left : 0 };
}

export async function markRepliesRead(ids: string[]): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = z.array(z.string().uuid()).min(1).max(200).safeParse(ids);
  const user = await getCachedUser();
  if (!user || !parsed.success) return { ok: false, error: await serverErr("Dati non validi.") };
  const supabase = await createClient();
  const { error } = await supabase
    .from("ops_reconfirm_replies")
    .update({ read_at: new Date().toISOString() })
    .in("id", parsed.data)
    .eq("owner_id", await companyIdOf(user.id));
  if (error) {
    console.error("[riconferme] letta", error.message);
    return { ok: false, error: await serverErr("Non sono riuscito a salvare. Controlla la connessione e riprova.") };
  }
  return { ok: true };
}
