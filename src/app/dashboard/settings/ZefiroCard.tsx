"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Zefiro from "@/components/Zefiro";
import { ZEFIRO_RESET_EVENT } from "@/components/ZefiroFloating";
import { ASSISTANT_NAME, ZEFIRO_VARIANTS, type ZefiroMode, type ZefiroVariantId } from "@/lib/assistant";
import { setAvatarStyle, setAvatarVisible } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { SETTINGS_TEXTS } from "./settings.texts";

// Mostra o nasconde Zefiro che fluttua sullo schermo, e lo rimette al suo posto.
export default function ZefiroCard({
  initiallyVisible,
  initialStyle,
}: {
  initiallyVisible: boolean;
  initialStyle: ZefiroMode;
}) {
  const t = useTexts(SETTINGS_TEXTS);
  const router = useRouter();
  const [visible, setVisible] = useState(initiallyVisible);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [style, setStyle] = useState<ZefiroMode>(initialStyle);
  // In modalità "dinamico" l'anteprima mostra tutti i costumi a rotazione
  const [cycle, setCycle] = useState(0);
  useEffect(() => {
    if (style !== "dinamico") return;
    const timer = setInterval(() => setCycle((n) => (n + 1) % ZEFIRO_VARIANTS.length), 2600);
    return () => clearInterval(timer);
  }, [style]);
  const previewVariant: ZefiroVariantId = style === "dinamico" ? ZEFIRO_VARIANTS[cycle].id : style;
  const [mood, setMood] = useState<"idle" | "happy">("idle");

  async function chooseStyle(next: ZefiroMode) {
    if (next === style) return;
    const previous = style;
    setStyle(next);
    setMood("happy");
    setTimeout(() => setMood("idle"), 1600);
    setMessage(null);
    try {
      const result = await setAvatarStyle(next);
      if ("error" in result) {
        setStyle(previous);
        setMessage(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setStyle(previous);
      setMessage(t("saveFailedConn"));
    }
  }

  async function toggle(next: boolean) {
    setVisible(next);
    setSaving(true);
    setMessage(null);
    try {
      const result = await setAvatarVisible(next);
      if ("error" in result) {
        setVisible(!next);
        setMessage(result.error);
      } else {
        router.refresh();
      }
    } catch {
      setVisible(!next);
      setMessage(t("saveFailedConn"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="zefiro" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-4 text-lg font-medium text-gr-primary">{t("lookTitle", { name: ASSISTANT_NAME })}</h2>
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="shrink-0 self-center rounded-2xl bg-gr-cream/80 p-2">
          <Zefiro size={170} state={mood} variant={previewVariant} />
        </div>
        <fieldset className="min-w-0 flex-1">
          <legend className="mb-2 text-sm font-medium text-slate-700">{t("costume")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              {
                id: "dinamico" as ZefiroMode,
                name: t("dynamic"),
                description: t("dynamicHint"),
              },
              ...ZEFIRO_VARIANTS,
            ].map((option) => (
              <label
                key={option.id}
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition ${
                  option.id === "dinamico" ? "sm:col-span-2" : ""
                } ${style === option.id ? "border-gr-accent bg-gr-cream" : "border-slate-200 hover:bg-slate-50"}`}
              >
                <input
                  type="radio"
                  name="zefiro_style"
                  value={option.id}
                  checked={style === option.id}
                  onChange={() => chooseStyle(option.id)}
                  className="mt-1"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-800">{option.id === "dinamico" ? option.name : t(`var_${option.id}` as const)}</span>
                  {option.id === "dinamico" && (
                    <span className="block text-xs text-slate-500">{option.description}</span>
                  )}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={visible}
          disabled={saving}
          onChange={(e) => toggle(e.target.checked)}
        />
        {t("showOnScreen", { name: ASSISTANT_NAME })}
      </label>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(ZEFIRO_RESET_EVENT))}
        className="mt-4 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        {t("resetPosition", { name: ASSISTANT_NAME })}
      </button>
      {message && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
