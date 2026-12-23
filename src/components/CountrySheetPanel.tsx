"use client";

import { countryNameIn } from "@/lib/geo/countryCodes";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { SHEET_TEXTS } from "@/components/atlas.texts";
import { useEffect, useState } from "react";
import { Check, Link2, Loader2, Pencil, Printer, Sparkles, X } from "lucide-react";
import {
  generateCountrySheet,
  getCountrySheet,
  getPracticalGuide,
  previewCustomCountrySheet,
  resetCountrySheet,
  saveCountrySheet,
  type CountrySheet,
} from "@/lib/actions/countrySheet";
import type { CountrySheetContent } from "@/lib/countrySheetAi";
import type { CustomizeOptions } from "@/lib/countrySheetShared";
import CountrySheetCustomize from "@/components/CountrySheetCustomize";
import CountrySheetEditor from "@/components/CountrySheetEditor";
import CountrySheetView from "@/components/CountrySheetView";
import type { PracticalRow } from "@/data/practical";
import AgencyItinerariesSection from "@/components/AgencyItinerariesSection";
import CountrySuppliers from "@/components/CountrySuppliers";
import ShareSheetBar from "@/components/ShareSheetBar";
import { flagOf } from "@/lib/geo/countryCodes";


// Scheda paese per presentare una destinazione ai clienti: scheda tecnica + descrizione con 4 foto.
export default function CountrySheetPanel({
  code,
  name,
  onClose,
  initial,
}: {
  code: string;
  name: string;
  onClose: () => void;
  initial?: CountrySheet; // scheda già pronta (anteprima)
}) {
  const t = useTexts(SHEET_TEXTS);
  const { lang, locale } = useI18n();
  const [sheet, setSheet] = useState<CountrySheet | null>(initial ?? null);
  const [practical, setPractical] = useState<PracticalRow[]>([]);
  const [loading, setLoading] = useState(!initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // personalizzazione: richieste a Zefiro, proposta da approvare, modifica a mano
  const [mode, setMode] = useState<"view" | "customize" | "proposal" | "edit">("view");
  const [proposal, setProposal] = useState<CountrySheetContent | null>(null);
  const [draft, setDraft] = useState<CountrySheetContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!initial)
      getCountrySheet(code).then((res) => {
        if (!alive) return;
        if (res.ok) setSheet(res.sheet);
        else setError(res.error);
        setLoading(false);
      });
    getPracticalGuide(code)
      .then((rows) => alive && setPractical(rows))
      .catch(() => {}); // senza guida pratica la scheda resta completa
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [code, onClose, initial]);

  async function generate() {
    setBusy(true);
    setError(null);
    const res = await generateCountrySheet(code);
    setBusy(false);
    if (res.ok) {
      setSheet(res.sheet);
      setMode("view");
    } else setError(res.error);
  }

  async function runCustomize(opts: CustomizeOptions) {
    if (!sheet) return;
    setBusy(true);
    setError(null);
    const res = await previewCustomCountrySheet(code, sheet.content, opts);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setProposal(res.content);
    setMode("proposal");
    document.getElementById("country-sheet-body")?.scrollTo({ top: 0 });
  }

  async function saveContent(content: CountrySheetContent) {
    if (!sheet) return;
    setSaving(true);
    setError(null);
    const res = await saveCountrySheet(code, content, sheet.photos);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setSheet(res.sheet);
    setProposal(null);
    setDraft(null);
    setMode("view");
  }

  async function resetToLibrary() {
    if (!window.confirm(t("confirmReset"))) return;
    setBusy(true);
    setError(null);
    const res = await resetCountrySheet(code);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setSheet(res.sheet);
    setMode("view");
  }

  const c = mode === "proposal" && proposal ? proposal : sheet?.content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-[#0b1626]/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t("sheetOf", { name })}
    >
      <button
        type="button"
        aria-label={t("close")}
        onClick={onClose}
        className="absolute inset-0 cursor-default print:hidden"
      />
      <div className="country-sheet-print relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden bg-gr-cream text-gr-primary-ink shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
        {/* intestazione */}
        {/* su telefono: bandiera e pulsanti sulla prima riga, nome e frase sotto a tutta larghezza */}
        <div className="flex flex-wrap items-start gap-x-3 gap-y-2 border-b border-gr-line bg-gr-primary px-4 py-3 text-white sm:flex-nowrap sm:px-5 sm:py-4">
          <span className="order-1 text-4xl leading-none">{flagOf(code)}</span>
          <div className="order-3 min-w-0 basis-full sm:order-2 sm:basis-0 sm:flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#e3c27a]">
              {t("countrySheet")}
            </p>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight">
              {name}
            </h2>
            {c?.tagline && (
              <p className="mt-0.5 text-sm italic text-white/85">{c.tagline}</p>
            )}
          </div>
          <div className="order-2 ml-auto flex shrink-0 items-center gap-1 sm:order-3 print:hidden">
            {sheet && mode === "view" && (
              <>
                <button
                  type="button"
                  onClick={() => setMode("customize")}
                  className="flex items-center gap-1.5 rounded-full bg-[#e3c27a] px-3 py-1.5 text-xs font-semibold text-gr-primary-ink hover:bg-[#f0d596]"
                  title={t("customizeTitle")}
                >
                  <Sparkles size={14} /> <span className="hidden sm:inline">{t("customize")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(structuredClone(sheet.content));
                    setMode("edit");
                  }}
                  className="flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
                  title={t("editTitle")}
                >
                  <Pencil size={14} /> <span className="hidden sm:inline">{t("edit")}</span>
                </button>
                {!initial && (
                  <button
                    type="button"
                    onClick={() => setShowShare((v) => !v)}
                    className="flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
                    title={t("shareTitle")}
                  >
                    <Link2 size={14} /> <span className="hidden sm:inline">{t("share")}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1.5 text-xs font-medium hover:bg-white/10"
                  title={t("printTitle")}
                >
                  <Printer size={14} />{" "}
                  <span className="hidden sm:inline">{t("print")}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("closeSheet")}
              className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div id="country-sheet-body" className="flex-1 overflow-y-auto">
          {loading ? (
            <p className="flex items-center gap-2 p-8 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin" /> {t("opening")}
            </p>
          ) : !sheet ? (
            <div className="flex flex-col items-start gap-3 p-6 sm:p-8">
              <p className="max-w-xl text-sm text-slate-700">
                <Bold text={t("notReady", { name })} />
              </p>
              <button
                type="button"
                onClick={generate}
                disabled={busy || !!error?.includes("SQL")}
                className="flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-strong disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Sparkles size={16} />
                )}
                {busy ? t("generating") : t("generate")}
              </button>
              {error && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {error}
                </p>
              )}
            </div>
          ) : mode === "edit" && draft ? (
            <>
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-gr-line bg-gr-cream/95 px-5 py-3 backdrop-blur sm:px-6">
                <p className="text-sm font-medium text-gr-primary">{t("editing")}</p>
                <div className="flex items-center gap-2">
                  {error && <span className="text-sm text-red-700">{error}</span>}
                  <button type="button" onClick={() => setMode("view")} className="rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-white">
                    {t("cancel")}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveContent(draft)}
                    className="flex items-center gap-1.5 rounded-full bg-gr-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-gr-primary-strong disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {t("save")}
                  </button>
                </div>
              </div>
              <CountrySheetEditor draft={draft} onChange={setDraft} />
            </>
          ) : (
            <>
            {showShare && mode === "view" && !initial && <ShareSheetBar code={code} onClose={() => setShowShare(false)} />}
            {mode === "customize" && (
              <CountrySheetCustomize
                busy={busy}
                error={error}
                canReset={!!sheet.libraryAvailable && !sheet.fromLibrary}
                onRun={runCustomize}
                onRegenerate={generate}
                onReset={resetToLibrary}
                onClose={() => {
                  setMode("view");
                  setError(null);
                }}
              />
            )}
            {mode === "proposal" && (
              <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-gr-accent-strong bg-[#fff6dd] px-5 py-3 sm:px-6 print:hidden">
                <p className="flex items-center gap-2 text-sm font-medium text-gr-primary">
                  <Sparkles size={16} className="text-gr-accent-strong" /> {t("proposal")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {error && <span className="text-sm text-red-700">{error}</span>}
                  <button type="button" onClick={() => setMode("customize")} className="rounded-full px-3 py-1.5 text-sm text-gr-primary hover:bg-white">
                    {t("changeRequests")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraft(structuredClone(proposal!));
                      setMode("edit");
                    }}
                    className="rounded-full px-3 py-1.5 text-sm text-gr-primary hover:bg-white"
                  >
                    {t("touchUp")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProposal(null);
                      setMode("view");
                    }}
                    className="rounded-full px-3 py-1.5 text-sm text-slate-600 hover:bg-white"
                  >
                    {t("discard")}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveContent(proposal!)}
                    className="flex items-center gap-1.5 rounded-full bg-gr-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-gr-primary-strong disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {t("saveVersion")}
                  </button>
                </div>
              </div>
            )}
            <CountrySheetView
              content={c!}
              photos={sheet.photos}
              showAgentTips
              practical={practical}
              useItinerary={mode === "view" ? { code, label: countryNameIn(code, lang) } : undefined}
              note={t("noteUpdated", {
                what: mode === "proposal" ? t("noteProposal") : sheet.fromLibrary ? t("noteLibrary") : t("noteCustom"),
                date: new Date(sheet.updatedAt).toLocaleDateString(locale, { timeZone: "Europe/Rome" }),
              })}
              extra={
                <>
                  {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 print:hidden">{error}</p>}
                  {mode === "view" && !initial && code !== "IT" && <AgencyItinerariesSection kind="country" placeKey={code} />}
                  {mode === "view" && <CountrySuppliers code={code} />}
                </>
              }
            />
            </>
          )}
        </div>
      </div>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .country-sheet-print, .country-sheet-print * { visibility: visible !important; }
          .country-sheet-print { position: absolute !important; inset: 0 !important; max-height: none !important; overflow: visible !important; box-shadow: none !important; border-radius: 0 !important; }
          .country-sheet-print .overflow-y-auto { overflow: visible !important; }
        }
      `}</style>
    </div>
  );
}
