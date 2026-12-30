"use client";

import { useOptimistic, useState, useTransition } from "react";
import { X } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { forgetLearned, setZefiroLearning } from "@/lib/actions/zefiroLearn";
import type { LearnedRow } from "@/lib/zefiroLearnServer";
import { LOOK_TEXTS } from "./personalizza.texts";

// Tutto quello che Zefiro ha imparato da questa persona: si vede, si cancella, si spegne (docs/ZEFIRO-IMPARA.md)
export default function ZefiroLearnCard({ rows, learn, share }: { rows: LearnedRow[]; learn: boolean; share: boolean }) {
  const t = useTexts(LOOK_TEXTS);
  const [pending, start] = useTransition();
  const [on, setOn] = useOptimistic({ learn, share }); // la spunta risponde subito; se il salvataggio fallisce torna com'era
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const run = (work: () => Promise<{ ok: true } | { error: string }>) =>
    start(async () => {
      const result = await work().catch(() => ({ error: t("saveFailed") }));
      setProblem("error" in result ? result.error : null);
      setSure(false);
    });

  const toggle = (what: "learn" | "share", value: boolean) =>
    run(() => {
      setOn({ ...on, [what]: value });
      return setZefiroLearning(what, value);
    });

  const describe = (row: LearnedRow) => {
    if (row.kind === "phrase") return t("learnPhrase", { say: row.say, means: row.means });
    if (row.kind === "habit") return row.means;
    const [lang, part] = row.say.split(":");
    return `${t(part === "hello" ? "mailHello" : "mailBye")}${lang === "en" ? ` (${t("inEnglish")})` : ""}: ${row.means}`;
  };
  const group = (kind: LearnedRow["kind"], title: string) => {
    const list = rows.filter((r) => r.kind === kind);
    if (!list.length) return null;
    return (
      <div className="mt-3">
        <h4 className="text-xs font-medium text-slate-500">{title}</h4>
        <ul className="mt-1 divide-y divide-gr-sand">
          {list.map((row) => (
            <li key={row.id} className="flex items-center gap-2 py-1.5 text-sm text-slate-800">
              <span className="min-w-0 flex-1 break-words">
                {describe(row)}
                {kind === "habit" && <span className="ml-1.5 text-xs text-slate-500">{row.uses === 1 ? t("learnTimesOne") : t("learnTimes", { n: row.uses })}</span>}
              </span>
              <button type="button" disabled={pending} onClick={() => run(() => forgetLearned(row.id))} aria-label={t("forgetThis", { what: describe(row) })} title={t("forget")} className="rounded p-1.5 text-slate-500 hover:bg-gr-cream hover:text-slate-800 disabled:opacity-50">
                <X size={14} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <section id="zefiro-impara" className="mt-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("learnTitle")}</h2>
      <p className="mb-4 text-xs text-slate-500">{t("learnIntro")}</p>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on.learn} disabled={pending} onChange={(e) => toggle("learn", e.target.checked)} />
        {t("learnOn")}
      </label>
      {!on.learn && <p className="mt-1 pl-6 text-xs text-slate-500">{t("learnOffNote")}</p>}
      <label className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on.share} disabled={pending} aria-describedby="zefiro-share-note" onChange={(e) => toggle("share", e.target.checked)} />
        {t("shareOn")}
      </label>
      <p id="zefiro-share-note" className="mt-1 pl-6 text-xs text-slate-500">{t("shareNote")}</p>

      <h3 className="mt-5 text-sm font-medium text-gr-primary">{t("learnWhat")}</h3>
      {rows.length === 0 && <p className="mt-1 text-sm text-slate-600">{t("learnNone")}</p>}
      {group("phrase", t("learnPhrases"))}
      {group("habit", t("learnHabits"))}
      {group("mail", t("learnMail"))}
      {rows.length > 0 && !sure && (
        <button type="button" disabled={pending} onClick={() => setSure(true)} className="mt-4 text-xs font-medium text-[#b0413e] underline">{t("forgetAll")}</button>
      )}
      {sure && (
        <div role="group" className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-700">
          {t("forgetSure")}
          <button type="button" disabled={pending} onClick={() => run(() => forgetLearned(null))} className="rounded-lg bg-[#b0413e] px-3 py-1.5 text-xs font-semibold text-white">{t("forgetAll")}</button>
          <button type="button" disabled={pending} onClick={() => setSure(false)} className="rounded-lg border border-gr-line px-3 py-1.5 text-xs font-medium text-slate-600">{t("cancel")}</button>
        </div>
      )}
      {problem && <p role="alert" className="mt-3 text-sm text-red-700">{problem}</p>}
    </section>
  );
}
