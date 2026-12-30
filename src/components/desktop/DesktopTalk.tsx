"use client";

import { AlarmClock, AlertTriangle, Check, CornerDownLeft, Info, Paperclip, Sparkles, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { ZefiroLesson } from "@/components/ZefiroLesson";
import ZefiroResult from "@/components/ZefiroResult";
import { useLearning } from "@/components/zefiroLearning";
import { ZCMD_TEXTS } from "@/components/zefiroCommand.texts";
import { useI18n, useTexts } from "@/components/I18nProvider";
import type { BriefingItem } from "@/lib/agencyBriefing";
import type { CommandResult } from "@/lib/zefiroTypes";
import type { FileJob } from "@/lib/zefiroFile";
import type { Reminder } from "@/lib/zefiroReminder";
import { DESKTOP_TEXTS } from "./desktop.texts";

export type SummaryItem = Pick<BriefingItem, "id" | "tone" | "text" | "href">;
/** Una domanda e la sua risposta. */
export type Turn = {
  id: number;
  text: string;
  /** come l'ha letta Zefiro, se la frase l'aveva imparata */
  readAs?: string;
  waiting?: boolean;
  /** la risposta potrebbe arrivare dall'AI: si avvisa con la stellina */
  ai?: boolean;
  note?: string;
  result?: CommandResult;
  summary?: SummaryItem[];
};

const TONES = { alert: "bg-red-50 text-red-600", warn: "bg-amber-50 text-amber-700", info: "bg-[#eef2f8] text-gr-primary" } as const;
const SHOWN = 8;

export function Talk({ turns, onGo, onChange, onDrop, onAskHow }: { turns: Turn[]; onGo: (href: string) => void; onChange: (id: number, next: CommandResult) => void; onDrop: (id: number) => void; onAskHow: () => void }) {
  const t = useTexts(DESKTOP_TEXTS);
  const tz = useTexts(ZCMD_TEXTS);
  const end = useRef<HTMLDivElement>(null);
  const last = turns[turns.length - 1];
  const { lesson } = useLearning();
  useEffect(() => {
    void end.current?.scrollIntoView({ block: "end" });
  }, [turns.length, last?.waiting, lesson]);
  return (
    <div aria-live="polite" className="space-y-4">
      {turns.map((turn) => (
        <div key={turn.id} className="space-y-2">
          <p className="ml-auto w-fit max-w-[85%] break-words rounded-2xl rounded-br-md bg-gr-primary px-3 py-2 text-sm text-white">
            <span className="sr-only">{t("you")}: </span>
            {turn.text}
          </p>
          {turn.readAs && <p className="px-1 text-xs text-slate-500">{tz("learnRead", { text: turn.readAs })}</p>}
          {turn.waiting && (
            <p className="flex items-center gap-1.5 px-1 text-sm text-slate-500">
              {turn.ai && <Sparkles size={14} className="animate-pulse text-gr-accent-strong" aria-hidden />}
              {turn.ai ? tz("aiThinking") : tz("looking")}
            </p>
          )}
          {turn.note && <p className="w-fit max-w-[92%] whitespace-pre-line rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-800">{turn.note}</p>}
          {turn.result && <ZefiroResult result={turn.result} text={turn.readAs ?? turn.text} onGo={onGo} onChange={(next) => onChange(turn.id, next)} onCancel={() => onDrop(turn.id)} onAskHow={onAskHow} />}
          {turn.summary && <Summary items={turn.summary} onGo={onGo} />}
        </div>
      ))}
      <ZefiroLesson />
      <div ref={end} />
    </div>
  );
}

function Summary({ items, onGo }: { items: SummaryItem[]; onGo: (href: string) => void }) {
  const t = useTexts(DESKTOP_TEXTS);
  if (!items.length) return <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">{t("todayNothing")}</p>;
  return (
    <ul className="space-y-1.5">
      {items.slice(0, SHOWN).map((item) => {
        const Icon = item.tone === "info" ? Info : AlertTriangle;
        return (
          <li key={item.id}>
            <button type="button" onClick={() => onGo(item.href)} className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:brightness-95 ${TONES[item.tone]}`}>
              <Icon size={15} className="mt-0.5 shrink-0" aria-hidden />
              <span className="text-slate-800">{item.text}</span>
            </button>
          </li>
        );
      })}
      {items.length > SHOWN && (
        <li>
          <button type="button" onClick={() => onGo("/dashboard")} className="px-3 text-xs font-medium text-gr-accent-strong hover:underline">{t("todayMore", { n: items.length - SHOWN })} →</button>
        </li>
      )}
    </ul>
  );
}

/** Dove si scrive a Zefiro, con la graffetta per dargli un file. */
export function Ask({ value, onValue, onAsk, onFile, inputRef }: { value: string; onValue: (value: string) => void; onAsk: () => void; onFile: () => void; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const t = useTexts(DESKTOP_TEXTS);
  const tz = useTexts(ZCMD_TEXTS);
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onAsk();
      }}
      className="flex items-center gap-1 rounded-xl border border-gr-line bg-white px-1.5 py-1.5 focus-within:border-gr-accent focus-within:ring-2 focus-within:ring-gr-accent/30"
    >
      <button type="button" onClick={onFile} aria-label={t("giveFile")} title={t("giveFile")} className="rounded-lg p-1.5 text-slate-500 hover:bg-gr-cream hover:text-gr-primary">
        <Paperclip size={16} aria-hidden />
      </button>
      <input
        ref={inputRef}
        value={value}
        onChange={(event) => onValue(event.target.value)}
        placeholder={tz("placeholder")}
        aria-label={tz("inputAria")}
        autoComplete="off"
        spellCheck={false}
        maxLength={200}
        className="min-w-0 flex-1 appearance-none border-0! bg-transparent p-0 py-1 text-sm text-slate-900 shadow-none! outline-none! placeholder:text-slate-400"
      />
      <button type="submit" aria-label={tz("go")} disabled={!value.trim()} className="rounded-lg bg-gr-primary p-1.5 text-white hover:bg-gr-primary-dark disabled:opacity-40">
        <CornerDownLeft size={14} aria-hidden />
      </button>
    </form>
  );
}

const JOB_LABEL = { clients: "fileClients", trips: "fileTrips", document: "fileDocument" } as const;

export function FileCard({ names, jobs, problem, onJob, onCancel }: { names: string[]; jobs: FileJob[]; problem: boolean; onJob: (job: FileJob) => void; onCancel: () => void }) {
  const t = useTexts(DESKTOP_TEXTS);
  return (
    <div role="group" aria-label={t("giveFile")} className="mb-3 rounded-xl border border-gr-accent/40 bg-gr-cream/60 p-3">
      <p className="break-words text-sm font-semibold text-gr-primary">{names.length === 1 ? t("fileWhat", { name: names[0] }) : t("filesWhat", { n: names.length })}</p>
      {jobs.length > 0 ? <p className="mt-0.5 text-xs text-slate-600">{t(jobs.length === 1 && jobs[0] === "document" ? "fileNextDocument" : "fileNext")}</p> : <p className="mt-0.5 text-sm text-slate-700">{t("fileNo")}</p>}
      {problem && <p role="alert" className="mt-1.5 text-sm text-red-700">{t("fileError")}</p>}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {jobs.map((job) => (
          <button key={job} type="button" onClick={() => onJob(job)} className="rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-gr-primary-dark">
            {t(JOB_LABEL[job])}
          </button>
        ))}
        <button type="button" onClick={onCancel} className="rounded-lg border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-gr-cream">{t("cancel")}</button>
      </div>
    </div>
  );
}

const useWhen = () => {
  const { locale } = useI18n();
  return (at: number) => new Date(at).toLocaleString(locale, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};

/** Quelli arrivati all'ora giusta: restano in vista finché non si dice «Fatto». */
export function DueReminders({ list, onDone, onLater }: { list: Reminder[]; onDone: (id: string) => void; onLater: (id: string) => void }) {
  const t = useTexts(DESKTOP_TEXTS);
  return list.map((r) => (
    <div key={r.id} role="group" aria-label={`${t("reminders")}: ${r.text}`} className="mb-2 rounded-xl border border-gr-accent/40 bg-gr-cream/60 p-3">
      <p className="flex items-start gap-2 break-words text-sm font-semibold text-gr-primary"><AlarmClock size={16} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden /> {r.text}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => onDone(r.id)} className="inline-flex items-center gap-1 rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-semibold text-white"><Check size={13} aria-hidden /> {t("done")}</button>
        <button type="button" onClick={() => onLater(r.id)} className="rounded-lg border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-slate-600">{t("later")}</button>
      </div>
    </div>
  ));
}

export function Reminders({ list, onRemove }: { list: Reminder[]; onRemove: (id: string) => void }) {
  const t = useTexts(DESKTOP_TEXTS);
  const when = useWhen();
  return (
    <>
      <h2 className="px-1 text-xs font-medium text-slate-500">{t("reminders")}</h2>
      {list.length === 0 && <p className="px-1 pt-1 text-xs leading-snug text-slate-500">{t("remindersHow")}</p>}
      <ul className="mt-1">
        {list.map((r) => (
          <li key={r.id} className="flex items-start gap-1 rounded-lg px-2 py-1.5 text-sm text-slate-800">
            <span className="min-w-0 flex-1 break-words">{r.text}<span className="block text-[11px] text-slate-500">{when(r.at)}</span></span>
            <button type="button" onClick={() => onRemove(r.id)} aria-label={t("removeReminder", { text: r.text })} className="rounded p-1 text-slate-400 hover:text-slate-700"><X size={14} aria-hidden /></button>
          </li>
        ))}
      </ul>
    </>
  );
}
