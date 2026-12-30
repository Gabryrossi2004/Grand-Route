"use client";

import { Check, Lightbulb } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { setZefiroLearning } from "@/lib/actions/zefiroLearn";
import { answerLesson, setShare, useLearning } from "./zefiroLearning";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";

const YES = "rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-gr-primary-dark";
const NO = "rounded-lg border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-gr-cream";

/** «Quando scrivi così intendi questo?»: Zefiro chiede prima di ricordare. Dopo la prima volta chiede anche della condivisione. */
export function ZefiroLesson() {
  const t = useTexts(ZCMD_TEXTS);
  const { learned, lesson, told } = useLearning();
  const share = (on: boolean) => {
    setShare(on ? "on" : "off");
    void setZefiroLearning("share", on).then((r) => "error" in r && setShare("ask"), () => setShare("ask"));
  };
  if (!lesson && !told) return null;
  return (
    <div aria-live="polite" className="my-2 rounded-xl border border-gr-accent/40 bg-gr-cream/60 p-3 text-sm">
      {lesson && (
        <>
          <p className="flex items-start gap-1.5 font-semibold text-gr-primary"><Lightbulb size={15} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden /> {t("learnAsk", lesson)}</p>
          <p className="mt-1 text-xs text-slate-600">{t("learnAskNote")}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => void answerLesson(true)} className={YES}>{t("learnYes")}</button>
            <button type="button" onClick={() => void answerLesson(false)} className={NO}>{t("learnNo")}</button>
          </div>
        </>
      )}
      {told && <p className="flex items-start gap-1.5 text-slate-800">{told === "saved" && <Check size={15} className="mt-0.5 shrink-0 text-emerald-700" aria-hidden />} {t(told === "saved" ? "learnSaved" : told === "name" ? "learnName" : "learnError")}</p>}
      {told === "saved" && learned.share === "ask" && (
        <div className="mt-2 border-t border-gr-line pt-2">
          <p className="text-xs leading-snug text-slate-700">{t("shareAsk")}</p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => share(true)} className={YES}>{t("shareYes")}</button>
            <button type="button" onClick={() => share(false)} className={NO}>{t("shareNo")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Gli elenchi chiesti più spesso, a un clic. */
export function HabitChips({ onAsk }: { onAsk: (say: string) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { habits } = useLearning().learned;
  if (!habits.length) return null;
  return (
    <div role="group" aria-label={t("learnOften")} className="my-2 flex flex-wrap items-center gap-1.5 px-1">
      <span className="text-[11px] text-slate-500">{t("learnOften")}:</span>
      {habits.map((say) => (
        <button key={say} type="button" onClick={() => onAsk(say)} className="rounded-full border border-gr-line bg-gr-cream px-2.5 py-1 text-xs text-gr-primary hover:border-gr-accent">{say}</button>
      ))}
    </div>
  );
}
