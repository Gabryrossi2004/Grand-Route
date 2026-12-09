"use server";

import { langOf } from "@/lib/i18n/recipientLang";
import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import { sendMail } from "@/lib/email";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { answerHelp, matchFaq, type HelpFaq } from "@/lib/helpAi";
import { getProLang } from "@/lib/i18n/server";
import { siteOrigin } from "@/lib/areas";

// «Chiedi a Zefiro come funziona» (migrazione 0081).
// 1) risposta già data dal team, gratis; 2) Zefiro con l'AI, sul manuale; 3) se non sa, la domanda va al team.

export type HelpResult =
  | { ok: true; id: string; answer: string | null; source: "faq" | "ai" | null; forwarded: boolean }
  | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_READY = "Questa funzione ha bisogno dell'aggiornamento del database (migrazione 0081).";
// Domande con l'AI al giorno per persona: oltre, la domanda va direttamente al team
const MAX_AI_PER_DAY = 20;
const SITE = siteOrigin("pro");

const clean = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

async function askerName(): Promise<string> {
  const user = await getNetworkUser();
  if (!user) return "";
  const supabase = await createClient();
  const [{ data: company }, { data: me }] = await Promise.all([
    supabase.from("profiles").select("agency_name, full_name").eq("id", user.id).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.personId).maybeSingle(),
  ]);
  const c = company as { agency_name?: string | null; full_name?: string | null } | null;
  const person = (me as { full_name?: string | null } | null)?.full_name?.trim() || "";
  const firm = c?.agency_name?.trim() || "";
  return [person, firm && firm !== person ? firm : ""].filter(Boolean).join(" · ") || c?.full_name || "";
}

// Avvisa il team (email all'indirizzo messo su Vercel come HELP_NOTIFY_EMAIL): mai bloccante
async function notifyTeam(question: string, who: string, page: string | null, kind: "domanda" | "idea") {
  const to = process.env.HELP_NOTIFY_EMAIL;
  if (!to) return;
  const what = kind === "idea" ? "Nuova idea" : "Nuova domanda";
  const link = `${SITE}/dashboard/admin/domande`;
  const esc = (s: string) => s.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch] as string);
  try {
    await sendMail({
      to,
      subject: `${what} per il team: «${question.slice(0, 60)}${question.length > 60 ? "…" : ""}»`,
      text: `${what} da ${who || "un utente"}${page ? ` (pagina ${page})` : ""}:\n\n${question}\n\nRispondi da: ${link}`,
      html: `<p>${what} da <strong>${esc(who || "un utente")}</strong>${page ? ` (pagina ${esc(page)})` : ""}:</p><blockquote>${esc(question)}</blockquote><p><a href="${link}">Rispondi dall'Amministrazione</a></p>`,
    });
  } catch {}
}

function refresh() {
  revalidatePath("/dashboard/domande");
  revalidatePath("/dashboard/admin/domande");
  revalidatePath("/dashboard", "layout");
}

