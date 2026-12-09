"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, CheckCheck, CloudRain, Loader2, MapPin, MessageSquare, Phone, Users, Utensils } from "lucide-react";
import { confirmOrder } from "@/lib/actions/orders";
import { markReconfirmReceived } from "@/lib/actions/agenda";
import { PHASES, fmtDate, fmtMoney } from "@/lib/orders/shared";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { SERVICE_TEXTS } from "@/components/network/service.texts";
import ServiceActions from "@/components/network/ServiceActions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import { mapsLink, needsReconfirm, telLink, waitingForMe, type AgendaRow } from "@/lib/network/agenda";

// Un servizio in Home e in Agenda, pensato per il telefono: orario grande e tasti larghi
// (conferma, chiama, mappa, messaggi) che si premono bene anche col pollice.
export default function ServiceCard({ row, me, today, showDate = false }: { row: AgendaRow; me: string; today: string; showDate?: boolean }) {
  const tOrd = useTexts(ORDERS_TEXTS);
  const t = useTexts(SERVICE_TEXTS);
  const { lang, locale } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const waiting = waitingForMe(row, me);
  const askedReconfirm = row.role === "seller" && needsReconfirm(row, today);
  const phase = PHASES[row.phase];
  const time = row.start_time ? row.start_time.slice(0, 5) : null;
  const multiDay = row.end_date && row.end_date !== row.service_date;
  const openHref = row.thread_id ? `/rete/posta/${row.thread_id}` : row.role === "seller" ? "/rete/lavori" : "/rete/lavori?vista=ordini";

  const action = "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold sm:flex-none";

  return (
    <article className={`rounded-2xl border bg-white p-4 shadow-sm ${waiting ? "border-gr-accent-strong" : "border-gr-line"}`}>
      <div className="flex items-start gap-3">
        <div className="w-16 shrink-0 rounded-xl bg-gr-cream px-1 py-2 text-center">
          {showDate && <p className="text-[11px] font-semibold uppercase text-gr-muted-3">{fmtDate(row.service_date, { weekday: "short", day: "numeric" }, locale)}</p>}
          <p className={time ? "text-lg font-semibold leading-tight text-gr-primary" : "text-xs font-semibold leading-tight text-gr-primary"}>{time ?? (multiDay ? t("multiDay") : t("timeTbc"))}</p>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${waiting ? "bg-amber-100 text-amber-900" : phase.tone}`}>
              {waiting ? tOrd("yourTurn") : tOrd(`ph_${row.phase}` as const)}
            </span>
            <span className="text-sm font-semibold text-gr-primary">{fmtMoney(row.amount, row.currency)}</span>
            {row.status === "confermato" && row.reconfirmed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"><CheckCheck size={13} /> {t("reconfirmed")}</span>
            )}
            {row.role === "seller" && row.status === "confermato" && row.reconfirmed && row.service_date >= today && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    setError(null);
                    const r = await markReconfirmReceived([row.id], false);
                    if (!r.ok) setError(r.error);
                    else router.refresh();
                  })
                }
                className="text-xs font-medium text-slate-500 underline"
              >
                {t("remove")}
              </button>
            )}
            {askedReconfirm && (
              <span className="rounded-full border border-amber-300 px-2.5 py-0.5 text-xs font-medium text-amber-800">{t("awaitingReconfirm")}</span>
            )}
          </div>
          <p className="mt-1 text-base font-semibold leading-snug text-slate-900">{row.title}</p>
          <p className="text-sm text-slate-600">
            {row.role === "seller" ? t("for") : t("from")}
            <span className="font-medium text-slate-800">{row.counterpart_name}</span> · {kindLabelIn(row.counterpart_kind, lang)}
          </p>
          <div className="mt-1.5 space-y-0.5 text-sm text-slate-600">
            {row.place && <p className="flex items-start gap-1.5"><MapPin size={14} className="mt-0.5 shrink-0 text-gr-accent-strong" /> {row.place}</p>}
            {(row.pax || row.lead_name) && (
              <p className="flex items-start gap-1.5">
                <Users size={14} className="mt-0.5 shrink-0 text-gr-accent-strong" />
                {[row.pax ? (row.pax === 1 ? t("person1") : t("personN", { n: row.pax })) : null, row.lead_name ? t("ref", { name: row.lead_name }) : null].filter(Boolean).join(" · ")}
              </p>
            )}
            {multiDay && <p className="text-xs text-slate-500">{t("until", { date: fmtDate(row.end_date, { weekday: "short", day: "numeric", month: "short" }, locale) })}</p>}
            {row.reference && <p className="text-xs text-slate-500">{t("reference", { ref: row.reference })}</p>}
          </div>
        </div>
      </div>
      {row.dietary && (
        <p className="mt-2 flex items-start gap-2 rounded-lg border border-gr-accent-strong bg-[#fff8ea] px-3 py-2 text-sm text-slate-800">
          <Utensils size={15} className="mt-0.5 shrink-0 text-[#9a6412]" aria-hidden />
          <span><strong>{t("diets")}</strong> {row.dietary}</span>
        </p>
      )}
      {row.weather_policy && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-sky-50 px-3 py-2 text-sm text-slate-800">
          <CloudRain size={15} className="mt-0.5 shrink-0 text-sky-700" aria-hidden />
          <span><strong>{t("weather")}</strong> {row.weather_policy}</span>
        </p>
      )}
      {row.details && <p className="mt-2 line-clamp-3 whitespace-pre-line rounded-lg bg-gr-paper px-3 py-2 text-sm text-slate-700">{row.details}</p>}
      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {waiting && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await confirmOrder(row.id);
                if (!r.ok) setError(r.error);
                else router.refresh();
              })
            }
            className={`${action} w-full bg-emerald-600 text-white sm:w-auto`}
          >
            {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} {t("confirm")}
          </button>
        )}
        {askedReconfirm && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const r = await markReconfirmReceived([row.id], true);
                if (!r.ok) setError(r.error);
                else router.refresh();
              })
            }
            className={`${action} w-full border border-emerald-600 text-emerald-700 hover:bg-emerald-50 sm:w-auto`}
          >
            {pending ? <Loader2 size={16} className="animate-spin" /> : <CheckCheck size={16} />} {t("reconfirmReceived")}
          </button>
        )}
        {row.counterpart_phone && (
          <a href={telLink(row.counterpart_phone)} className={`${action} border border-gr-line bg-white text-gr-primary transition hover:border-gr-accent-strong hover:bg-gr-cream active:scale-[0.97]`}>
            <Phone size={16} /> {t("call")}
          </a>
        )}
        {row.place && (
          <a href={mapsLink(row.place)} target="_blank" rel="noopener noreferrer" className={`${action} border border-gr-line bg-white text-gr-primary transition hover:border-gr-accent-strong hover:bg-gr-cream active:scale-[0.97]`}>
            <MapPin size={16} /> {t("map")}
          </a>
        )}
        <Link href={openHref} className={`${action} border border-gr-line bg-white text-gr-primary transition hover:border-gr-accent-strong hover:bg-gr-cream active:scale-[0.97]`}>
          <MessageSquare size={16} /> {row.thread_id ? t("messages") : t("details")}
        </Link>
      </div>
      <ServiceActions row={{ ...row, done: !!row.done }} today={today} />
    </article>
  );
}
