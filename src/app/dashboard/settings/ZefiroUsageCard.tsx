"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift } from "lucide-react";
import type { AiUsageSummary } from "@/lib/aiQuota";
import { AI_PLANS, SHOW_PLAN_PRICES, formatEuro, type AiPlanId } from "@/lib/aiPricing";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { setAiPlan } from "./actions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { SETTINGS_TEXTS } from "./settings.texts";

const FEATURE_KEYS: Record<string, "feat_itinerary" | "feat_review" | "feat_client_request" | "feat_price_list" | "feat_rules_test" | "feat_client_zefiro" | "feat_message_draft" | "feat_translation" | "feat_command" | "feat_web" | "feat_web_check"> = {
  itinerary: "feat_itinerary",
  review: "feat_review",
  client_request: "feat_client_request",
  price_list: "feat_price_list",
  rules_test: "feat_rules_test",
  "client:zefiro": "feat_client_zefiro",
  message_draft: "feat_message_draft",
  translation: "feat_translation",
  command: "feat_command",
  web: "feat_web",
  web_check: "feat_web_check",
};

// Quanto ha usato Zefiro oggi e nel mese (con il costo reale in euro) e il
// pacchetto giornaliero scelto. Il budget si azzera a mezzanotte.
export default function ZefiroUsageCard({ summary }: { summary: AiUsageSummary }) {
  const t = useTexts(SETTINGS_TEXTS);
  const { locale } = useI18n();
  const router = useRouter();
  const [plan, setPlan] = useState<AiPlanId>(summary.plan as AiPlanId);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // con il bonus di benvenuto vale il più ampio tra il pacchetto scelto e quello regalato
  const bonusBudget = summary.bonus ? (AI_PLANS.find((p) => p.id === summary.bonus!.plan)?.dailyBudgetEur ?? 0) : 0;
  const budget = Math.max(AI_PLANS.find((p) => p.id === plan)?.dailyBudgetEur ?? summary.dailyBudgetEur, bonusBudget);
  const percent = Math.min(100, Math.round((summary.spentTodayEur / budget) * 100));
  const remaining = Math.max(0, budget - summary.spentTodayEur);
  const barColor = percent >= 90 ? "bg-red-500" : percent >= 70 ? "bg-amber-500" : "bg-gr-accent";
  const avg = summary.callsMonth > 0 ? summary.spentMonthEur / summary.callsMonth : 0;

  async function choose(next: AiPlanId) {
    if (next === plan || busy) return;
    const previous = plan;
    setPlan(next);
    setBusy(true);
    setMessage(null);
    try {
      const result = await setAiPlan(next);
      if ("error" in result) {
        setPlan(previous);
        setMessage(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setPlan(previous);
      setMessage(t("saveFailed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("usageTitle", { name: ASSISTANT_NAME })}</h2>
      <p className="mb-4 text-xs text-slate-500">
        {t("usageHint", { name: ASSISTANT_NAME })}
      </p>

      {summary.bonus && (
        <p className="mb-4 flex items-start gap-2 rounded-lg border border-gr-accent bg-[#fdf6e6] p-3 text-sm text-gr-primary">
          <Gift size={18} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden />
          <span>
            <strong>{t("welcomeGift")}</strong>{" "}
            <Bold text={t("giftText", { name: ASSISTANT_NAME, plan: AI_PLANS.find((p) => p.id === summary.bonus!.plan)?.name ?? "", days: summary.bonus.daysLeft === 1 ? t("oneDay") : t("nDays", { n: summary.bonus.daysLeft }), date: new Date(summary.bonus.until).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "Europe/Rome" }) })} />
          </span>
        </p>
      )}

      {!summary.available && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          {t("counterDb")}
        </p>
      )}

      <div className="mb-1 flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">{t("today")}</p>
        <p className="text-sm text-slate-700">
          <span className="text-xl font-semibold text-gr-primary">{formatEuro(summary.spentTodayEur, locale)}</span> {t("ofBudget")}{" "}
          {formatEuro(budget, locale)}
        </p>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-gr-sand-2" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-xs text-slate-500">
        {t("remainingToday", { amount: formatEuro(remaining, locale), n: summary.callsToday })}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-lg bg-gr-cream/70 p-3">
          <dt className="text-xs text-slate-500">{t("thisMonth")}</dt>
          <dd className="font-semibold text-gr-primary">{formatEuro(summary.spentMonthEur, locale)}</dd>
        </div>
        <div className="rounded-lg bg-gr-cream/70 p-3">
          <dt className="text-xs text-slate-500">{t("avgCost")}</dt>
          <dd className="font-semibold text-gr-primary">{summary.callsMonth ? formatEuro(avg, locale) : "–"}</dd>
        </div>
      </dl>

      {summary.byPerson.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium text-slate-500">{t("sharedBudget")}</p>
          <ul className="divide-y divide-gr-sand-2 text-sm">
            {summary.byPerson.map((row) => (
              <li key={row.userId} className="flex items-center justify-between py-1.5">
                <span className="text-slate-700">{row.name}</span>
                <span className="text-slate-500">
                  {t("personUsage", { today: formatEuro(row.todayEur, locale), month: formatEuro(row.monthEur, locale) })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.byFeature.length > 0 && (
        <ul className="mt-4 divide-y divide-gr-sand-2 text-sm">
          {summary.byFeature.map((row) => (
            <li key={row.kind} className="flex items-center justify-between py-1.5">
              <span className="text-slate-700">{FEATURE_KEYS[row.kind] ? t(FEATURE_KEYS[row.kind]) : row.kind}</span>
              <span className="text-slate-500">
                {row.calls} · {formatEuro(row.costEur, locale)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <fieldset className="mt-5" disabled={busy}>
        <legend className="mb-2 text-sm font-medium text-slate-700">{t("dailyPlan")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AI_PLANS.map((option) => (
            <label
              key={option.id}
              className={`cursor-pointer rounded-xl border p-3 transition ${
                plan === option.id ? "border-gr-accent bg-gr-cream" : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="ai_plan"
                value={option.id}
                checked={plan === option.id}
                onChange={() => choose(option.id)}
                className="sr-only"
              />
              <span className="block text-sm font-semibold text-gr-primary">{option.name}</span>
              <span className="block text-lg font-semibold text-slate-800">{formatEuro(option.dailyBudgetEur, locale)} <span className="text-xs font-normal text-slate-500">{t("perDay")}</span></span>
              <span className="mt-1 block text-xs text-slate-500">{t(`blurb_${option.id}` as const)}</span>
              {SHOW_PLAN_PRICES && (
                <span className="mt-1 block text-xs font-medium text-slate-700">{t("perMonth", { n: option.monthlyPriceEur })}</span>
              )}
            </label>
          ))}
        </div>
        {message && (
          <p className="mt-2 text-sm text-red-700" role="alert">
            {message}
          </p>
        )}
      </fieldset>
    </section>
  );
}
