"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { withdrawAgencyRequest } from "@/app/viaggiatore/agencyActions";
import { exclusiveActive, type MyAgencyRequest } from "@/lib/travelerAgencies";
import { countryNameIn, flagOf } from "@/lib/geo/countryCodes";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { MY_REQUESTS_TEXTS } from "@/components/travelerAgency.texts";

// Le richieste mandate alle agenzie: stato, esclusiva e «Ritira»
export default function MyAgencyRequests({ requests, title }: { requests: MyAgencyRequest[]; title?: string }) {
  const t = useTexts(MY_REQUESTS_TEXTS);
  const { lang, locale } = useI18n();
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "Europe/Rome" });
  const statusLabel = (s: string) => (`status.${s}` in MY_REQUESTS_TEXTS ? t(`status.${s}` as keyof typeof MY_REQUESTS_TEXTS) : s);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [now] = useState(() => Date.now());
  if (requests.length === 0) return null;

  function withdraw(r: MyAgencyRequest) {
    const excl = exclusiveActive(r, now);
    if (!window.confirm(t(excl ? "confirmExclusive" : "confirm", { name: r.agency_name }))) return;
    setError(null);
    setBusy(r.id);
    start(async () => {
      const res = await withdrawAgencyRequest(r.id);
      if (!res.ok) setError(res.error);
      else router.refresh();
      setBusy(null);
    });
  }

  return (
    <section className="rounded-2xl border border-gr-line bg-white p-4">
      <h2 className="mb-2 font-semibold text-gr-primary">{title ?? t("title")}</h2>
      <ul className="divide-y divide-[#f4ecdb] text-sm">
        {requests.map((r) => {
          const excl = exclusiveActive(r, now);
          const open = r.status === "nuova" || r.status === "contattata";
          return (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-2.5">
              <div className="min-w-0">
                <p className="font-medium text-slate-800">
                  {r.agency_name}
                  {r.country && (
                    <span className="ml-1.5 font-normal text-slate-500">
                      · {flagOf(r.country)} {countryNameIn(r.country, lang)}
                    </span>
                  )}
                </p>
                {r.summary && <p className="text-xs text-slate-500">{r.summary}</p>}
                <p className="mt-0.5 text-xs text-slate-500">
                  {statusLabel(r.status)} · {day(r.created_at)}
                </p>
                {excl && r.exclusive_until && (
                  <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                    <ShieldCheck size={12} /> {t("exclusiveUntil", { date: day(r.exclusive_until) })}
                  </p>
                )}
                {r.status === "archiviata" && r.exclusive_until && (
                  <p className="mt-0.5 text-xs text-slate-500">{t("canWrite")}</p>
                )}
              </div>
              {open && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => withdraw(r)}
                  className="shrink-0 rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                >
                  {busy === r.id ? t("withdrawing") : t("withdraw")}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}
    </section>
  );
}
