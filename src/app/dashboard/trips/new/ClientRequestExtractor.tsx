"use client";

import { useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import DropzoneUpload from "@/components/DropzoneUpload";
import type { ClientRequest } from "@/lib/clientRequestAi";
import { requestBudget } from "@/lib/tripMoney";
import type { RequestAnalysis } from "@/lib/requestAnalysis";
import type { Budget } from "@/components/money/BudgetFields";
import { analyzeClientRequestLocal, extractClientRequest } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { NEW_TRIP_TEXTS } from "@/components/newTrip.texts";

// Legge la richiesta del cliente (o di un'altra agenzia) e propone i dati del viaggio.
// Prima senza AI (gratis): dati, punti critici e cose da chiedere. L'AI solo se l'agente la chiede
// (o se ci sono solo foto e PDF). Non crea nulla: l'agente rivede sempre il risultato nel form.
export default function ClientRequestExtractor({
  onExtracted,
  onCancel,
}: {
  onExtracted: (data: ClientRequest, budget: Budget | null) => void;
  onCancel: () => void;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const formRef = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState<"local" | "ai" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsAi, setNeedsAi] = useState(false);
  const [result, setResult] = useState<{ analysis: RequestAnalysis; data: ClientRequest; attachmentsSkipped: boolean } | null>(null);

  async function analyze() {
    if (!formRef.current) return;
    setBusy("local");
    setError(null);
    setNeedsAi(false);
    try {
      const r = await analyzeClientRequestLocal(new FormData(formRef.current));
      if ("error" in r) setError(r.error);
      else if ("needsAi" in r) setNeedsAi(true);
      else setResult(r);
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  async function readWithAi() {
    if (!formRef.current) return;
    setBusy("ai");
    setError(null);
    try {
      const r = await extractClientRequest(new FormData(formRef.current));
      if ("error" in r) setError(r.error);
      else onExtracted(r.data, result && requestBudget(result.analysis));
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  const levelStyle = { attenzione: "border-amber-300 bg-amber-50 text-amber-900", suggerimento: "border-sky-200 bg-sky-50 text-sky-900", nota: "border-slate-200 bg-slate-50 text-slate-700" } as const;
  const levelLabel = { attenzione: t("levelWarn"), suggerimento: t("levelTip"), nota: t("levelNote") } as const;
  const order = { attenzione: 0, suggerimento: 1, nota: 2 } as const;

  return (
    <div className="flex flex-col gap-3">
      {/* il form resta montato anche quando si vede il risultato: serve per «Leggi con l'AI» */}
      <form
        ref={formRef}
        onSubmit={(e) => {
          e.preventDefault();
          analyze();
        }}
        className={result ? "hidden" : "flex flex-col gap-3"}
      >
        <p className="-mt-1 text-sm text-slate-500">{t("analyzeFreeHint")}</p>
        <div>
          <label htmlFor="text" className="mb-1 block text-sm font-medium text-slate-700">
            {t("emailText")}
          </label>
          <textarea
            id="text"
            name="text"
            rows={8}
            placeholder={t("emailTextPh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>
        <DropzoneUpload name="file" accept="image/*,.heic,.heif,application/pdf,.pdf,.docx,.xlsx,.csv,.txt,.md" label={t("emailUpload")} autoSubmit={false} multiple forAi />
        {needsAi && <p className="text-sm text-amber-700">{t("needsAi")}</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="mt-1 flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onCancel} disabled={!!busy} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
            {t("cancel")}
          </button>
          <button type="button" onClick={readWithAi} disabled={!!busy} title={t("readWithAiHint")} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60">
            {busy === "ai" ? t("readingRequest") : t("readWithAi")}
          </button>
          <button type="submit" disabled={!!busy} className="flex items-center gap-1.5 rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
            <Sparkles size={14} /> {busy === "local" ? t("analyzing") : t("analyzeFree")}
          </button>
        </div>
      </form>

      {result && (
        <div className="flex flex-col gap-3">
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <h3 className="text-sm font-semibold text-slate-800">{result.data.suggested_title}</h3>
            <h4 className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("resultTitle")}</h4>
            <ul className="mt-1 flex flex-col gap-1 text-sm text-slate-700">
              {result.analysis.summary.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            {result.attachmentsSkipped && <p className="mt-2 text-xs text-amber-700">{t("attachmentsSkipped")}</p>}

            <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("checksTitle")}</h4>
            {result.analysis.checks.length === 0 ? (
              <p className="mt-1 text-sm text-slate-500">{t("noChecks")}</p>
            ) : (
              <ul className="mt-1 flex flex-col gap-1.5">
                {[...result.analysis.checks]
                  .sort((a, b) => order[a.level] - order[b.level])
                  .map((c, i) => (
                    <li key={i} className={`rounded-md border px-3 py-2 text-sm ${levelStyle[c.level]}`}>
                      <span className="mr-1 font-semibold">{levelLabel[c.level]}:</span>
                      {c.text}
                    </li>
                  ))}
              </ul>
            )}

            {result.analysis.toAsk.length > 0 && (
              <>
                <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("askTitle")}</h4>
                <ul className="mt-1 list-disc pl-5 text-sm text-slate-700">
                  {result.analysis.toAsk.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500">{t("useDataHint")}</p>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setResult(null)} disabled={!!busy} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
              {t("back")}
            </button>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={readWithAi} disabled={!!busy} title={t("readWithAiHint")} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                {busy === "ai" ? t("readingRequest") : t("readWithAi")}
              </button>
              <button type="button" onClick={() => onExtracted(result.data, requestBudget(result.analysis))} disabled={!!busy} className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
                {t("useData")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
