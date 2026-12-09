"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { BACKGROUNDS, PALETTES, isHex, paletteVars, type BackgroundId, type PaletteId } from "@/lib/palettes";
import { savePalette } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { SETTINGS_TEXTS } from "./settings.texts";

// Impostazioni → Colori dell'agenzia: un tema (colore principale + accento) e uno sfondo.
// L'anteprima qui sotto cambia subito; quando si salva cambiano il gestionale (per tutto il team) e, con il
// colore principale, le pagine che ricevono i clienti. Lo sfondo vale solo per il gestionale.
export default function PaletteCard({
  initialPalette,
  initialBackground,
  brandColor,
  canEdit,
}: {
  initialPalette: PaletteId;
  initialBackground: BackgroundId;
  brandColor: string | null;
  canEdit: boolean;
}) {
  const t = useTexts(SETTINGS_TEXTS);
  const [palette, setPalette] = useState<PaletteId>(initialPalette);
  const [background, setBackground] = useState<BackgroundId>(initialBackground);
  const [saved, setSaved] = useState(`${initialPalette}|${initialBackground}`);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = `${palette}|${background}` !== saved;
  const preview = useMemo(() => paletteVars({ palette, background }), [palette, background]);
  // Agenzie che avevano scelto un colore a mano (prima dei temi): i clienti lo vedono finché non si salva un tema
  const [clientColor, setClientColor] = useState(isHex(brandColor) ? brandColor.toLowerCase() : null);
  const legacyColor = clientColor && clientColor !== paletteVars({ palette: initialPalette, background: initialBackground }).primary.toLowerCase() ? clientColor : null;

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await savePalette(palette, background);
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else {
        setSaved(`${palette}|${background}`);
        setClientColor(preview.primary.toLowerCase());
        setMessage({ ok: true, text: t("colorsSaved") });
      }
    } catch {
      setMessage({ ok: false, text: t("saveFailed") });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="colori" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("colorsTitle")}</h2>
      <p className="mb-4 text-xs text-slate-500">
        {t("colorsHint")}
      </p>
      {legacyColor && canEdit && (
        <p className="mb-4 flex items-center gap-2 rounded-lg bg-gr-cream px-3 py-2 text-xs text-gr-muted-2">
          <span className="h-4 w-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: legacyColor }} aria-hidden />
          {t("legacyColor")}
        </p>
      )}

      {!canEdit && (
        <p className="mb-4 rounded-lg bg-gr-cream px-3 py-2 text-sm text-gr-muted-2">{t("colorsOwner")}</p>
      )}

      <fieldset disabled={!canEdit || saving} className="disabled:opacity-80">
        <legend className="mb-2 block text-sm font-medium text-slate-700">{t("theme")}</legend>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PALETTES.map((p) => {
            const on = palette === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setPalette(p.id);
                }}
                className={`relative flex flex-col items-start gap-1.5 rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                  <span className="h-6 w-6 rounded-full border-2 border-white" style={{ backgroundColor: p.primary }} />
                  <span className="h-6 w-6 rounded-full border-2 border-white" style={{ backgroundColor: p.accent }} />
                </span>
                <span className="min-w-0 font-medium leading-tight text-slate-800">{p.id === "grand-route" ? p.label : t(`pal_${p.id}` as const)}</span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>

        <p className="mb-2 block text-sm font-medium text-slate-700">{t("background")}</p>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {BACKGROUNDS.map((b) => {
            const on = background === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setBackground(b.id);
                }}
                className={`relative flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-md border border-black/10"
                  style={{ background: b.id === "bianco" ? "linear-gradient(135deg,#f6f7f9,#e6eaf0)" : "linear-gradient(135deg,#faf3e6,#edddb8)" }}
                  aria-hidden
                />
                <span className="min-w-0 pr-4">
                  <span className="block text-sm font-medium text-slate-800">{t(`bg_${b.id}` as const)}</span>
                  <span className="block text-xs text-slate-500">{t(`bg_${b.id}_h` as const)}</span>
                </span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Anteprima: un pezzo di gestionale con i colori scelti */}
      <p className="mb-2 text-sm font-medium text-slate-700">{t("preview")}</p>
      <div
        style={(preview.vars ?? undefined) as React.CSSProperties | undefined}
        className="mb-4 overflow-hidden rounded-lg border border-gr-line bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end p-4"
        aria-hidden
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-[family-name:var(--font-display)] text-base font-semibold text-gr-primary">{t("pvTrip")}</span>
          <span className="rounded-full bg-gr-accent/25 px-2.5 py-0.5 text-xs font-medium text-gr-accent-deep">{t("pvConfirmed")}</span>
        </div>
        <div className="mb-3 rounded-lg border border-gr-line bg-white p-3">
          <p className="text-sm font-medium text-gr-primary-ink">{t("pvDay")}</p>
          <p className="text-xs text-gr-muted">{t("pvDayText")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-medium text-white">{t("pvSend")}</span>
          <span className="rounded-lg border border-gr-line bg-gr-paper px-3 py-1.5 text-xs font-medium text-gr-primary">{t("pvEdit")}</span>
          <span className="rounded-lg bg-gr-accent-strong px-3 py-1.5 text-xs font-medium text-white">{t("pvAsk")}</span>
        </div>
      </div>
      {preview.adjusted && (
        <p className="mb-4 text-xs text-gr-muted-2">
          {t("darkened")}
        </p>
      )}

      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-gr-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? t("saving") : t("saveColors")}
          </button>
          {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</span>}
        </div>
      )}
    </section>
  );
}
