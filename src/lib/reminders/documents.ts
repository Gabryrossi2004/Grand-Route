import type { SupabaseClient } from "@supabase/supabase-js";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { sendMail } from "@/lib/email";
import { docKindLabel } from "@/lib/network/documents";
import { siteOrigin } from "@/lib/areas";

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
  for (const r of (data as Row[] | null) ?? []) {
    const what = `${r.title}${r.kind === "altro" ? "" : ` (${docKindLabel(r.kind).toLowerCase()})`}`;
    const when = r.days_left > 1 ? `scade tra ${r.days_left} giorni, il ${it(r.expires_on)}` : r.days_left === 1 ? `scade domani, il ${it(r.expires_on)}` : r.days_left === 0 ? `scade oggi, il ${it(r.expires_on)}` : `è scaduto il ${it(r.expires_on)}`;
    const title = r.days_left < 0 ? "Documento scaduto" : r.days_left === 0 ? "Documento in scadenza oggi" : "Documento in scadenza";
    const body = `${what}: ${when}.`;
    try {
      if (r.push.length) await sendPushToTargets(r.push as PushTarget[], { title, body, url: "/rete/documenti" });
      if (r.email && r.email.includes("@")) {
        await sendMail({
          to: r.email,
          subject: `${title}: ${r.title}`,
          text: `${body}\n\nRinnovalo e aggiorna la data su Grand Route: ${link}`,
          html: `<p>${safe(body)}</p><p>Rinnovalo e aggiorna la data su Grand Route: <a href="${link}">Documenti e scadenze</a></p>`,
        });
      }
      sent++;
    } catch (e) {
      console.error("[cron] promemoria documento:", (e as Error).message);
    }
  }
  return sent;
}
