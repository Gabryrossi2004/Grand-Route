import { senderName } from "@/lib/senderName";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendMail } from "@/lib/email";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { siteOrigin } from "@/lib/areas";
import { langsOf } from "@/lib/i18n/recipientLang";

type Target = {
  invoice_id: string;
  number: string;
  issue_date: string;
  due_date: string;
  days_overdue: number;
  stage: number;
  residuo: number;
  currency: string;
  seller_id: string;
  seller_name: string;
  seller_email: string | null;
  buyer_id: string;
  buyer_email: string;
};

const it = (d: string) => d.split("-").reverse().join("/");
const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] as string);

// Solleciti automatici: 1, 7, 15 e 30 giorni dopo la scadenza, solo per l'importo ancora da pagare.
// Al cliente: email (risposta al fornitore) e notifica; al fornitore: una notifica che il sollecito è partito.
export async function sendInvoiceReminders(supabase: SupabaseClient, secret: string): Promise<number> {
  const { data, error } = await supabase.rpc("network_invoice_reminder_targets", { p_secret: secret });
  if (error) {
    if (!/function|does not exist|schema cache/i.test(error.message)) console.error("[cron] solleciti fatture:", error.message);
    return 0;
  }
  const site = siteOrigin("pro");
  let sent = 0;
  const rows = (data ?? []) as Target[];
  const langs = await langsOf(supabase, rows.flatMap((t) => [t.buyer_id, t.seller_id]), secret);
  for (const t of rows) {
    const en = langs.get(t.buyer_id) === "en";
    const sellerEn = langs.get(t.seller_id) === "en";
    if (!(Number(t.residuo) > 0)) {
      await supabase.rpc("network_invoice_mark_reminded", { p_secret: secret, p_id: t.invoice_id, p_stage: t.stage });
      continue;
    }
    const amountIn = (english: boolean) => `${english ? Number(t.residuo).toFixed(2) : Number(t.residuo).toFixed(2).replace(".", ",")} ${t.currency}`;
    const amount = amountIn(en);
    const link = `${site}/dashboard/ordini/fatture/${t.invoice_id}`;
    const text = en
      ? `${t.stage >= 3 ? "According to our records," : "This is a reminder that"} invoice no. ${t.number} of ${it(t.issue_date)} from ${t.seller_name}, due on ${it(t.due_date)}, is still unpaid: ${amount}.\n` +
        `If you have already paid, mark the invoice as paid on Grand Route (so the reminders stop). For any questions, reply to this email: it goes straight to the supplier.`
      : `${t.stage >= 3 ? "Secondo i nostri dati" : "Ti ricordiamo che"} la fattura n. ${t.number} del ${it(t.issue_date)} di ${t.seller_name}, scaduta il ${it(t.due_date)}, risulta ancora da pagare: ${amount}.\n` +
        `Se hai già pagato, segnala la fattura come pagata su Grand Route (così il sollecito non arriva più). Per qualsiasi dubbio rispondi a questa email: arriva direttamente al fornitore.`;
    const mail = await sendMail({
      to: t.buyer_email,
      subject: en
        ? `Payment reminder – invoice no. ${t.number} of ${it(t.issue_date)} (${t.seller_name})`
        : `Sollecito di pagamento – fattura n. ${t.number} del ${it(t.issue_date)} (${t.seller_name})`,
      text: `${text}\n\n${en ? "Open the invoice" : "Apri la fattura"}: ${link}`,
      html: `<p>${esc(text).replace(/\n/g, "<br>")}</p><p><a href="${link}">${en ? "Open the invoice on Grand Route" : "Apri la fattura su Grand Route"}</a></p>`,
      replyTo: t.seller_email,
      fromName: senderName(t.seller_name),
    });
    const { data: buyerTargets } = await supabase.rpc("network_user_push_targets", { p_secret: secret, p_user: t.buyer_id });
    if ((buyerTargets as PushTarget[] | null)?.length)
      await sendPushToTargets(buyerTargets as PushTarget[], { title: en ? "Invoice overdue" : "Fattura scaduta", body: en ? `Invoice ${t.number} from ${t.seller_name}: ${amount} to pay` : `Fattura ${t.number} di ${t.seller_name}: ${amount} da pagare`, url: `/dashboard/ordini/fatture/${t.invoice_id}` });
    const { data: sellerTargets } = await supabase.rpc("network_user_push_targets", { p_secret: secret, p_user: t.seller_id });
    if ((sellerTargets as PushTarget[] | null)?.length)
      await sendPushToTargets(sellerTargets as PushTarget[], { title: sellerEn ? "Reminder sent" : "Sollecito inviato", body: sellerEn ? `Invoice ${t.number}: ${t.days_overdue} days overdue, ${amountIn(true)}` : `Fattura ${t.number}: scaduta da ${t.days_overdue} giorni, ${amountIn(false)}`, url: `/rete/fatture/${t.invoice_id}` });
    // si segna anche se l'email non parte (es. servizio email non configurato), per non ripetere ogni giorno
    await supabase.rpc("network_invoice_mark_reminded", { p_secret: secret, p_id: t.invoice_id, p_stage: t.stage });
    if (mail.ok) sent++;
  }
  return sent;
}
