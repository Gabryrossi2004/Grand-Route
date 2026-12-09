"use client";

import { Plus, Trash2 } from "lucide-react";
import type { CountrySheetContent } from "@/lib/countrySheetAi";
import { useTexts } from "@/components/I18nProvider";
import { SHEET_TEXTS } from "@/components/atlas.texts";

const FACTS = ["capital", "languages", "currency", "timezone", "flight", "bestPeriod", "climate", "plugs", "driving", "documents"] as const satisfies readonly (keyof CountrySheetContent["facts"])[];

const input = "w-full rounded-lg border border-gr-line bg-white px-2.5 py-1.5 text-sm text-slate-800";
const lines = (items: string[]) => items.join("\n");
const toItems = (text: string) => text.split("\n").map((s) => s.trim()).filter(Boolean);

// Modifica a mano di tutti i testi della scheda paese
export default function CountrySheetEditor({ draft, onChange }: { draft: CountrySheetContent; onChange: (next: CountrySheetContent) => void }) {
  const t = useTexts(SHEET_TEXTS);
  const set = (patch: Partial<CountrySheetContent>) => onChange({ ...draft, ...patch });

  return (
    <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <section className="flex flex-col gap-4">
        <div className="rounded-2xl border border-gr-line bg-white p-4">
          <h3 className="mb-2 font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">{t("facts")}</h3>
          <div className="flex flex-col gap-2">
            {FACTS.map((f) => (
              <label key={f} className="text-xs font-semibold uppercase tracking-wide text-gr-accent-text">
                {t(`f_${f}`)}
                <textarea
                  value={draft.facts[f]}
                  onChange={(e) => set({ facts: { ...draft.facts, [f]: e.target.value } })}
                  rows={2}
                  className={`${input} mt-0.5 font-normal normal-case tracking-normal`}
                />
              </label>
            ))}
          </div>
        </div>
        <ListField title={t("gettingAround")} hint={t("onePerLine")} value={draft.gettingAround} onChange={(v) => set({ gettingAround: v })} />
        <ListField title={t("food")} hint={t("onePerLine")} value={draft.food} onChange={(v) => set({ food: v })} />
        <ListField title={t("tips")} hint={t("onePerLine")} value={draft.tips} onChange={(v) => set({ tips: v })} />
        <ListField title={t("agentTips")} hint={t("onePerLine")} value={draft.agentTips ?? []} onChange={(v) => set({ agentTips: v })} />
      </section>

      <section className="flex flex-col gap-4">
        <label className="text-sm font-semibold text-gr-primary">
          {t("tagline")}
          <input value={draft.tagline} onChange={(e) => set({ tagline: e.target.value })} className={`${input} mt-1 font-normal`} />
        </label>
        <div>
          <p className="mb-1 text-sm font-semibold text-gr-primary">{t("description")}</p>
          <div className="flex flex-col gap-2">
            {draft.description.map((para, i) => (
              <div key={i} className="flex gap-2">
                <textarea
                  value={para}
                  onChange={(e) => set({ description: draft.description.map((p, j) => (j === i ? e.target.value : p)) })}
                  rows={4}
                  className={`${input} text-[15px] leading-relaxed`}
                />
                <button
                  type="button"
                  aria-label={t("removeParagraph")}
                  onClick={() => set({ description: draft.description.filter((_, j) => j !== i) })}
                  className="self-start rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set({ description: [...draft.description, ""] })}
              className="flex w-fit items-center gap-1.5 rounded-full border border-dashed border-gr-accent-strong px-3 py-1 text-sm text-gr-primary"
            >
              <Plus size={14} /> {t("addParagraph")}
            </button>
          </div>
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold text-gr-primary">{t("places")}</p>
          <div className="flex flex-col gap-2">
            {draft.places.map((pl, i) => (
              <div key={i} className="flex gap-2 rounded-xl border border-gr-line bg-white p-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <input
                    value={pl.name}
                    onChange={(e) => set({ places: draft.places.map((p, j) => (j === i ? { ...p, name: e.target.value } : p)) })}
                    placeholder={t("placeName")}
                    className={`${input} font-semibold`}
                  />
                  <textarea
                    value={pl.description}
                    onChange={(e) => set({ places: draft.places.map((p, j) => (j === i ? { ...p, description: e.target.value } : p)) })}
                    rows={2}
                    placeholder={t("placeWhat")}
                    className={input}
                  />
                </div>
                <button
                  type="button"
                  aria-label={t("removePlace")}
                  onClick={() => set({ places: draft.places.filter((_, j) => j !== i) })}
                  className="self-start rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => set({ places: [...draft.places, { name: "", description: "", search: "" }] })}
              className="flex w-fit items-center gap-1.5 rounded-full border border-dashed border-gr-accent-strong px-3 py-1 text-sm text-gr-primary"
            >
              <Plus size={14} /> {t("addPlace")}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ListField({ title, hint, value, onChange }: { title: string; hint: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="block">
      <span className="font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">{title}</span>
      <span className="block text-xs text-slate-500">{hint}</span>
      <textarea defaultValue={lines(value)} onBlur={(e) => onChange(toItems(e.target.value))} rows={Math.max(3, value.length + 1)} className={`${input} mt-1`} />
    </label>
  );
}
