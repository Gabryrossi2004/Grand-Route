import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { sendMail } from "@/lib/email";
import { DOC_KINDS, docKindLabel } from "@/lib/network/documents";
import { siteOrigin } from "@/lib/areas";
import { langsOf } from "@/lib/i18n/recipientLang";
import { makeT } from "@/lib/i18n/texts";
import { DOCS_TEXTS } from "@/components/network/documents.texts";

type Row = { document_id: string; user_id: string; email: string | null; title: string; kind: string; expires_on: string; days_left: number; stage: "30" | "7" | "0"; push: { endpoint: string; p256dh: string; auth_key: string }[] };

const it = (d: string) => d.split("-").reverse().join("/");
const safe = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] as string);

// Promemoria dei documenti dei fornitori (patente, assicurazione…): 30 giorni prima, 7 giorni prima e alla scadenza.
// Ogni promemoria viene prenotato dal database e non si ripete. Senza la migrazione 0083 non parte nulla.
export async function sendDocumentReminders(supabase: SupabaseClient, secret: string): Promise<number> {
  const { data, error } = await supabase.rpc("network_document_reminder_targets", { p_secret: secret });
  if (error) {
    console.error("[cron] documenti in scadenza:", error.message);
    return 0;
  }
  const site = siteOrigin("pro");
  const link = `${site}/rete/documenti`;
  let sent = 0;
  const rows = (data as Row[] | null) ?? [];
  const langs = await langsOf(supabase, rows.map((r) => r.user_id), secret);
  for (const r of rows) {
    const en = langs.get(r.user_id) === "en";
    const kindLabel = !en ? docKindLabel(r.kind) : DOC_KINDS.some((k) => k.value === r.kind) ? makeT(DOCS_TEXTS, "en")(`k_${r.kind}` as "k_altro") : "Document";
    const what = `${r.title}${r.kind === "altro" ? "" : ` (${kindLabel.toLowerCase()})`}`;
    const d = it(r.expires_on);
    const when = en
      ? r.days_left > 1 ? `expires in ${r.days_left} days, on ${d}` : r.days_left === 1 ? `expires tomorrow, ${d}` : r.days_left === 0 ? `expires today, ${d}` : `expired on ${d}`
      : r.days_left > 1 ? `scade tra ${r.days_left} giorni, il ${d}` : r.days_left === 1 ? `scade domani, il ${d}` : r.days_left === 0 ? `scade oggi, il ${d}` : `è scaduto il ${d}`;
    const title = en
      ? r.days_left < 0 ? "Document expired" : r.days_left === 0 ? "Document expiring today" : "Document expiring soon"
      : r.days_left < 0 ? "Documento scaduto" : r.days_left === 0 ? "Documento in scadenza oggi" : "Documento in scadenza";
    const body = `${what}: ${when}.`;
    const renew = en ? "Renew it and update the date on Grand Route:" : "Rinnovalo e aggiorna la data su Grand Route:";
    try {
      if (r.push.length) await sendPushToTargets(r.push as PushTarget[], { title, body, url: "/rete/documenti" });
      if (r.email && r.email.includes("@")) {
        await sendMail({
          to: r.email,
          subject: `${title}: ${r.title}`,
          text: `${body}\n\n${renew} ${link}`,
          html: `<p>${safe(body)}</p><p>${renew} <a href="${link}">${en ? "Documents and expiry dates" : "Documenti e scadenze"}</a></p>`,
        });
      }
      sent++;
    } catch (e) {
      console.error("[cron] promemoria documento:", (e as Error).message);
    }
  }
  return sent;
}
