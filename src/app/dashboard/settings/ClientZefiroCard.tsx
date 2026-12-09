"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { AI_PLANS, type AiPlanId } from "@/lib/aiPricing";
import {
  GATE_TOPICS_BY_PLAN,
  MAX_CLIENT_GUIDE_CHARS,
  ZEFIRO_TOPICS,
  isTopicAvailable,
  resolveTopics,
} from "@/lib/zefiroTopics";
import { saveClientZefiroConfig, setClientZefiroDefault } from "./actions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { SETTINGS_TEXTS } from "./settings.texts";

// Zefiro per i clienti: interruttore generale, argomenti su cui può rispondere
// e guida scritta dall'agenzia.
export default function ClientZefiroCard({
  initiallyOn,
  preferences,
  plan,
  initialGuide,
}: {
  initiallyOn: boolean;
  preferences: Record<string, string> | null;
  plan: AiPlanId;
  initialGuide: string;
}) {
  const t = useTexts(SETTINGS_TEXTS);
  const { lang } = useI18n();
  const router = useRouter();
  const [on, setOn] = useState(initiallyOn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [topics, setTopics] = useState<string[]>(() => resolveTopics(preferences, plan));
  const [guide, setGuide] = useState(initialGuide);
  const [savingConfig, setSavingConfig] = useState(false);
  const [saved, setSaved] = useState(false);

  async function toggle(next: boolean) {
    setOn(next);
    setSaving(true);
    setMessage(null);
    try {
      const result = await setClientZefiroDefault(next);
      if ("error" in result) {
        setOn(!next);
        setMessage(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setOn(!next);
      setMessage(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  async function saveConfig() {
    setSavingConfig(true);
    setMessage(null);
    setSaved(false);
    try {
      const result = await saveClientZefiroConfig(topics, guide);
      if ("error" in result) setMessage(result.error);
      else {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        router.refresh();
      }
    } catch {
      setMessage(t("saveFailed"));
    } finally {
      setSavingConfig(false);
    }
  }

  const planName = (id: AiPlanId) => AI_PLANS.find((p) => p.id === id)?.name ?? id;

  return (
    <section className="mb-6 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("clientZTitle", { name: ASSISTANT_NAME })}</h2>
      <p className="mb-4 text-xs text-slate-500">
        {t("clientZHint")}
      </p>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on} disabled={saving} onChange={(e) => toggle(e.target.checked)} />
        {t("clientZOn", { name: ASSISTANT_NAME })}
      </label>

      <fieldset className={`mt-5 ${on ? "" : "opacity-50"}`} disabled={!on}>
        <legend className="mb-2 text-sm font-medium text-slate-700">{t("topics")}</legend>
        <div className="flex flex-col gap-2">
          {ZEFIRO_TOPICS.map((topic) => {
            const available = isTopicAvailable(topic, plan);
            const checked = topic.alwaysOn || topics.includes(topic.id);
            return (
              <label
                key={topic.id}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${
                  checked && available ? "border-gr-accent bg-gr-cream" : "border-slate-200"
                } ${available ? "cursor-pointer" : "opacity-60"}`}
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={checked && available}
                  disabled={topic.alwaysOn || !available}
                  onChange={(e) =>
                    setTopics((current) => (e.target.checked ? [...current, topic.id] : current.filter((t) => t !== topic.id)))
                  }
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800">
                    {t(`topic_${topic.id}` as keyof typeof SETTINGS_TEXTS)}
                    {GATE_TOPICS_BY_PLAN && topic.minPlan !== "start" && (
                      <span className="rounded-full bg-gr-primary px-2 py-0.5 text-[10px] font-semibold text-white">
                        {available ? t("packageX", { plan: planName(topic.minPlan) }) : t("fromX", { plan: planName(topic.minPlan) })}
                      </span>
                    )}
                  </span>
                  <span className="block text-xs text-slate-500">{t(`topic_${topic.id}_d` as keyof typeof SETTINGS_TEXTS)}</span>
                  <span className="block text-xs italic text-slate-400">{t("examplesInline", { list: t(`topic_${topic.id}_e` as keyof typeof SETTINGS_TEXTS).split("|").join(lang === "en" ? "”, “" : "», «") })}</span>
                </span>
              </label>
            );
          })}
        </div>

        <div className="mt-5">
          <label htmlFor="client_guide" className="mb-1 block text-sm font-medium text-slate-700">
            {t("yourGuide")}
          </label>
          <p className="mb-1.5 text-xs text-slate-500">
            {t("yourGuideHint", { name: ASSISTANT_NAME })}
          </p>
          <textarea
            id="client_guide"
            rows={8}
            value={guide}
            maxLength={MAX_CLIENT_GUIDE_CHARS}
            onChange={(e) => setGuide(e.target.value)}
            placeholder={t("guidePh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
          <p className="mt-1 text-right text-xs text-slate-500">
            {guide.length}/{MAX_CLIENT_GUIDE_CHARS}
          </p>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={saveConfig}
            disabled={savingConfig}
            className="rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
          >
            {savingConfig ? t("saving") : t("saveTopics")}
          </button>
          {saved && <span className="text-sm font-medium text-green-700">{t("saved")}</span>}
        </div>
      </fieldset>

      <ul className="mt-4 list-disc space-y-0.5 pl-5 text-xs text-slate-500">
        <li>{t("rule1")}</li>
        <li>{t("rule2")}</li>
        <li>{t("rule3")}</li>
        <li>{t("rule4")}</li>
      </ul>
      {message && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
