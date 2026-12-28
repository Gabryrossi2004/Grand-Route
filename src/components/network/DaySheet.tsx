import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, CloudRain, MapPin, MessageSquare, Phone, Users, Utensils } from "lucide-react";
import ServiceActions from "@/components/network/ServiceActions";
import PrintLetterhead, { SHEET_KIND } from "@/components/print/PrintLetterhead";
import type { Letterhead } from "@/lib/letterhead";
import PrintButton from "@/components/network/PrintButton";
import { addDays, fmtDate, PHASES } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import { dayLabel, mapsLink, onDay, telLink, waitingForMe, type AgendaRow } from "@/lib/network/agenda";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { SERVICE_TEXTS } from "@/components/network/service.texts";

// Foglio del giorno: tutto quello che serve per una giornata di lavoro in una pagina (orari, punti d'incontro, clienti,
// telefoni, note), comoda sul telefono e pronta da stampare o salvare in PDF.
export default async function DaySheet({ rows, error, day, today, me, head }: { rows: AgendaRow[]; error: boolean; day: string; today: string; me: string; head: Letterhead }) {
  const { t: tOrd } = await getProTexts(ORDERS_TEXTS);
  const { t, lang, locale } = await getProTexts(SERVICE_TEXTS);
  const user = { id: me };
  const items = rows.filter((r) => onDay(r, day));
  const timed = items.filter((r) => r.start_time);
  const untimed = items.filter((r) => !r.start_time);
  const list = [...timed, ...untimed];
  const nav = "inline-flex h-11 min-w-11 items-center justify-center rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.97]";
  const href = (d: string) => (d === today ? "/rete/giorno" : `/rete/giorno?data=${d}`);
  const act = "inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.97] print:hidden";

  return (
    <div>
      <div className="print:hidden">
        <p className="eyebrow">{t("daySheet")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Link href={href(addDays(day, -1))} className={nav} aria-label={t("prevDay")}><ChevronLeft size={18} /></Link>
          <Link href={href(today)} className={nav}>{t("today")}</Link>
          <Link href={href(addDays(day, 1))} className={nav} aria-label={t("nextDay")}><ChevronRight size={18} /></Link>
          <Link href={`/rete/agenda?data=${day}`} className={`${nav} gap-1.5`}><CalendarDays size={16} /> {t("agenda")}</Link>
          <span className="ml-auto"><PrintButton /></span>
        </div>
      </div>
      <PrintLetterhead head={head} lang={lang} />
      <p className={`hidden print:block ${SHEET_KIND}`}>{t("daySheet")}</p>
      <h1 className="mt-3 text-3xl capitalize text-gr-primary print:mt-1">{dayLabel(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, locale)}</h1>
      <p className="mt-1 text-sm text-slate-600">{list.length === 0 ? t("noService") : list.length === 1 ? t("service1") : t("serviceN", { n: list.length })}</p>

      {error && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0069")}</p>
      )}

      {list.length === 0 && !error ? (
        <p className="mt-6 rounded-2xl border border-dashed border-gr-line bg-white/60 px-4 py-6 text-center text-slate-600 print:hidden">
          {t("emptyDay")}
        </p>
      ) : (
        <ol className="mt-5 space-y-4 print:space-y-3">
          {list.map((r) => {
            const waiting = waitingForMe(r, user.id);
            const phase = PHASES[r.phase];
            const multi = r.end_date && r.end_date !== r.service_date;
            const thread = r.thread_id ? `/rete/posta/${r.thread_id}` : r.role === "seller" ? "/rete/lavori" : "/rete/lavori?vista=ordini";
            return (
              <li key={`${r.id}`} className="break-inside-avoid rounded-2xl border border-gr-line bg-white p-4 shadow-sm print:rounded-lg print:border-slate-400 print:shadow-none">
                <div className="flex items-start gap-3">
                  <div className="w-[4.5rem] shrink-0 rounded-xl bg-gr-cream px-1 py-2 text-center print:bg-transparent">
                    <p className={r.start_time ? "text-2xl font-semibold leading-tight text-gr-primary" : "text-xs font-semibold leading-tight text-gr-primary"}>
                      {r.start_time ? r.start_time.slice(0, 5) : multi ? t("multiDay") : t("timeTbc")}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${waiting ? "bg-amber-100 text-amber-900" : phase.tone}`}>{waiting ? tOrd("ph_da_confermare") : tOrd(`ph_${r.phase}` as const)}</span>
                      {r.reconfirmed && <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{t("reconfirmed")}</span>}
                    </div>
                    <h2 className="mt-1 text-lg font-semibold leading-snug text-slate-900">{r.title}</h2>
                    <p className="text-sm text-slate-700">
                      {r.role === "seller" ? t("for") : t("from")}
                      <span className="font-semibold">{r.counterpart_name}</span> · {kindLabelIn(r.counterpart_kind, lang)}
                      {r.counterpart_phone && (
                        <>
                          {" · "}
                          <a href={telLink(r.counterpart_phone)} className="font-semibold text-gr-primary underline">{r.counterpart_phone}</a>
                        </>
                      )}
                    </p>
                    <dl className="mt-2 space-y-1 text-[15px] text-slate-800">
                      {r.place && (
                        <div className="flex items-start gap-1.5"><MapPin size={16} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden /><dt className="sr-only">{t("meetingPoint")}</dt><dd>{r.place}</dd></div>
                      )}
                      {(r.pax || r.lead_name) && (
                        <div className="flex items-start gap-1.5">
                          <Users size={16} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden />
                          <dt className="sr-only">{t("people")}</dt>
                          <dd>{[r.pax ? (r.pax === 1 ? t("person1") : t("personN", { n: r.pax })) : null, r.lead_name ? t("client", { name: r.lead_name }) : null].filter(Boolean).join(" · ")}</dd>
                        </div>
                      )}
                      {multi && <div className="pl-6 text-sm text-slate-600">{t("fromTo", { from: fmtDate(r.service_date, { day: "numeric", month: "long" }, locale), to: fmtDate(r.end_date, { day: "numeric", month: "long" }, locale) })}</div>}
                      {r.reference && <div className="pl-6 text-sm text-slate-600">{t("file", { ref: r.reference })}</div>}
                    </dl>
                    {r.dietary && (
                      <p className="mt-2 flex items-start gap-2 rounded-lg border border-gr-accent-strong bg-[#fff8ea] px-3 py-2 text-sm font-medium text-slate-900 print:bg-transparent">
                        <Utensils size={15} className="mt-0.5 shrink-0 text-[#9a6412]" aria-hidden />
                        <span>{t("diets")} {r.dietary}</span>
                      </p>
                    )}
                    {r.weather_policy && (
                      <p className="mt-2 flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-2 text-sm text-slate-800 print:bg-transparent">
                        <CloudRain size={15} className="mt-0.5 shrink-0 text-sky-700" aria-hidden />
                        <span>{t("weatherLong")} {r.weather_policy}</span>
                      </p>
                    )}
                    {r.details && <p className="mt-2 whitespace-pre-line rounded-lg bg-gr-paper px-3 py-2 text-sm text-slate-800 print:bg-transparent print:px-0">{r.details}</p>}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 print:hidden">
                  {r.counterpart_phone && <a href={telLink(r.counterpart_phone)} className={act}><Phone size={16} /> {t("call")}</a>}
                  {r.place && <a href={mapsLink(r.place)} target="_blank" rel="noopener noreferrer" className={act}><MapPin size={16} /> {t("map")}</a>}
                  <Link href={thread} className={act}><MessageSquare size={16} /> {r.thread_id ? t("messages") : t("details")}</Link>
                </div>
                <ServiceActions row={{ ...r, done: !!r.done }} today={today} />
              </li>
            );
          })}
        </ol>
      )}
      <p className="mt-6 hidden text-center text-xs text-slate-500 print:block">{t("printedBy")}</p>
    </div>
  );
}
