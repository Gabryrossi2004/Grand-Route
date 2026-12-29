import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Mail } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { getProTexts } from "@/lib/i18n/server";
import { fill } from "@/lib/i18n/texts";
import { mailDateFull } from "@/lib/mail/shared";
import { loadReconfirmMails, reconfirmState } from "@/lib/reconfirm/inbox";
import { opsStatusInfo } from "@/lib/opsSheet";
import { MAIL_TEXTS } from "@/components/mail/mail.texts";
import { OPS_TEXTS } from "@/components/OpsSheet.texts";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import { ReconfirmChip, reconfirmSubject, serviceDay } from "@/components/mail/reconfirmUi";
import ReconfirmConfirm from "@/components/mail/ReconfirmConfirm";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("mailConversation") };
}

// Una riconferma mandata dal sito, con le risposte del fornitore. Come le altre conversazioni, aprendola si segna come letta.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getCachedUser();
  if (!user) redirect(`/professionisti?next=/dashboard/posta/riconferma/${id}`);
  const [{ t, locale }, { t: ops }, supabase, companyId] = await Promise.all([getProTexts(MAIL_TEXTS), getProTexts(OPS_TEXTS), createClient(), companyIdOf(user.id)]);
  const [mail] = await loadReconfirmMails(supabase, companyId, { id });
  if (!mail) notFound();

  const unread = mail.replies.filter((r) => r.outcome === "da_leggere" && !r.read).map((r) => r.id);
  const [{ data: rows }] = await Promise.all([
    supabase.from("ops_rows").select("id, status").eq("owner_id", companyId).in("id", mail.rowIds),
    unread.length
      ? supabase.from("ops_reconfirm_replies").update({ read_at: new Date().toISOString() }).in("id", unread).eq("owner_id", companyId)
      : Promise.resolve(),
  ]);
  const statusOf = new Map(((rows ?? []) as { id: string; status: string }[]).map((r) => [r.id, r.status]));
  const open = mail.rowIds.filter((r) => statusOf.has(r) && !["riconfermato", "cancellato"].includes(statusOf.get(r)!));
  const answered = mail.replies.some((r) => r.outcome === "da_leggere");
  const writeTo = mail.replies.findLast((r) => r.outcome !== "automatica")?.from || mail.to;
  const subject = reconfirmSubject(mail, t, locale);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/posta" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} /> {t("mail")}
      </Link>
      <h1 className="mt-2 break-words text-2xl text-gr-primary">{subject}</h1>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <ReconfirmChip state={reconfirmState(mail)} t={t} />
        <span className="break-all">{[mail.supplier, mail.to].filter(Boolean).join(" · ")}</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {answered && open.length > 0 && <ReconfirmConfirm rowIds={open} />}
        <a href={`mailto:${writeTo}?subject=${encodeURIComponent(`Re: ${subject}`)}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gr-line bg-white px-3 text-sm text-gr-primary hover:bg-gr-cream">
          <Mail size={15} aria-hidden /> {t("rcWrite")}
        </a>
        <Link href={`/dashboard/operativo?v=giorno&d=${mail.days[0]}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gr-line bg-white px-3 text-sm text-gr-primary hover:bg-gr-cream">
          <CalendarDays size={15} aria-hidden /> {t("rcOpenOps")}
        </Link>
      </div>

      <ul className="mt-5 flex flex-col gap-3">
        {[...mail.replies].reverse().map((r) => (
          <li key={r.id} className="rounded-2xl border border-gr-line bg-white p-4">
            <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
              <span className="break-all font-medium text-gr-primary">{fill(t("rcReplyFrom"), { from: r.from || mail.supplier })}</span>
              <span className="text-xs text-slate-500">{mailDateFull(r.at, locale)}</span>
            </p>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{r.body || t("rcEmpty")}</p>
            {r.outcome === "confermato" && <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-800">{t("rcByZefiro")}</p>}
            {r.outcome === "automatica" && <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">{t("rcAuto")}</p>}
          </li>
        ))}
        {mail.replies.length === 0 && <li className="rounded-2xl border border-dashed border-gr-line bg-white p-5 text-sm text-slate-600">{t("rcNoReply")}</li>}
        <li className="rounded-2xl border border-gr-line bg-gr-paper-2 p-4">
          <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="break-all font-medium text-gr-primary">{fill(t("rcSentTo"), { to: mail.to })}</span>
            <span className="text-xs text-slate-500">{mailDateFull(mail.at, locale)}</span>
          </p>
          <h2 className="mt-3 text-xs font-medium text-slate-500">{t("rcAsked")}</h2>
          <ul className="mt-1 divide-y divide-gr-sand">
            {mail.services.map((s) => {
              const status = statusOf.get(s.id);
              const info = status ? opsStatusInfo(status) : undefined;
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm text-slate-800">
                  <span className="min-w-0 break-words">
                    {[serviceDay(s.service_date, locale), s.meeting_time, s.service, s.meeting_point, s.pax ? `${s.pax} pax` : ""].filter(Boolean).join(" · ")}
                  </span>
                  {info ? (
                    <span className="rounded-full px-2 py-0.5 text-xs font-medium" style={{ background: info.bg, color: info.fg }}>{ops(`st_${info.id}` as const)}</span>
                  ) : (
                    status === undefined && <span className="text-xs text-slate-500">{t("rcGone")}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      </ul>
    </div>
  );
}
