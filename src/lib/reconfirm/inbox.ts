import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReplyOutcome } from "./readReply";

// Riconferme mandate dal sito con le risposte dei fornitori: le mostrano l'Operativo e la Posta.

export type SupplierReply = { id: string; from: string; body: string; outcome: ReplyOutcome; applied: number; at: string; read: boolean };
export type AskedService = { id: string; service_date: string; meeting_time?: string | null; meeting_point?: string | null; pax?: string | null; service?: string | null };
export type ReconfirmMail = { id: string; supplier: string; to: string; at: string; rowIds: string[]; days: string[]; services: AskedService[]; replies: SupplierReply[] };

/** Le ultime 300 dell'agenzia, dalla più recente. Se manca la migrazione 0112: niente. */
export async function loadReconfirmMails(supabase: SupabaseClient, companyId: string, only: { since?: string; id?: string } = {}): Promise<ReconfirmMail[]> {
  let query = supabase
    .from("ops_reconfirm_mails")
    .select("id, supplier, to_email, services, created_at, ops_reconfirm_replies(id, from_email, body, outcome, applied, read_at, created_at)")
    .eq("owner_id", companyId)
    .eq("status", "inviata");
  if (only.since) query = query.gte("created_at", only.since);
  if (only.id) query = query.eq("id", only.id);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(300);
  if (error) {
    if (!/schema cache|does not exist/i.test(error.message)) console.error("[riconferme] risposte", error.message);
    return [];
  }
  type Row = {
    id: string; supplier: string; to_email: string; services: AskedService[]; created_at: string;
    ops_reconfirm_replies: { id: string; from_email: string; body: string; outcome: ReplyOutcome; applied: number; read_at: string | null; created_at: string }[];
  };
  return ((data ?? []) as Row[]).map((m) => ({
    id: m.id,
    supplier: m.supplier,
    to: m.to_email,
    at: m.created_at,
    rowIds: m.services.map((s) => s.id),
    days: [...new Set(m.services.map((s) => s.service_date))].sort(),
    services: m.services,
    replies: m.ops_reconfirm_replies
      .map((r) => ({ id: r.id, from: r.from_email, body: r.body, outcome: r.outcome, applied: r.applied, at: r.created_at, read: !!r.read_at }))
      .sort((a, b) => a.at.localeCompare(b.at)),
  }));
}

export type ReconfirmState = "confermato" | "da_leggere" | "letta" | "automatica" | "in_attesa";

/** Com'è messa una richiesta, in una parola: vince quello che l'agenzia deve ancora leggere, poi l'ultima risposta vera. */
export function reconfirmState(mail: Pick<ReconfirmMail, "replies">): ReconfirmState {
  if (mail.replies.some((r) => r.outcome === "da_leggere" && !r.read)) return "da_leggere";
  const real = mail.replies.filter((r) => r.outcome !== "automatica").at(-1);
  if (real) return real.outcome === "confermato" ? "confermato" : "letta";
  return mail.replies.length ? "automatica" : "in_attesa";
}

/** Data con cui sta nell'elenco della posta: l'ultima risposta, o l'invio se non ha ancora risposto nessuno. */
export const reconfirmWhen = (mail: ReconfirmMail): string => mail.replies.at(-1)?.at ?? mail.at;

export type MailFolderView = "inbox" | "sent" | "all" | "reconfirm" | "search";

/**
 * Quali riconferme stanno in una cartella della posta, dalla più recente. Le conversazioni con i partner arrivano a pagine:
 * «from» (compresa) e «before» (esclusa) sono le date della pagina aperta, così ogni riconferma compare in una pagina sola.
 */
export function reconfirmsFor(mails: ReconfirmMail[], view: MailFolderView, page: { from?: string; before?: string; query?: string } = {}): { mail: ReconfirmMail; when: string }[] {
  const time = (iso: string) => new Date(iso).getTime();
  const words = (page.query ?? "").toLocaleLowerCase("it").split(/\s+/).filter(Boolean);
  return mails
    .filter((m) => view !== "inbox" || m.replies.length > 0)
    .map((mail) => ({ mail, when: view === "sent" ? mail.at : reconfirmWhen(mail) }))
    .filter(({ when }) => (!page.from || time(when) >= time(page.from)) && (!page.before || time(when) < time(page.before)))
    .filter(({ mail }) => {
      if (view !== "search") return true;
      const text = [mail.supplier, mail.to, ...mail.services.map((s) => s.service ?? ""), ...mail.replies.flatMap((r) => [r.from, r.body])].join(" ").toLocaleLowerCase("it");
      return words.length > 0 && words.every((w) => text.includes(w));
    })
    .sort((a, b) => time(b.when) - time(a.when));
}
