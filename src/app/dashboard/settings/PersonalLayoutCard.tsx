"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, RotateCcw } from "lucide-react";
import { DEFAULT_MENU, START_PAGES, type Density, type MenuKey } from "@/lib/personalLayout";
import { LANGS, PRO_ENGLISH_ENABLED } from "@/lib/i18n";
import { useTexts } from "@/components/I18nProvider";
import { savePersonalLayout } from "./actions";
import { PERSONAL_TEXTS } from "./PersonalLayoutCard.texts";

const DENSITIES = [
  { id: "normale", label: "normal", hint: "normalHint" },
  { id: "compatta", label: "compact", hint: "compactHint" },
] as const;

// Impostazioni → Il tuo gestionale: scelte personali di ciascuno (non cambiano nulla per i colleghi).
export default function PersonalLayoutCard({
  initialDensity,
  initialMenu,
  initialStart,
  initialLang,
}: {
  initialDensity: Density;
  initialMenu: MenuKey[];
  initialStart: string;
  initialLang: "it" | "en";
}) {
  const t = useTexts(PERSONAL_TEXTS);
  const [lang, setLang] = useState(initialLang);
  const [density, setDensity] = useState<Density>(initialDensity);
  const [menu, setMenu] = useState<MenuKey[]>(initialMenu);
  const [start, setStart] = useState(initialStart);
  const [saved, setSaved] = useState(`${initialDensity}|${initialMenu.join(",")}|${initialStart}|${initialLang}`);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const ref = useRef<HTMLElement>(null);

  const key = `${density}|${menu.join(",")}|${start}|${lang}`;
  const dirty = key !== saved;
  const savedDensity = saved.split("|")[0];

  // Anteprima immediata della vista compatta su tutta la pagina; se si esce senza salvare torna com'era
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>('[data-ui="agency"]');
    if (!root) return;
    if (density === "compatta") root.dataset.density = "compatta";
    else delete root.dataset.density;
    return () => {
      if (savedDensity === "compatta") root.dataset.density = "compatta";
      else delete root.dataset.density;
    };
  }, [density, savedDensity]);

  function move(index: number, by: -1 | 1) {
    setMessage(null);
    setMenu((prev) => {
      const next = [...prev];
      const to = index + by;
      if (to < 0 || to >= next.length) return prev;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await savePersonalLayout(density, menu, start, lang);
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else {
        setSaved(key);
        setMessage({ ok: true, text: t("saved") });
      }
    } catch {
      setMessage({ ok: false, text: t("error") });
    } finally {
      setSaving(false);
    }
  }

  const labelOf = (k: MenuKey) => t(`menu.${k}`);

  return (
    <section ref={ref} id="il-tuo-gestionale" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("title")}</h2>
      <p className="mb-4 text-xs text-slate-500">{t("intro")}</p>

      <fieldset disabled={saving}>
        <legend className="mb-2 block text-sm font-medium text-slate-700">{t("view")}</legend>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {DENSITIES.map((d) => {
            const on = density === d.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setDensity(d.id);
                }}
                className={`relative rounded-lg border px-3 py-2.5 text-left transition ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span className="block pr-5 text-sm font-medium text-slate-800">{t(d.label)}</span>
                <span className="block text-xs text-slate-500">{t(d.hint)}</span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>

        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">{t("menuOrder")}</p>
          {menu.join(",") !== DEFAULT_MENU.join(",") && (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMenu([...DEFAULT_MENU]);
              }}
              className="flex items-center gap-1 text-xs text-gr-muted-2 underline-offset-2 hover:underline"
            >
              <RotateCcw size={12} aria-hidden /> {t("menuReset")}
            </button>
          )}
        </div>
        <p className="mb-2 text-xs text-slate-500">{t("menuHint")}</p>
        <ol className="mb-5 divide-y divide-gr-line overflow-hidden rounded-lg border border-gr-line">
          {menu.map((k, i) => (
            <li key={k} className="flex items-center gap-3 bg-white px-3 py-2">
              <span className="w-5 text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
              <span className="flex-1 text-sm text-slate-800">{labelOf(k)}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={t("moveLeft", { voce: labelOf(k) })}
                className="rounded-md p-1.5 text-gr-primary hover:bg-gr-cream disabled:opacity-25"
              >
                <ArrowUp size={15} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === menu.length - 1}
                aria-label={t("moveRight", { voce: labelOf(k) })}
                className="rounded-md p-1.5 text-gr-primary hover:bg-gr-cream disabled:opacity-25"
              >
                <ArrowDown size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ol>

        <label htmlFor="ui_start" className="mb-1 block text-sm font-medium text-slate-700">
          {t("startPage")}
        </label>
        <p className="mb-2 text-xs text-slate-500">{t("startHint")}</p>
        <select
          id="ui_start"
          value={start}
          onChange={(e) => {
            setMessage(null);
            setStart(e.target.value);
          }}
          className="mb-5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent sm:w-80"
        >
          {START_PAGES.map((p) => (
            <option key={p.href} value={p.href}>
              {t(`start.${p.href}`)}
            </option>
          ))}
        </select>

        {PRO_ENGLISH_ENABLED && (
          <>
            <label htmlFor="ui_lang" className="mb-1 block text-sm font-medium text-slate-700">
              {t("language")}
            </label>
            <p className="mb-2 text-xs text-slate-500">{t("languageHint")}</p>
            <select
              id="ui_lang"
              value={lang}
              onChange={(e) => {
                setMessage(null);
                setLang(e.target.value === "en" ? "en" : "it");
              }}
              className="mb-5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent sm:w-80"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-gr-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? t("saving") : t("save")}
        </button>
        {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</span>}
        {!message && density === "compatta" && savedDensity !== "compatta" && (
          <span className="text-xs text-gr-muted-2">{t("previewing")}</span>
        )}
      </div>
    </section>
  );
}