export async function askHelp(input: { question: string; page?: string | null; context?: string | null }): Promise<HelpResult> {
  const question = clean(input.question, 800);
  if (question.length < 3) return { ok: false, error: await serverErr("Scrivi la tua domanda.") };
  const page = clean(input.page, 200) || null;
  const context = clean(input.context, 120) || null;
  const user = await getCachedUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const supabase = await createClient();
  const who = await askerName();

  const { data: row, error } = await supabase
    .from("help_questions")
    .insert({ question, page, context, asker_name: who || null })
    .select("id")
    .single();
  if (error || !row) return { ok: false, error: await serverErr(NOT_READY) };
  const id = (row as { id: string }).id;

  // 1) una risposta del team quasi identica: gratis e immediata
  const { data: faqRows } = await supabase.from("help_faq").select("question, answer").order("uses", { ascending: false }).limit(150);
  const faqs = (faqRows as HelpFaq[] | null) ?? [];
  const hit = matchFaq(question, faqs);
  if (hit) {
    await supabase.rpc("help_set_zefiro_answer", { p_id: id, p_answer: hit.answer, p_source: "faq", p_known: true, p_cost: 0 });
    return { ok: true, id, answer: hit.answer, source: "faq", forwarded: false };
  }

  // 2) Zefiro con l'AI, con un tetto giornaliero per persona
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("help_questions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("zefiro_source", "ai")
    .gte("created_at", since);
  let result: Awaited<ReturnType<typeof answerHelp>> = null;
  if ((count ?? 0) < MAX_AI_PER_DAY && process.env.ANTHROPIC_API_KEY) {
    try {
      result = await answerHelp({ question, page, context, faqs: faqs.slice(0, 60), lang: await getProLang() });
    } catch (e) {
      console.error("[help] risposta AI non riuscita:", e);
    }
  }
  if (result) {
    await supabase.rpc("help_set_zefiro_answer", { p_id: id, p_answer: result.answer, p_source: "ai", p_known: result.known, p_cost: result.costEur });
    if (!result.known) {
      await notifyTeam(question, who, page, "domanda");
      refresh();
    }
    return { ok: true, id, answer: result.known ? result.answer : null, source: "ai", forwarded: !result.known };
  }

  // 3) nessuna risposta: va al team
  await supabase.rpc("help_feedback", { p_id: id, p_helpful: false });
  await notifyTeam(question, who, page, "domanda");
  refresh();
  return { ok: true, id, answer: null, source: null, forwarded: true };
}

// «Mi è stato utile» / «Non basta: chiedi al team»
export async function helpFeedback(id: string, helpful: boolean): Promise<{ ok: boolean }> {
  if (!UUID.test(id)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("help_feedback", { p_id: id, p_helpful: helpful });
  if (error) return { ok: false };
  if (!helpful) {
    const { data } = await supabase.from("help_questions").select("question, page, asker_name").eq("id", id).maybeSingle();
    const q = data as { question: string; page: string | null; asker_name: string | null } | null;
    if (q) await notifyTeam(q.question, q.asker_name ?? "", q.page, "domanda");
    refresh();
  }
  return { ok: true };
}

// Un'idea o qualcosa che manca: va dritta al team, senza AI
export async function sendIdea(input: { text: string; page?: string | null; context?: string | null }): Promise<{ ok: true } | { ok: false; error: string }> {
  const text = clean(input.text, 800);
  if (text.length < 3) return { ok: false, error: await serverErr("Scrivi la tua idea.") };
  const supabase = await createClient();
  const who = await askerName();
  const page = clean(input.page, 200) || null;
  const { error } = await supabase
    .from("help_questions")
    .insert({ question: text, kind: "idea", status: "in_attesa", page, context: clean(input.context, 120) || null, asker_name: who || null });
  if (error) return { ok: false, error: await serverErr(NOT_READY) };
  await notifyTeam(text, who, page, "idea");
  refresh();
  return { ok: true };
}

export async function markHelpSeen() {
  const supabase = await createClient();
  await supabase.rpc("help_mark_seen");
  revalidatePath("/dashboard", "layout");
}

// ---------- Team di Grand Route ----------

export async function adminAnswerHelp(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const answer = String(formData.get("answer") ?? "").trim().slice(0, 3000);
  const teach = formData.get("teach") === "on";
  const faqQuestion = clean(formData.get("faq_question"), 300);
  if (!UUID.test(id) || !answer) return;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_help_answer", { p_id: id, p_answer: answer, p_teach: teach, p_faq_question: faqQuestion });
  if (error) {
    console.error("[help] risposta del team non salvata:", error.message);
    return;
  }
  const info = data as { email?: string | null; push?: PushTarget[] } | null;
  const link = `${SITE}/dashboard/domande`;
  // Nella lingua del gestionale di chi ha fatto la domanda
  const { data: q } = await supabase.from("help_questions").select("user_id").eq("id", id).maybeSingle();
  const en = (await langOf(supabase, (q as { user_id?: string } | null)?.user_id)) === "en";
  try {
    if (info?.push?.length) {
      const { expiredEndpoints } = await sendPushToTargets(info.push, { title: en ? "The Grand Route team has replied" : "Il team di Grand Route ti ha risposto", body: answer.slice(0, 140), url: "/dashboard/domande" });
      if (expiredEndpoints.length) await supabase.from("push_subscriptions").delete().in("endpoint", expiredEndpoints);
    }
    if (info?.email) {
      const esc = (s: string) => s.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch] as string);
      await sendMail({
        to: info.email,
        subject: en ? "Grand Route has answered your question" : "Grand Route ha risposto alla tua domanda",
        text: en
          ? `Hello, here is the Grand Route team's answer:\n\n${answer}\n\nYou'll also find it here: ${link}`
          : `Ciao, ecco la risposta del team di Grand Route:\n\n${answer}\n\nLa trovi anche qui: ${link}`,
        html: `<p>${en ? "Hello, here is the Grand Route team's answer:" : "Ciao, ecco la risposta del team di Grand Route:"}</p><blockquote>${esc(answer).replace(/\n/g, "<br>")}</blockquote><p><a href="${link}">${en ? "Your questions" : "Le tue domande"}</a></p>`,
      });
    }
  } catch (e) {
    console.error("[help] avviso non inviato:", e);
  }
  refresh();
}

export async function adminCloseHelp(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  await supabase.from("help_questions").update({ status: "chiusa" }).eq("id", id);
  refresh();
}

export async function adminDeleteFaq(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  await supabase.from("help_faq").delete().eq("id", id);
  refresh();
}
