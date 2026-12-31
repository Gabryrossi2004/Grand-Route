"use client";

import { useEffect, useState } from "react";
import { History, X } from "lucide-react";
import type { WebAsked } from "@/lib/webAsk";
import { useI18n, useTexts } from "./I18nProvider";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";

const WHERE = "/dashboard/cerca";
const SHORT = 3;

/** «Le tue ricerche»: quelle su internet degli ultimi 30 giorni. Riaprirne una è gratis. full = l'elenco intero, chiesto apposta. */
export default function RecentSearches({ onPick, full = false }: { onPick: (q: string) => void; full?: boolean }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const [list, setList] = useState<WebAsked[] | null>(null);
  const [all, setAll] = useState(full);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    let here = true;
    fetch(WHERE, { cache: "no-store" })
      .then(async (answer) => (answer.ok && !answer.redirected ? ((await answer.json()) as { asked: WebAsked[] }).asked : []))
      .catch(() => []) // senza rete la barra funziona lo stesso
      .then((asked) => here && setList(asked));
    return () => {
      here = false;
    };
  }, []);

  const forget = async (key: string | null) => {
    const answer = await fetch(`${WHERE}${key ? `?k=${key}` : ""}`, { method: "DELETE" }).catch(() => null);
    const gone = Boolean(answer?.ok && !answer.redirected);
    setProblem(!gone);
    if (gone) setList((now) => (key ? (now ?? []).filter((a) => a.key !== key) : []));
  };

  if (!list || (!list.length && !full)) return null;
  if (!list.length) return <p className="rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">{t("histNone")}</p>;
  return (
    <section aria-label={t("histTitle")} className="my-2 rounded-xl border border-gr-line bg-white px-2 py-1.5">
      <h3 className="flex items-center gap-1.5 px-1 pb-0.5 text-[11px] font-medium text-slate-500">
        <History size={12} aria-hidden /> {t("histTitle")}
      </h3>
      <ul>
        {(all ? list : list.slice(0, SHORT)).map((a) => (
          <li key={a.key} className="flex items-center gap-1">
            <button type="button" onClick={() => onPick(a.q)} title={a.q} className="flex min-w-0 flex-1 items-baseline gap-2 rounded-lg px-1 py-1 text-left text-sm text-gr-primary hover:bg-gr-cream">
              <span className={all ? "min-w-0 flex-1 break-words" : "min-w-0 flex-1 truncate"}>{a.q}</span>
              <span className="shrink-0 text-[11px] text-slate-500">{new Date(`${a.on}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
            </button>
            {all && (
              <button type="button" onClick={() => void forget(a.key)} aria-label={t("histForget", { q: a.q })} className="rounded p-1 text-slate-400 hover:text-slate-700">
                <X size={13} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {problem && <p role="alert" className="px-1 text-xs text-red-700">{t("histProblem")}</p>}
      {all ? (
        <p className="flex flex-wrap items-center gap-x-2 px-1 pb-0.5 pt-1 text-[11px] text-slate-500">
          {t("histNote")}
          <button type="button" onClick={() => void forget(null)} className="font-medium underline hover:text-gr-primary">{t("histForgetAll")}</button>
        </p>
      ) : (
        <button type="button" onClick={() => setAll(true)} className="px-1 pb-0.5 text-[11px] font-medium text-gr-accent-strong hover:underline">{t("histAll", { n: list.length })}</button>
      )}
    </section>
  );
}
