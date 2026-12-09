"use client";

import { useState } from "react";
import { Loader2, Sparkles, X } from "lucide-react";
import { SHEET_SECTIONS, type CustomizeOptions, type SheetSectionId } from "@/lib/countrySheetShared";
import { useTexts } from "@/components/I18nProvider";
import { SHEET_TEXTS } from "@/components/atlas.texts";

const AUDIENCES = ["aud1", "aud2", "aud3", "aud4", "aud5", "aud6", "aud7", "aud8"] as const;
const TONES = ["elegante", "emozionale", "pratico"] as const satisfies readonly CustomizeOptions["tone"][];
const LENGTHS = ["breve", "uguale", "dettagliata"] as const satisfies readonly CustomizeOptions["length"][];

// Le richieste per Zefiro: cosa cambiare, per chi, con quale tono e lunghezza, quali parti della scheda
export default function CountrySheetCustomize({
  busy,
  error,
  canReset,
  onRun,
  onRegenerate,
  onReset,
  onClose,
}: {
  busy: boolean;
  error: string | null;
  canReset: boolean;
  onRun: (opts: CustomizeOptions) => void;
  onRegenerate: () => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const t = useTexts(SHEET_TEXTS);
  const [instructions, setInstructions] = useState("");
  const [audience, setAudience] = useState<string[]>([]);
  const [tone, setTone] = useState<CustomizeOptions["tone"]>("elegante");
  const [length, setLength] = useState<CustomizeOptions["length"]>("uguale");
  const [sections, setSections] = useState<SheetSectionId[]>(["description"]);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition ${on ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary hover:border-gr-accent-strong"}`;

  return (
    <section className="mx-5 mt-5 rounded-2xl border border-gr-accent-strong bg-white p-4 sm:mx-6 print:hidden">
      <div className="flex items-start justify-between gap-3">
        <h3 className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">
          <Sparkles size={18} className="text-gr-accent-strong" /> {t("cTitle")}
        </h3>
        <button type="button" onClick={onClose} aria-label={t("cClose")} className="rounded-full p-1 text-slate-400 hover:text-slate-700">
          <X size={18} />
        </button>
      </div>
      <p className="mt-0.5 text-sm text-slate-500">{t("cIntro")}</p>

      <label className="mt-3 block text-sm font-medium text-slate-700">
        {t("cWhat")}
        <textarea
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
          rows={3}
          placeholder={t("cWhatPh")}
          className="mt-1 w-full rounded-xl border border-gr-line p-2.5 text-sm font-normal"
        />
      </label>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div>
          <p className="mb-1.5 text-sm font-medium text-slate-700">{t("cAudience")}</p>
          <div className="flex flex-wrap gap-1.5">
            {AUDIENCES.map((k) => t(k)).map((a) => (
              <button key={a} type="button" onClick={() => setAudience((l) => toggle(l, a))} className={chip(audience.includes(a))}>
                {a}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">{t("cTone")}</p>
            <div className="flex flex-wrap gap-1.5">
              {TONES.map((id) => (
                <button key={id} type="button" onClick={() => setTone(id)} className={chip(tone === id)}>
                  {t(`tone_${id}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">{t("cLength")}</p>
            <div className="flex flex-wrap gap-1.5">
              {LENGTHS.map((id) => (
                <button key={id} type="button" onClick={() => setLength(id)} className={chip(length === id)}>
                  {t(`len_${id}`)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <p className="mb-1.5 text-sm font-medium text-slate-700">{t("cSections")}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {SHEET_SECTIONS.map((sct) => (
            <label key={sct.id} className="inline-flex items-center gap-1.5 text-sm text-slate-700">
              <input type="checkbox" checked={sections.includes(sct.id)} onChange={() => setSections((l) => toggle(l, sct.id))} />
              {t(`sec_${sct.id}`)}
            </label>
          ))}
        </div>
      </div>

      {error && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || sections.length === 0}
          onClick={() => onRun({ instructions, audience, tone, length, sections })}
          className="flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-strong disabled:opacity-60"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy ? t("cPreparing") : t("cPrepare")}
        </button>
        <button type="button" onClick={onRegenerate} disabled={busy} className="text-sm text-slate-500 underline hover:text-gr-primary disabled:opacity-60">
          {t("cRedo")}
        </button>
        {canReset && (
          <button type="button" onClick={onReset} disabled={busy} className="text-sm text-slate-500 underline hover:text-gr-primary disabled:opacity-60">
            {t("cReset")}
          </button>
        )}
      </div>
    </section>
  );
}
