import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Eye, Handshake, Minus } from "lucide-react";
import MonthlyChart from "@/components/network/MonthlyChart";
import { PERIODS, deltaText, hoursText, type PeriodId, type StatsData } from "@/lib/network/stats";
import { dayLabel } from "@/lib/network/agenda";
import { fmtMoney } from "@/lib/orders/shared";
import { makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { PSTATS_TEXTS } from "@/components/network/partnerStats.texts";

const card = "rounded-2xl border border-gr-line bg-white p-4 sm:p-5";
const num = (n: number | null | undefined) => Number(n ?? 0);

function Delta({ cur, prev, lang }: { cur: number; prev: number; lang: Lang }) {
  const d = deltaText(cur, prev, lang);
  if (!d) return null;
  const Icon = d.tone === "up" ? ArrowUpRight : d.tone === "down" ? ArrowDownRight : Minus;
  return (
    <p className={`mt-1 flex items-center gap-1 text-xs ${d.tone === "up" ? "text-emerald-700" : d.tone === "down" ? "text-red-700" : "text-slate-500"}`}>
      <Icon size={14} aria-hidden /> {d.text}
    </p>
  );
}

function Tile({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className={card}>
      <p className="text-sm text-slate-600">{label}</p>
      <p className="mt-1 font-[family-name:var(--font-display)] text-3xl font-medium leading-tight text-gr-primary">{value}</p>
      {children}
    </div>
  );
}

function Row({ label, value, hint }: { label: string; value: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-gr-sand py-2 last:border-0">
      <dt className="text-sm text-slate-600">{label}{hint && <span className="block text-xs text-slate-400">{hint}</span>}</dt>
      <dd className="text-right text-base font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

// Statistiche del fornitore: servizi, fatturato, incassi, clienti, andamento e visite alla vetrina.
export default function StatsView({ data, periodo, lang = "it", locale = "it-IT" }: { data: StatsData; periodo: PeriodId; lang?: Lang; locale?: string }) {
  const t = makeT(PSTATS_TEXTS, lang);
  const cur = data.currency;
  const done = num(data.now.done) + num(data.now.penalty);
  const prevDone = num(data.prev.done);
  const revenue = num(data.now.revenue);
  const empty = done === 0 && num(data.now.upcoming) === 0 && num(data.now.pending) === 0 && revenue === 0 && num(data.requests.received) === 0;
  const otherCur = Object.entries(data.now.other ?? {});
  const topMax = Math.max(1, ...data.top_clients.map((c) => num(c.amount)));
  const received = num(data.requests.received);
  const accepted = num(data.requests.accepted);
  const acceptedPct = received > 0 ? Math.round((accepted / received) * 100) : null;
  const views = num(data.profile.views);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("period")}>
        {PERIODS.map((p) => (
          <Link
            key={p.id}
            href={p.id === "3mesi" ? "/rete/statistiche" : `/rete/statistiche?periodo=${p.id}`}
            role="tab"
            aria-selected={periodo === p.id}
            className={`min-h-11 rounded-full px-4 py-2.5 text-sm font-semibold ${periodo === p.id ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}
          >
            {t(`p_${p.id}`)}
          </Link>
        ))}
      </div>
      <p className="text-sm text-slate-500">
        {t("range", { from: dayLabel(data.from, { day: "numeric", month: "long", year: "numeric" }, locale), to: dayLabel(data.to, { day: "numeric", month: "long", year: "numeric" }, locale) })}
      </p>

      {empty && (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/70 px-4 py-5 text-slate-600">
          {t("empty")}
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label={t("servicesDone")} value={String(done)}>
          <Delta cur={done} prev={prevDone} lang={lang} />
          {num(data.now.upcoming) > 0 && <p className="mt-1 text-xs text-slate-500">{t("stillScheduled", { n: num(data.now.upcoming) })}</p>}
        </Tile>
        <Tile label={t("turnover")} value={fmtMoney(revenue, cur)}>
          <Delta cur={revenue} prev={num(data.prev.revenue)} lang={lang} />
          {otherCur.length > 0 && <p className="mt-1 text-xs text-slate-500">{t("plus", { list: otherCur.map(([c, a]) => fmtMoney(num(a), c)).join(", ") })}</p>}
        </Tile>
        <Tile label={t("collected")} value={fmtMoney(num(data.invoices.collected), cur)}>
          <p className="mt-1 text-xs text-slate-500">
            {data.invoices.avg_days_to_pay != null ? t("avgPay", { n: num(data.invoices.avg_days_to_pay) }) : t("paidInPeriod")}
          </p>
        </Tile>
        <Tile label={t("outstanding")} value={fmtMoney(num(data.invoices.outstanding), cur)}>
          {num(data.invoices.overdue_count) > 0 ? (
            <Link href="/rete/fatture" className="mt-1 block text-xs font-medium text-red-700 underline">{num(data.invoices.overdue_count) === 1 ? t("overdue1") : t("overdueN", { n: num(data.invoices.overdue_count) })}</Link>
          ) : (
            <p className="mt-1 text-xs text-slate-500">{t("noOverdue")}</p>
          )}
          {num(data.invoices.to_bill) > 0 && (
            <Link href="/rete/lavori" className="mt-0.5 block text-xs font-medium text-gr-primary underline">{num(data.invoices.to_bill) === 1 ? t("toBill1") : t("toBillN", { n: num(data.invoices.to_bill) })}</Link>
          )}
        </Tile>
      </div>

      <section className={card}>
        <h2 className="text-lg font-semibold text-gr-primary">{t("monthly")}</h2>
        <p className="mb-3 text-sm text-slate-500">{t("monthlyIntro", { cur: cur === "EUR" ? t("euro") : cur })}</p>
        <MonthlyChart months={data.months} currency={cur} from={data.from} to={data.to} />
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-lg font-semibold text-gr-primary">{t("withAgencies")}</h2>
          <dl className="mt-2">
            <Row label={t("requestsReceived")} value={received} hint={t("requestsHint")} />
            <Row label={t("accepted")} value={acceptedPct != null ? `${accepted} (${acceptedPct}%)` : "—"} />
            <Row label={t("declined")} value={num(data.requests.declined)} />
            <Row label={t("avgReply")} value={hoursText(data.requests.avg_hours, lang)} hint={t("avgReplyHint")} />
            <Row label={t("pendingNow")} value={num(data.now.pending)} />
            <Row label={t("cancelled")} value={num(data.now.cancelled)} hint={num(data.now.penalty) > 0 ? t("penaltyHint", { n: num(data.now.penalty) }) : undefined} />
          </dl>
        </section>

        <section className={card}>
          <h2 className="text-lg font-semibold text-gr-primary">{t("topAgencies")}</h2>
          {data.top_clients.length === 0 ? (
            <p className="mt-3 text-sm text-slate-600">{t("noneDone")}</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {data.top_clients.map((c, i) => (
                <li key={`${c.name}-${i}`}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium text-slate-800">{i + 1}. {c.name}</span>
                    <span className="shrink-0 font-semibold text-slate-900">{fmtMoney(num(c.amount), cur)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[#f2e8d2]" aria-hidden>
                    <div className="h-2 rounded-full bg-gr-primary" style={{ width: `${Math.max(3, Math.round((num(c.amount) / topMax) * 100))}%` }} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">{c.services === 1 ? t("service1") : t("serviceN", { n: c.services })}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gr-primary"><Eye size={19} /> {t("showcase")}</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-gr-paper p-3">
            <p className="text-3xl font-semibold text-gr-primary">{views}</p>
            <p className="text-sm text-slate-600">{views === 1 ? t("views1") : t("viewsN")}</p>
            <Delta cur={views} prev={num(data.profile.views_prev)} lang={lang} />
          </div>
          <div className="rounded-xl bg-gr-paper p-3">
            <p className="flex items-center gap-2 text-3xl font-semibold text-gr-primary"><Handshake size={22} aria-hidden /> {num(data.profile.collab_received)}</p>
            <p className="text-sm text-slate-600">{t("collabReceived")}{num(data.profile.collab_received) > 0 ? t("collabAccepted", { n: num(data.profile.collab_accepted) }) : ""}</p>
          </div>
          <div className="rounded-xl bg-gr-paper p-3">
            <p className="text-3xl font-semibold text-gr-primary">{num(data.profile.partners)}</p>
            <p className="text-sm text-slate-600">{num(data.profile.partners) === 1 ? t("partner1") : t("partnerN")}</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{t("viewsNote")}</p>
        {views < 5 && (
          <Link href="/rete/profilo" className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            {t("completeShowcase")} <ArrowRight size={15} />
          </Link>
        )}
      </section>
    </div>
  );
}
