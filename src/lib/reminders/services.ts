import { senderName } from "@/lib/senderName";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendMail } from "@/lib/email";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { bodyToHtml, buildReminder, type ReminderService } from "@/lib/reminders/template";
import { siteOrigin } from "@/lib/areas";
import { langsOf, type Lang } from "@/lib/i18n/recipientLang";

type Target = {
  seller_id: string;
  seller_name: string;
  seller_email: string | null;
  buyer_id: string;
  buyer_name: string;
  buyer_email: string;
  services: ReminderService[];
  tpl_subject: string | null;
  tpl_intro: string | null;
  tpl_outro: string | null;
};

const site = () => siteOrigin("pro");
const romeToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

// Invia l'email di riconferma del fornitore all'agenzia: a nome del fornitore, le risposte arrivano a lui
export async function deliverReminder(p: { to: string; subject: string; body: string; sellerId: string; sellerName: string; sellerEmail: string | null; lang?: Lang }) {
  const link = `${site()}/rete/posta/nuovo?a=${p.sellerId}`;
  const label = p.lang === "en" ? "Reply on Grand Route" : "Rispondi su Grand Route";
  return sendMail({
    to: p.to,
    subject: p.subject,
    text: `${p.body}\n\n${label}: ${link}`,
    html: bodyToHtml(p.body, { url: link, label }),
    replyTo: p.sellerEmail,
    fromName: senderName(p.sellerName),
  });
}

type Recipient = { personId: string | null; email: string; services: ReminderService[] };

// Le persone che ricevono le riconferme di un'agenzia, con i servizi di ciascuna.
// Senza la migrazione 0078 (o se qualcosa va storto) resta il comportamento di prima: un'email all'agenzia con tutto.
async function routeRecipients(supabase: SupabaseClient, secret: string, t: Pick<Target, "buyer_id" | "buyer_email" | "services">): Promise<Recipient[]> {
  const fallback: Recipient[] = [{ personId: null, email: t.buyer_email, services: t.services }];
  const { data, error } = await supabase.rpc("team_reconfirm_recipients", { p_secret: secret, p_buyer: t.buyer_id, p_orders: t.services.map((x) => x.id) });
  if (error || !Array.isArray(data) || data.length === 0) return fallback;
  const rows = (data as { person_id: string; email: string; order_ids: string[] }[])
    .map((r) => ({ personId: r.person_id, email: r.email, services: t.services.filter((x) => r.order_ids.includes(x.id)) }))
    .filter((r) => r.email && r.services.length > 0);
  return rows.length ? rows : fallback;
}

// Promemoria della sera prima, chiamato dall'attività programmata dopo le 16:00.
// - Modalità automatica: una email in blocco per ogni agenzia che non ha riconfermato (testo del fornitore o standard).
// - Modalità «lo rivedo io»: nessuna email, ma un avviso al fornitore, che trova le bozze nella sua Agenda.
export async function sendServiceReminders(
  supabase: SupabaseClient,
  secret: string,
): Promise<{ agencies: number; services: number; emails: number; notices: number }> {
  const out = { agencies: 0, services: 0, emails: 0, notices: 0 };
  const { data, error } = await supabase.rpc("network_service_reminder_targets", { p_secret: secret });
  if (error) {
    if (!/function|does not exist|schema cache/i.test(error.message)) console.error("[cron] promemoria servizi:", error.message);
    return out;
  }
  const today = romeToday();
  for (const t of (data ?? []) as Target[]) {
    out.agencies++;
    out.services += t.services.length;
    // L'email è del fornitore: nella sua lingua (come la vede nelle bozze). Le notifiche: nella lingua di chi le riceve.
    const langs = await langsOf(supabase, [t.seller_id, t.buyer_id], secret);
    const sellerLang = langs.get(t.seller_id) ?? "it";
    const buyerEn = langs.get(t.buyer_id) === "en";
    // A chi va l'email: nell'agenzia con un team, secondo lo Smistamento (chi segue la pratica, l'addetto, i titolari)
    const recipients = await routeRecipients(supabase, secret, t);
    for (const rcp of recipients) {
      const mail = buildReminder({ seller: t.seller_name, buyer: t.buyer_name, today, lang: sellerLang }, rcp.services, { subject: t.tpl_subject, intro: t.tpl_intro, outro: t.tpl_outro });
      const sent = await deliverReminder({ to: rcp.email, subject: mail.subject, body: mail.body, sellerId: t.seller_id, sellerName: t.seller_name, sellerEmail: t.seller_email, lang: sellerLang });
      if (sent.ok) out.emails++;
      else console.error("[cron] promemoria servizi: email non inviata a", t.buyer_id, sent.error);
      const k = rcp.services.length;
      const { data: buyerTargets } = rcp.personId
        ? await supabase.rpc("team_person_push_targets", { p_secret: secret, p_person: rcp.personId })
        : await supabase.rpc("network_user_push_targets", { p_secret: secret, p_user: t.buyer_id });
      if ((buyerTargets as PushTarget[] | null)?.length)
        await sendPushToTargets(buyerTargets as PushTarget[], {
          title: buyerEn ? "Service reconfirmation" : "Riconferma dei servizi",
          body: buyerEn
            ? `${t.seller_name} asks you to reconfirm ${k} ${k === 1 ? "service" : "services"}: check your email`
            : `${t.seller_name} chiede di riconfermare ${k} ${k === 1 ? "servizio" : "servizi"}: guarda la tua email`,
          url: "/rete/posta",
        });
    }
    const n = t.services.length;
    const { data: sellerTargets } = await supabase.rpc("network_user_push_targets", { p_secret: secret, p_user: t.seller_id });
    if ((sellerTargets as PushTarget[] | null)?.length)
      await sendPushToTargets(sellerTargets as PushTarget[], {
        title: sellerLang === "en" ? "Reminder sent" : "Promemoria inviato",
        body:
          sellerLang === "en"
            ? `${t.buyer_name} hadn't reconfirmed yet: an email with ${n} ${n === 1 ? "service" : "services"} was sent on your behalf`
            : `${t.buyer_name} non aveva ancora riconfermato: email con ${n} ${n === 1 ? "servizio" : "servizi"} inviata a tuo nome`,
        url: "/rete/agenda",
      });
  }

  // fornitori in modalità «lo rivedo io»: un avviso al giorno
  const { data: notices } = await supabase.rpc("network_service_reminder_manual_targets", { p_secret: secret });
  const noticeRows = (notices ?? []) as { seller_id: string; agencies: number; services: number }[];
  const noticeLangs = await langsOf(supabase, noticeRows.map((n) => n.seller_id), secret);
  for (const n of noticeRows) {
    const en = noticeLangs.get(n.seller_id) === "en";
    const { data: sellerTargets } = await supabase.rpc("network_user_push_targets", { p_secret: secret, p_user: n.seller_id });
    if ((sellerTargets as PushTarget[] | null)?.length) {
      await sendPushToTargets(sellerTargets as PushTarget[], {
        title: en ? "Reconfirmations to request" : "Riconferme da chiedere",
        body: en
          ? `${n.agencies} ${n.agencies === 1 ? "agency hasn't" : "agencies haven't"} reconfirmed yet (${n.services} ${n.services === 1 ? "service" : "services"}): review and send the emails`
          : `${n.agencies} ${n.agencies === 1 ? "agenzia non ha" : "agenzie non hanno"} ancora riconfermato (${n.services} ${n.services === 1 ? "servizio" : "servizi"}): rivedi e invia le email`,
        url: "/rete/agenda",
      });
      out.notices++;
    }
  }
  return out;
}
