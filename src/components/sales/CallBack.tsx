"use client";

import { useState, useTransition } from "react";
import { BellRing } from "lucide-react";
import Modal from "@/components/Modal";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { setCallback } from "@/lib/actions/salesPhase";
import { addDays } from "@/lib/orders/shared";
import { STALE_DAYS } from "@/lib/salesPhase";
import { SALES_TEXTS } from "./sales.texts";
import { callText } from "./whyText";

const QUICK = [
  [1, "callTomorrow"],
  [3, "callIn3"],
  [7, "callIn7"],
  [14, "callIn14"],
] as const;

/** I giorni da scegliere con un tocco. */
export function CallDays({ today, days, disabled, onPick }: { today: string; days?: number[]; disabled: boolean; onPick: (day: string) => void }) {
  const t = useTexts(SALES_TEXTS);
  const { locale } = useI18n();
  return QUICK.filter(([n]) => !days || days.includes(n)).map(([n, key]) => {
    const date = addDays(today, n);
    return (
      <button
        key={key}
        type="button"
        disabled={disabled}
        onClick={() => onPick(date)}
        className="rounded-lg border border-gr-line bg-white px-3 py-2 text-left text-sm font-medium text-gr-primary hover:border-gr-accent hover:bg-gr-cream disabled:opacity-60"
      >
        {t(key)}
        <span className="block text-xs font-normal text-slate-600">{new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" })}</span>
      </button>
    );
  });
}

// Il giorno in cui richiamare il cliente, scelto dall'agenzia (il cliente non lo vede)
export default function CallBack({ tripId, title, callOn, today }: { tripId: string; title: string; callOn: string | null; today: string }) {
  const t = useTexts(SALES_TEXTS);
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const due = callOn !== null && callOn <= today;
  const action = t(callOn ? "callChange" : "callChoose");

  function save(to: string | null) {
    setError(null);
    start(async () => {
      const res = await setCallback(tripId, to);
      if ("error" in res) setError(res.error);
      else setOpen(false);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
      <BellRing size={13} aria-hidden className={due ? "text-amber-800" : "text-gr-accent-strong"} />
      {callOn && <span className={due ? "font-semibold text-amber-800" : "font-medium text-slate-700"}>{callText(t, callOn, today, locale)}</span>}
      <button
        type="button"
        aria-label={t("callFor", { action, title })}
        onClick={() => {
          setError(null);
          setDay(callOn && callOn >= today ? callOn : "");
          setOpen(true);
        }}
        className="py-1 font-medium text-gr-primary hover:underline"
      >
        {action}
      </button>

      {open && (
        <Modal title={t("callTitle")} onClose={() => setOpen(false)}>
          <p className="break-words text-base font-medium text-gr-primary">{title}</p>
          <p className="mt-1 text-sm text-slate-600">{t("callIntro")}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <CallDays today={today} disabled={pending} onPick={save} />
          </div>
          <form
            className="mt-4 flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (day) save(day);
            }}
          >
            <label className="min-w-40 flex-1 text-sm font-medium text-slate-700">
              {t("callOther")}
              <input
                type="date"
                required
                value={day}
                min={today}
                max={addDays(today, 731)}
                onChange={(e) => setDay(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
              />
            </label>
            <button type="submit" disabled={pending} className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
              {pending ? t("saving") : t("callSave")}
            </button>
          </form>
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {callOn && (
            <div className="mt-4 border-t border-gr-line pt-3 text-xs text-slate-600">
              <button type="button" disabled={pending} onClick={() => save(null)} className="py-1 text-sm font-medium text-gr-primary hover:underline disabled:opacity-60">
                {t("callRemove")}
              </button>
              <p>{t("callRemoveHint", { n: STALE_DAYS })}</p>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
