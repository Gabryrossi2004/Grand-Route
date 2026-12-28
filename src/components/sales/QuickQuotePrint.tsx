"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { formatEuro } from "@/lib/price";
import { isBlankLine, lineTotals, quoteTotals, type QuickQuote } from "@/lib/quickQuote";
import { QUICK_TEXTS } from "./quickQuote.texts";

const never = () => () => {};
const NUM = "py-1.5 pl-3 text-right align-top tabular-nums whitespace-nowrap";

// Il foglio che esce dalla stampante (o dal PDF): sullo schermo non si vede. Sta fuori dalla pagina, che in stampa sparisce tutta,
// così non restano né il menu né fogli bianchi in fondo.
export default function QuickQuotePrint({ quote }: { quote: QuickQuote }) {
  const t = useTexts(QUICK_TEXTS);
  const { locale } = useI18n();
  const ready = useSyncExternalStore(never, () => true, () => false);
  if (!ready) return null;

  const euro = (v: number | null) => (v === null ? "–" : formatEuro(v, locale));
  const percent = (v: number | null) => (v === null ? "–" : `${v.toLocaleString(locale, { maximumFractionDigits: 2 })}%`);
  const lines = quote.lines.filter((l) => !isBlankLine(l));
  const totals = quoteTotals(lines);
  return createPortal(
    <div id="quick-quote-print" className="hidden bg-white text-sm text-black print:block">
      <style>{"@media print { body > *:not(#quick-quote-print) { display: none !important; } }"}</style>
      <p className="text-xs">
        {t("printInternal")} · {new Date().toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <h1 className="mt-1 break-words text-2xl font-semibold">{quote.title.trim() || t("untitled")}</h1>
      {quote.client_name.trim() && <p className="mt-0.5 break-words">{t("client")}: {quote.client_name}</p>}
      <table className="mt-5 w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-black text-xs">
            <th className="py-1.5 text-left">{t("item")}</th>
            <th className={NUM}>{t("net")}</th>
            <th className={NUM}>{t("pct")}</th>
            <th className={NUM}>{t("gross")}</th>
            <th className={NUM}>{t("commission")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => {
            const all = lineTotals(l);
            return (
              <tr key={l.id} className="break-inside-avoid border-b border-slate-300">
                <td className="py-1.5 align-top [overflow-wrap:anywhere]">
                  {l.label || "–"}
                  {l.qty > 1 && <span className="block text-xs">{t("printEach", { n: l.qty, net: euro(l.net), gross: euro(l.gross) })}</span>}
                </td>
                <td className={NUM}>{euro(all.net)}</td>
                <td className={NUM}>{percent(l.pct)}</td>
                <td className={NUM}>{euro(all.gross)}</td>
                <td className={NUM}>{euro(all.commission)}</td>
              </tr>
            );
          })}
          {/* nel corpo e non in fondo alla tabella: un <tfoot> si ripeterebbe su ogni foglio */}
          <tr className="break-inside-avoid border-t-2 border-black font-semibold">
            <td className="py-2">{t("total")}</td>
            <td className={NUM}>{euro(totals.net)}</td>
            <td className={NUM}>{percent(totals.pct)}</td>
            <td className={NUM}>{euro(totals.gross)}</td>
            <td className={NUM}>{euro(totals.commission)}</td>
          </tr>
        </tbody>
      </table>
      {totals.incomplete > 0 && <p className="mt-2 text-xs">{t(totals.incomplete === 1 ? "incomplete_one" : "incomplete_other", { n: totals.incomplete })}</p>}
      {quote.notes.trim() && (
        <>
          <h2 className="mt-6 font-semibold">{t("notes")}</h2>
          <p className="mt-1 whitespace-pre-line [overflow-wrap:anywhere]">{quote.notes}</p>
        </>
      )}
    </div>,
    document.body,
  );
}
