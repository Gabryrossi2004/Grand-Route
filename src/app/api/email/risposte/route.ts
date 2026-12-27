import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { RESEND_API, sendMail } from "@/lib/email";
import { bodyToHtml } from "@/lib/reminders/template";
import { siteOrigin } from "@/lib/areas";
import { langOf } from "@/lib/i18n/recipientLang";
import { replyDomain, tokenFrom } from "@/lib/reconfirm/config";
import { htmlToText, isAutomatic, ownWords, readReply, sameSender, type ReplyOutcome } from "@/lib/reconfirm/readReply";
import { verifyWebhook } from "@/lib/reconfirm/webhook";

// La chiama Resend quando un fornitore risponde a una riconferma (avviso «email.received», firmato). L'avviso non contiene il
// testo: si chiede a Resend. Poi: lettura senza AI, servizi segnati se è una conferma chiara, copia all'agenzia.
// Se qualcosa va storto si risponde con un errore e Resend riprova più volte nelle ore successive.

type Received = {
  from?: string;
  subject?: string | null;
  text?: string | null;
  html?: string | null;
  headers?: Record<string, unknown> | null;
  authentication?: { dmarc?: unknown } | null;
  attachments?: { filename?: string | null; content_disposition?: string | null }[] | null;
};
type Lookup = { owner_id: string; supplier: string; asked_email: string; agency: string; copy_id: string; copy_to: string | null };

const bare = (from: string) => (/<([^<>]+)>\s*$/.exec(from)?.[1] ?? from).trim().toLowerCase();
const ignored = () => NextResponse.json({ ok: true, ignored: true });
const retry = (why: string) => {
  console.error("[risposte]", why);
  return NextResponse.json({ error: "riprovare" }, { status: 503 });
};

export async function POST(request: Request) {
  const domain = replyDomain();
  if (!domain) return NextResponse.json({ error: "Non attivo" }, { status: 404 });
  const raw = await request.text();
  const h = request.headers;
  const signed = verifyWebhook(
    raw,
    { id: h.get("svix-id") ?? h.get("webhook-id"), timestamp: h.get("svix-timestamp") ?? h.get("webhook-timestamp"), signature: h.get("svix-signature") ?? h.get("webhook-signature") },
    process.env.RESEND_WEBHOOK_SECRET!,
  );
  if (!signed) return NextResponse.json({ error: "Firma non valida" }, { status: 401 });

  let event: { type?: string; data?: { email_id?: string; to?: string[]; cc?: string[]; received_for?: string[]; from?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return ignored();
  }
  const id = event.data?.email_id;
  if (event.type !== "email.received" || !id || !/^[\w-]{1,100}$/.test(id)) return ignored();
  const token = tokenFrom([...(event.data?.to ?? []), ...(event.data?.cc ?? []), ...(event.data?.received_for ?? [])], domain);
  if (!token) return ignored(); // posta indesiderata: nessuna email in più consumata

  const secret = process.env.CRON_SECRET!;
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: found, error: lookupError } = await supabase.rpc("ops_reconfirm_lookup", { p_secret: secret, p_token: token });
  if (lookupError) return retry(`richiesta: ${lookupError.message}`);
  if (!found) return ignored();
  const mail = found as Lookup;

  let email: Received;
  try {
    const answer = await fetch(`${RESEND_API}/emails/receiving/${id}`, { headers: { Authorization: `Bearer ${process.env.RESEND_READ_KEY || process.env.RESEND_API_KEY}` }, cache: "no-store" });
    if (!answer.ok) return retry(`Resend non dà il testo dell'email (${answer.status})`);
    email = (await answer.json()) as Received;
  } catch (error) {
    return retry(`Resend: ${(error as Error).message}`);
  }

  const from = bare(event.data?.from ?? email.from ?? "");
  const text = email.text?.trim() ? email.text : htmlToText(email.html ?? "");
  const files = (email.attachments ?? []).filter((a) => a.content_disposition !== "inline").map((a) => a.filename || "file");
  const own = ownWords(text).slice(0, 5000);

  let outcome: ReplyOutcome;
  if (isAutomatic(email.subject ?? "", email.headers ?? {}, from)) outcome = "automatica";
  // da solo si segna solo se chi scrive è chi ha ricevuto la richiesta, il mittente non risulta falso e non ci sono allegati da aprire
  else if (!sameSender(from, mail.asked_email) || /fail/i.test(JSON.stringify(email.authentication?.dmarc ?? "")) || files.length) outcome = "da_leggere";
  else outcome = readReply(text, [mail.agency, mail.supplier]);

  const { data: saved, error } = await supabase.rpc("ops_reconfirm_receive", {
    p_secret: secret, p_token: token, p_email_id: id, p_from: from, p_body: `${own}${files.length ? `\n\n📎 ${files.join(", ").slice(0, 500)}` : ""}`, p_outcome: outcome,
  });
  if (error) return retry(`salvataggio: ${error.message}`);
  if (!saved) return ignored(); // già arrivata
  const result = saved as { outcome: ReplyOutcome; applied: number; total: number };

  // Copia nella posta di chi ha mandato la richiesta. Se non parte, la risposta è comunque salva nell'Operativo.
  if (mail.copy_to) {
    const en = (await langOf(supabase, mail.copy_id, secret)) === "en";
    const who = mail.supplier || from;
    const n = result.total; // tutti: quelli segnati adesso e quelli già segnati prima
    const head =
      result.outcome === "confermato"
        ? en ? `${who} has reconfirmed: ${n} ${n === 1 ? "service is" : "services are"} now marked “Reconfirmed” in Operations.` : `${who} ha riconfermato: ${n} ${n === 1 ? "servizio è segnato" : "servizi sono segnati"} «Riconfermato» nell'Operativo.`
        : result.outcome === "automatica"
          ? en ? `An automatic reply arrived from ${who}: nothing has been marked.` : `Da ${who} è arrivata una risposta automatica: non è stato segnato niente.`
          : en ? `${who} has replied: please read it, the reply isn't a clear confirmation of everything.` : `${who} ha risposto: leggila tu, non è una conferma chiara di tutto.`;
    const attached = files.length ? (en ? `\n\nAttachments not forwarded (ask the supplier to send them to you): ${files.join(", ").slice(0, 500)}` : `\n\nAllegati non inoltrati (chiedi al fornitore di mandarteli): ${files.join(", ").slice(0, 500)}`) : "";
    const body = `${head}\n\n${en ? "From" : "Da"}: ${from}\n\n${own || (en ? "(empty message)" : "(messaggio vuoto)")}${attached}`;
    const link = { url: `${siteOrigin("pro")}/dashboard/operativo?riconferme=1`, label: en ? "Open reconfirmations" : "Apri le riconferme" };
    const ok = result.outcome === "confermato" ? "✓ " : "";
    const sent = await sendMail({
      to: mail.copy_to,
      subject: `${ok}${en ? "Reply from" : "Risposta di"} ${who}`.replace(/\s+/g, " ").slice(0, 200),
      text: `${body}\n\n${link.label}: ${link.url}`,
      html: bodyToHtml(body, link),
      replyTo: from || null, // rispondendo a questa copia si scrive direttamente al fornitore
      headers: { "Auto-Submitted": "auto-generated" },
    });
    if (!sent.ok) console.error("[risposte] copia non inviata:", sent.error);
  }
  return NextResponse.json({ ok: true });
}
