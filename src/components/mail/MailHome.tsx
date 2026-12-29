import Link from "next/link";
import { redirect } from "next/navigation";
import { Hand, Lock, Mail, Paperclip, PenSquare, Search, Star } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import ZefiroMailPanel from "@/components/mail/ZefiroMailPanel";
import { DEPARTMENTS, foldersFor, isFolder, mailDate, type ThreadRow } from "@/lib/mail/shared";
import { getProTexts } from "@/lib/i18n/server";
import { fill, type TFn } from "@/lib/i18n/texts";
import { MAIL_TEXTS } from "./mail.texts";
import { loadReconfirmMails, reconfirmsFor, reconfirmState, type ReconfirmMail } from "@/lib/reconfirm/inbox";
import { replyDomain } from "@/lib/reconfirm/config";
import { ReconfirmChip, reconfirmSubject } from "./reconfirmUi";

// Posta: cartelle, ricerca, elenco delle conversazioni (come una casella email).
// Con «riconferme» (il gestionale dell'agenzia) ci sono anche le riconferme mandate dal sito, con le risposte dei fornitori.
export default async function MailHome({ base, cartella, q, pagina, riconferme = false }: { base: string; cartella?: string; q?: string; pagina?: string; riconferme?: boolean }) {
  const { t, locale } = await getProTexts(MAIL_TEXTS);
  const deptName = (id: string) => (DEPARTMENTS.some((d) => d.id === id) ? t(`dept_${id as (typeof DEPARTMENTS)[number]["id"]}` as const) : id);
  const user = await getCachedUser();
  if (!user) redirect(`/professionisti?next=${base}`);
  const [ctx, teamPeople] = await Promise.all([getTeamContext(), getTeamPeople()]);
  // Cartelle e etichette del team solo per le agenzie con colleghi
  const team = ctx && teamPeople.length > 1 ? { isTitolare: ctx.isTitolare } : null;
  const folders = foldersFor(team);
  const folder = isFolder(cartella) && folders.some((f) => f.id === cartella) ? cartella : "inbox";
  const query = (q ?? "").trim().slice(0, 100);
  const onlyReconfirm = riconferme && !query && cartella === "riconferme";
  const page = onlyReconfirm ? 0 : Math.max(0, Number(pagina) || 0);
  const PAGE = 50;
  const supabase = await createClient();
  const [{ data, error }, { data: unread }, mails] = await Promise.all([
    onlyReconfirm
      ? Promise.resolve({ data: [], error: null })
      : supabase.rpc("mail_list", { p_folder: query ? "all" : folder, p_query: query || null, p_limit: PAGE + 1, p_offset: page * PAGE }),
    supabase.rpc("mail_unread_count"),
    riconferme && ctx ? loadReconfirmMails(supabase, ctx.companyId) : Promise.resolve([] as ReconfirmMail[]),
  ]);
  if (error) return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("dbUpdate")}</p>;
  const rows = ((data ?? []) as ThreadRow[]).slice(0, PAGE);
  const more = (data ?? []).length > PAGE;
  const toRead = mails.filter((m) => reconfirmState(m) === "da_leggere").length;
  const unreadCount = (typeof unread === "number" ? unread : 0) + toRead;
  // le riconferme si mescolano alle conversazioni secondo la data, ognuna nella pagina giusta
  const view = onlyReconfirm ? "reconfirm" : query ? "search" : folder === "inbox" || folder === "sent" || folder === "all" ? folder : null;
  const extra = more ? ((data ?? []) as ThreadRow[])[PAGE].last_message_at : undefined;
  const asked = view ? reconfirmsFor(mails, view, { from: extra, before: page > 0 ? (rows[0]?.last_message_at ?? "1970-01-01") : undefined, query }) : [];
  const items: ({ at: string; thread: ThreadRow } | { at: string; mail: ReconfirmMail })[] = [
    ...rows.map((thread) => ({ at: thread.last_message_at, thread })),
    ...asked.map(({ mail, when }) => ({ at: when, mail })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const showReconfirm = riconferme && (mails.length > 0 || onlyReconfirm || !!replyDomain());
  const href = (f: string, p = 0) => `${base}?cartella=${f}${p ? `&pagina=${p}` : ""}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl text-gr-primary">{t("mail")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ZefiroMailPanel base={base} />
          <Link href={`${base}/nuovo`} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            <PenSquare size={16} /> {t("write")}
          </Link>
        </div>
      </div>
      <form className="mt-4 flex gap-2" action={base}>
        <input type="hidden" name="cartella" value={folder} />
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={query} placeholder={t("searchPh")} className="w-full rounded-full border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-gr-accent" />
        </div>
        <button className="rounded-full border border-gr-line bg-white px-4 text-sm font-medium text-gr-primary">{t("search")}</button>
      </form>
      <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label={t("folders")}>
        {folders.map((f) => (
          <Link key={f.id} href={href(f.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${!query && !onlyReconfirm && folder === f.id ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>
            {t(`f_${f.id}` as const)}
            {f.id === "inbox" && unreadCount > 0 && <span className="ml-1.5 rounded-full bg-[#c0392b] px-1.5 text-[11px] font-semibold text-white">{unreadCount}</span>}
          </Link>
        ))}
        {showReconfirm && (
          <Link href={href("riconferme")} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${onlyReconfirm ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>
            {t("f_reconfirm")}
            {toRead > 0 && <span className="ml-1.5 rounded-full bg-[#c0392b] px-1.5 text-[11px] font-semibold text-white">{toRead}</span>}
          </Link>
        )}
      </nav>
      {query && <p className="mt-3 text-sm text-slate-600">{fill(t("resultsFor"), { q: query })}<Link href={href(folder)} className="underline">{t("clearSearch")}</Link></p>}

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center text-slate-600">
          {query
            ? t("emptySearch")
            : onlyReconfirm
              ? t("emptyReconfirm")
            : folder === "inbox"
              ? t("emptyInbox")
              : folder === "dept"
                ? t("emptyDept")
              : folder === "general"
                ? t("emptyGeneral")
                : folder === "private"
                  ? t("emptyPrivate")
                  : t("emptyFolder")}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-gr-sand overflow-hidden rounded-2xl border border-gr-line bg-white">
          {items.map((item) => {
            if ("mail" in item) return <ReconfirmItem key={item.mail.id} mail={item.mail} at={item.at} base={base} t={t} locale={locale} />;
            const r = item.thread;
            const names = (r.participants ?? []).map((p) => p.name).join(", ") || t("onlyYou");
            return (
              <li key={r.thread_id}>
                <Link href={`${base}/${r.thread_id}`} className={`flex gap-3 px-4 py-3 hover:bg-gr-paper-2 ${r.unread ? "bg-[#fffdf7]" : ""}`}>
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${r.unread ? "bg-gr-accent-strong" : "bg-transparent"}`} aria-label={r.unread ? t("unread") : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${r.unread ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                        {names}
                        {r.messages_count > 1 && <span className="ml-1 font-normal text-slate-400">({r.messages_count})</span>}
                      </span>
                      <span className={`shrink-0 text-xs ${r.unread ? "font-semibold text-slate-800" : "text-slate-500"}`}>{mailDate(r.last_message_at, locale)}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {r.order_id && <span className="shrink-0 rounded bg-gr-cream px-1.5 text-[11px] font-semibold uppercase text-gr-accent-deep">{t("order")}</span>}
                      {team && r.handed_to_me && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#fff0cf] px-1.5 text-[11px] font-semibold text-gr-accent-deep"><Hand size={11} /> {t("handedToYou")}</span>}
                      {team && r.is_private && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-gr-primary px-1.5 text-[11px] font-semibold text-white"><Lock size={10} /> {t("private")}</span>}
                      {team && !r.assignee_id && !r.department && <span className="shrink-0 rounded border border-gr-line px-1.5 text-[11px] font-semibold text-slate-600">{t("general")}</span>}
                      {team && !r.assignee_id && r.department && <span className="shrink-0 rounded bg-[#e8eef6] px-1.5 text-[11px] font-semibold text-gr-primary">{fill(t("deptN"), { name: deptName(r.department) })}</span>}
                      {team && r.assignee_id && r.assignee_id !== ctx?.userId && <span className="max-w-[9rem] shrink-0 truncate rounded bg-slate-100 px-1.5 text-[11px] font-medium text-slate-600">→ {r.assignee_name ?? "collega"}</span>}
                      <span className={`truncate text-sm ${r.unread ? "font-semibold text-gr-primary" : "text-gr-primary"}`}>{r.subject}</span>
                      {r.has_attachments && <Paperclip size={13} className="shrink-0 text-slate-400" />}
                      {r.starred && <Star size={13} className="shrink-0 fill-gr-accent-strong text-gr-accent-strong" />}
                    </span>
                    <span className="block truncate text-sm text-slate-500">{r.last_author ? `${r.last_author}: ` : ""}{r.last_snippet}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {(page > 0 || more) && (
        <div className="mt-3 flex justify-between text-sm">
          {page > 0 ? <Link href={href(folder, page - 1)} className="underline">{t("newer")}</Link> : <span />}
          {more && <Link href={href(folder, page + 1)} className="underline">{t("older")}</Link>}
        </div>
      )}
    </div>
  );
}

function ReconfirmItem({ mail, at, base, t, locale }: { mail: ReconfirmMail; at: string; base: string; t: TFn<typeof MAIL_TEXTS>; locale: string }) {
  const state = reconfirmState(mail);
  const isNew = state === "da_leggere";
  const last = mail.replies.at(-1);
  return (
    <li>
      <Link href={`${base}/riconferma/${mail.id}`} className={`flex gap-3 px-4 py-3 hover:bg-gr-paper-2 ${isNew ? "bg-[#fffdf7]" : ""}`}>
        <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${isNew ? "bg-gr-accent-strong" : "bg-transparent"}`} aria-label={isNew ? t("unread") : undefined} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`truncate text-sm ${isNew ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
              {mail.supplier || mail.to}
              {mail.replies.length > 1 && <span className="ml-1 font-normal text-slate-400">({mail.replies.length})</span>}
            </span>
            <span className={`shrink-0 text-xs ${isNew ? "font-semibold text-slate-800" : "text-slate-500"}`}>{mailDate(at, locale)}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <ReconfirmChip state={state} t={t} />
            <span className={`truncate text-sm text-gr-primary ${isNew ? "font-semibold" : ""}`}>{reconfirmSubject(mail, t, locale)}</span>
          </span>
          <span className="flex items-center gap-1 truncate text-sm text-slate-500">
            <Mail size={12} className="shrink-0" aria-hidden />
            <span className="truncate">{last ? last.body || t("rcEmpty") : fill(t("rcSentTo"), { to: mail.to })}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}
