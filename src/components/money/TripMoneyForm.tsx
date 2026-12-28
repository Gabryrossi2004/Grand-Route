"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import AmountBox, { BOX } from "@/components/sales/AmountBox";
import { saveTripMoney } from "@/lib/actions/tripMoney";
import { formatEuro } from "@/lib/price";
import { commission, editLine, type QuoteField } from "@/lib/quickQuote";
import { budgetLeft, budgetTotal, clientPrice, figuresOf, type Figures } from "@/lib/tripMoney";
import type { PriceMode } from "@/lib/types";
import BudgetFields, { type Budget } from "./BudgetFields";
import { MONEY_TEXTS } from "./money.texts";

const MODES = ["nessuno", "lordo", "commissioni"] as const satisfies readonly PriceMode[];

// Budget del cliente, conto della pratica (netto, commissione, lordo) e cosa vede il cliente, tutto in un modulo solo.
export default function TripMoneyForm({
  tripId,
  initialBudget,
  initialFigures,
  initialMode,
  services,
  ready,
}: {
  tripId: string;
  initialBudget: Budget;
  initialFigures: Figures;
  initialMode: PriceMode;
  services: { net: number | null; gross: number | null };
  ready: boolean; // la tabella c'è (migrazione 0114)
}) {
  const t = useTexts(MONEY_TEXTS);
  const { locale } = useI18n();
  const [budget, setBudget] = useState(initialBudget);
  const [figures, setFigures] = useState(initialFigures);
  const [mode, setMode] = useState(initialMode);
  const [result, setResult] = useState<{ ok: true } | { error: string } | null>(null);
  const [pending, start] = useTransition();

  const euro = (v: number) => formatEuro(v, locale);
  const changed = <T,>(set: (v: T) => void) => (v: T) => {
    setResult(null);
    set(v);
  };
  const edit = (field: QuoteField) => (v: number | null) => {
    setResult(null);
    setFigures((f) => {
      const { net, gross, pct, calc } = editLine({ id: "", label: "", ...f }, field, v);
      return { net, gross, pct, calc };
    });
  };
  const comm = commission(figures);
  const left = budgetLeft(budgetTotal(budget), figures.gross);
  const shown = clientPrice(mode, figures);
  const clientSees = shown.price_amount !== null || shown.price_net !== null;

  function save() {
    start(async () => {
      setResult(await saveTripMoney(tripId, { ...budget, ...figures, mode }).catch(() => ({ error: t("offline") })));
    });
  }

  const box = (field: QuoteField, hint: string) => (
    <div className="min-w-0">
      <label htmlFor={`money_${field}`} className="block text-sm font-medium text-slate-700">{t(field)}</label>
      <span id={`money_${field}_hint`} className="mb-1 block text-xs text-slate-500">{hint}</span>
      <AmountBox id={`money_${field}`} value={figures[field]} calculated={figures.calc === field} decimals={field === "pct" ? 0 : 2} positive={field !== "pct"} onChange={edit(field)} />
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!pending) save();
      }}
      className="flex flex-col gap-6"
    >
      {!ready && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{t("notReady")}</p>}

      <BudgetFields value={budget} onChange={changed(setBudget)} />

      <fieldset>
        <legend className="mb-2 font-semibold text-gr-primary">{t("figures")}</legend>
        <div className="grid max-w-xl items-end gap-3 sm:grid-cols-3">
          {box("net", t("netHint"))}
          {box("pct", t("pctHint"))}
          {box("gross", t("grossHint"))}
        </div>
        <p className="mt-2 text-xs text-slate-600">{t("help")}</p>
        {comm !== null && <p className={`mt-2 text-sm font-medium ${comm < 0 ? "text-red-700" : "text-gr-primary"}`}>{t("commission", { amount: euro(comm) })}</p>}
        <div aria-live="polite">
          {left !== null && (
            <p className={`mt-1 text-sm font-medium ${left < 0 ? "text-red-700" : "text-green-800"}`}>
              {left < 0 ? t("over", { amount: euro(-left) }) : left === 0 ? t("exact") : t("left", { amount: euro(left) })}
            </p>
          )}
        </div>
        {(services.net !== null || services.gross !== null) && (services.net !== figures.net || services.gross !== figures.gross) && (
          <p className="mt-3 text-sm text-slate-600">
            {t("services", { figures: [services.net !== null && t("servicesNet", { amount: euro(services.net) }), services.gross !== null && t("servicesGross", { amount: euro(services.gross) })].filter(Boolean).join(", ") })}{" "}
            <button type="button" onClick={() => changed(setFigures)(figuresOf(services.net ?? figures.net, services.gross ?? figures.gross))} className="font-medium text-gr-primary underline">
              {t("useServices")}
            </button>
          </p>
        )}
      </fieldset>

      <div>
        <label htmlFor="money_mode" className="mb-1 block text-sm font-medium text-slate-700">{t("client")}</label>
        <select id="money_mode" value={mode} onChange={(e) => changed(setMode)(e.target.value as PriceMode)} className={`${BOX} sm:!w-auto`}>
          {MODES.map((m) => (
            <option key={m} value={m}>{t(`mode_${m}`)}</option>
          ))}
        </select>
        <p className={`mt-1.5 text-xs ${mode !== "nessuno" && !clientSees ? "text-amber-800" : "text-slate-600"}`}>
          {mode === "nessuno"
            ? t("privateAll")
            : !clientSees
              ? t("missing")
              : mode === "lordo"
                ? t("private")
                : t("privateSplit", { net: euro(figures.net ?? 0), commission: euro(comm ?? 0), gross: euro(figures.gross ?? 0) })}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
          {pending ? t("saving") : t("save")}
        </button>
        {result && "ok" in result && (
          <p role="status" className="inline-flex items-center gap-1.5 text-sm font-medium text-green-800"><Check size={14} aria-hidden /> {t("saved")}</p>
        )}
        {result && "error" in result && <p role="alert" className="text-sm font-medium text-red-700">{result.error}</p>}
      </div>
    </form>
  );
}
