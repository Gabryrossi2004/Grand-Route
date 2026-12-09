import Link from "next/link";
import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import ServiceCard from "@/components/network/ServiceCard";
import ReminderSettings from "@/components/network/ReminderSettings";
import ReminderDrafts, { type ReminderDraft } from "@/components/network/ReminderDrafts";
import CalendarSync from "@/components/network/CalendarSync";
import CalendarEvents, { type CalEvent } from "@/components/network/CalendarEvents";
import type { ReminderPrefs } from "@/lib/actions/agenda";
import { addDays, fmtMoney } from "@/lib/orders/shared";
import { makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { SERVICE_TEXTS } from "@/components/network/service.texts";
import { agendaRange, dayLabel, onDay, waitingForMe, type AgendaRow } from "@/lib/network/agenda";

// Lunedì 5 gennaio 2026 → nomi brevi dei giorni nella lingua scelta
const weekdays = (locale: string) => Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 0, 5 + i, 12)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }));

// Agenda dei servizi (fornitori e agenzie): settimana da scorrere sul telefono, mese a colpo d'occhio.
export default function AgendaView({
  me,
  today,
  vista,
  refDate,
  rows,
  error,
  prefs,
  drafts,
  events,
  sellerName,
  share,
  lang = "it",
  locale = "it-IT",
}: {
  me: string;
  today: string;
  vista: "settimana" | "mese";
  refDate: string;
  rows: AgendaRow[];
  error: boolean;
  prefs: ReminderPrefs;
  drafts: ReminderDraft[];
  events: CalEvent[];
  sellerName: string;
  share: { on: boolean; busy: boolean };
  lang?: Lang;
  locale?: string;
}) {
  const t = makeT(SERVICE_TEXTS, lang);
  const user = { id: me };
  const { from, to, prev, next, title } = agendaRange(vista, refDate, locale);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  const inPeriod = vista === "mese" ? rows.filter((r) => r.service_date.slice(0, 7) === refDate.slice(0, 7)) : rows;
  const totals = new Map<string, number>();
  for (const r of inPeriod.filter((r) => r.role === "seller")) totals.set(r.currency, (totals.get(r.currency) ?? 0) + Number(r.amount));
  const toConfirm = inPeriod.filter((r) => waitingForMe(r, user.id)).length;

  const link = (params: { vista?: string; data?: string }) => {
    const q = new URLSearchParams();
    const vv = params.vista ?? vista;
    if (vv === "mese") q.set("vista", "mese");
    if (params.data && params.data !== today) q.set("data", params.data);
    const s = q.toString();
    return s ? `/rete/agenda?${s}` : "/rete/agenda";
  };
  const navBtn = "inline-flex h-11 min-w-11 items-center justify-center rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.97]";

  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("agenda")}</h1>

      {/* Settimana / Mese e spostamento */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-gr-line bg-white p-1">
          {(["settimana", "mese"] as const).map((k) => (
            <Link
              key={k}
              href={link({ vista: k, data: refDate })}
              aria-current={vista === k ? "page" : undefined}
              className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${vista === k ? "bg-gr-primary text-white" : "text-gr-muted-2 hover:bg-gr-cream"}`}
            >
              {t(`v_${k}`)}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Link href={link({ data: prev })} className={navBtn} aria-label={vista === "mese" ? t("prevMonth") : t("prevWeek")}><ChevronLeft size={18} /></Link>
          <Link href={link({ data: today })} className={navBtn}>{t("today")}</Link>
          <Link href={link({ data: next })} className={navBtn} aria-label={vista === "mese" ? t("nextMonth") : t("nextWeek")}><ChevronRight size={18} /></Link>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-semibold capitalize text-gr-primary">{title}</h2>
        <p className="text-sm text-slate-600">
          {inPeriod.length === 1 ? t("service1") : t("serviceN", { n: inPeriod.length })}
          {[...totals.entries()].map(([c, n]) => ` · ${fmtMoney(n, c)}`).join("")}
          {toConfirm > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{t("toConfirmN", { n: toConfirm })}</span>}
        </p>
      </div>

      <ReminderDrafts drafts={drafts} prefs={prefs} sellerName={sellerName} today={today} />

      {error && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("needs0069agenda")}
        </p>
      )}

      {vista === "settimana" ? (
        <div className="mt-4 space-y-5">
          {days.map((d) => {
            const items = rows.filter((r) => onDay(r, d));
            const dayEvents = events.filter((e) => e.day_from <= d && e.day_to >= d);
            const isToday = d === today;
            return (
              <section key={d} id={`giorno-${d}`} className="scroll-mt-24">
                <p className={`mb-1.5 flex items-center gap-2 text-sm font-semibold capitalize ${isToday ? "text-gr-primary" : "text-slate-600"}`}>
                  {dayLabel(d, undefined, locale)}
                  {isToday && <span className="rounded-full bg-gr-primary px-2 py-0.5 text-[11px] font-semibold normal-case text-white">{t("today")}</span>}
                  {items.length > 0 && (
                    <Link href={`/rete/giorno?data=${d}`} className="ml-auto inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gr-line bg-white px-2.5 text-xs font-semibold normal-case text-gr-primary hover:bg-gr-cream">
                      <ClipboardList size={14} aria-hidden /> {t("daySheet")}
                    </Link>
                  )}
                </p>
                {dayEvents.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {dayEvents.map((e) => (
                      <span
                        key={e.id}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold ${e.kind === "nota" ? "bg-sky-100 text-sky-900" : "bg-[repeating-linear-gradient(135deg,#e9e0cb_0,#e9e0cb_5px,#f4efe2_5px,#f4efe2_10px)] text-slate-700"}`}
                      >
                        {e.kind === "nota" ? t("note") : t("unavailable")}{e.title ? ` · ${e.title}` : ""}
                      </span>
                    ))}
                  </div>
                )}
                {items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gr-line px-3 py-2 text-sm text-slate-400">{dayEvents.some((e) => e.kind === "non_disponibile") ? t("freeDay") : t("noService")}</p>
                ) : (
                  <div className="space-y-3">
                    {items.map((r) => (
                      <ServiceCard key={`${r.id}-${d}`} row={r} me={user.id} today={today} />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-gr-line bg-white">
          <div className="grid grid-cols-7 border-b border-gr-line bg-gr-cream text-center text-xs font-semibold uppercase text-gr-muted-3">
            {weekdays(locale).map((w) => (
              <div key={w} className="py-2">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const items = rows.filter((r) => onDay(r, d));
              const dayEvents = events.filter((e) => e.day_from <= d && e.day_to >= d);
              const off = dayEvents.find((e) => e.kind === "non_disponibile");
              const note = dayEvents.find((e) => e.kind === "nota");
              const other = d.slice(0, 7) !== refDate.slice(0, 7);
              const waiting = items.some((r) => waitingForMe(r, user.id));
              return (
                <Link
                  key={d}
                  href={`${link({ vista: "settimana", data: d })}#giorno-${d}`}
                  className={`min-h-16 border-b border-r border-gr-sand p-1 text-left transition hover:bg-gr-cream sm:min-h-24 sm:p-1.5 ${off ? "bg-[repeating-linear-gradient(135deg,#efe6d2_0,#efe6d2_5px,#fbf8f1_5px,#fbf8f1_10px)]" : other ? "bg-[#fbf8f1] text-slate-400" : ""}`}
                >
                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${d === today ? "bg-gr-primary text-white" : ""}`}>
                    {Number(d.slice(8, 10))}
                  </span>
                  {(off || note) && (
                    <span className="mt-0.5 block truncate text-[10px] font-semibold leading-tight text-slate-600 sm:text-[11px]">
                      {off ? (off.title ? off.title : t("unavailableShort")) : note?.title}
                    </span>
                  )}
                  {items.length > 0 && (
                    <>
                      {/* telefono: solo il numero dei servizi */}
                      <span className={`mt-0.5 block rounded-md px-1 text-center text-[11px] font-semibold sm:hidden ${waiting ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-800"}`}>
                        {items.length}
                      </span>
                      {/* computer: i titoli */}
                      <span className="mt-0.5 hidden space-y-0.5 sm:block">
                        {items.slice(0, 3).map((r) => (
                          <span
                            key={r.id}
                            className={`block truncate rounded px-1 text-[11px] font-medium ${waitingForMe(r, user.id) ? "bg-amber-100 text-amber-900" : r.phase === "svolto" || r.phase === "fatturato" ? "bg-emerald-50 text-emerald-800" : "bg-sky-50 text-sky-900"}`}
                          >
                            {r.start_time ? `${r.start_time.slice(0, 5)} ` : ""}
                            {r.title}
                          </span>
                        ))}
                        {items.length > 3 && <span className="block px-1 text-[11px] text-slate-500">{t("moreN", { n: items.length - 3 })}</span>}
                      </span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}
      {vista === "mese" && <p className="mt-2 text-xs text-slate-500">{t("tapDay")}</p>}

      <CalendarSync />
      <CalendarEvents events={events} today={today} share={share} />
      <ReminderSettings initial={prefs} sellerName={sellerName} today={today} />
    </div>
  );
}
