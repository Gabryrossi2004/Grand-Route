"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { CornerDownLeft, Search, Sparkles, X } from "lucide-react";
import { isDownload } from "@/lib/office/links";
import { useTexts } from "@/components/I18nProvider";
import { runZefiroCommand, type CommandResult } from "@/app/dashboard/zefiroCommandActions";
import { parseCommand } from "@/lib/zefiroCommand";
import { fill } from "@/lib/i18n/texts";
import { HabitChips, ZefiroLesson } from "./ZefiroLesson";
import ZefiroResult from "./ZefiroResult";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";
import RecentSearches from "./RecentSearches";
import { readLearned, refreshLearning, tellOutcome } from "./zefiroLearning";

const TRIP_ID = /\/dashboard\/trips\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

// La barra di Zefiro: si scrive cosa si vuole fare e ci porta lì o risponde. Nessuna AI: costo zero.
export default function ZefiroCommandBar({
  pathname,
  visible,
  onGo,
  onActiveChange,
  inputRef,
  onAskHow,
}: {
  pathname: string;
  /** la finestra si nasconde senza chiudersi, così la risposta resta: a ogni riapertura si rilegge ciò che Zefiro ha imparato */
  visible: boolean;
  onGo: (href: string) => void;
  onActiveChange: (active: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAskHow: () => void;
}) {
  const t = useTexts(ZCMD_TEXTS);
  const [text, setText] = useState("");
  const [result, setResult] = useState<CommandResult | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [openingAi, setOpeningAi] = useState(false);
  const [pending, startTransition] = useTransition();
  const [aiPending, setAiPending] = useState(false);
  const [readAs, setReadAs] = useState<string | null>(null);
  const alive = useRef(true);
  // vale solo l'ultima domanda: una risposta arrivata tardi non finisce sotto una frase già cambiata
  const asked = useRef({ n: 0, text: "" });
  const onActiveChangeRef = useRef(onActiveChange);
  useEffect(
    () => () => {
      alive.current = false;
      onActiveChangeRef.current(false); // la barra si chiude: il menu torna a mostrare le sue voci
    },
    [],
  );

  useEffect(() => {
    if (visible) refreshLearning();
  }, [visible]);

  const active = text.trim().length > 0 || result !== null || pending || opening !== null;
  useEffect(() => {
    onActiveChange(active);
  }, [active, onActiveChange]);

  function reset() {
    asked.current = { n: asked.current.n + 1, text: "" };
    setText("");
    setResult(null);
    setOpening(null);
    setOpeningAi(false);
    setReadAs(null);
  }

  function submit(typed: string) {
    if (!typed.trim() || (pending && asked.current.text === typed)) return;
    asked.current = { n: asked.current.n + 1, text: typed };
    const mine = asked.current.n;
    setOpening(null);
    setResult(null);
    // una frase imparata: da qui in poi vale quella che Zefiro capisce
    const learned = readLearned(typed);
    setReadAs(learned);
    const value = learned ?? typed.trim();
    const intent = parseCommand(value);
    if (intent.kind === "empty") {
      setResult({ kind: "none", reason: "noMatch" });
      return;
    }
    // le pagine si aprono subito, senza interrogare il server
    if (intent.kind === "page") {
      tellOutcome(value, null);
      setOpening("");
      onGo(intent.href);
      return;
    }
    // una frase libera potrebbe finire all'AI: si avvisa subito con la stellina (la ricerca normale parte comunque per prima)
    setAiPending(intent.kind === "ai" || intent.kind === "web" || intent.kind === "help" || (intent.kind === "search" && value.split(/\s+/).length >= 4));
    startTransition(async () => {
      const found = await runZefiroCommand(value, TRIP_ID.exec(pathname)?.[1] ?? null);
      if (!alive.current || mine !== asked.current.n) return;
      setAiPending(false);
      tellOutcome(value, found);
      if (found.kind === "go") {
        setOpening(found.label);
        setOpeningAi(!!found.ai);
        onGo(found.href);
      } else {
        setResult(found);
        if (found.kind === "file") onGo(found.href);
      }
    });
  }

  const go = (href: string) => {
    if (!isDownload(href)) setOpening(""); // un file si scarica e la risposta resta qui
    onGo(href);
  };

  return (
    <div>
      <form onSubmit={(event) => { event.preventDefault(); submit(text); }} role="search" className="flex items-center gap-1.5 rounded-xl border border-gr-line bg-white px-2.5 py-1.5 focus-within:border-gr-accent focus-within:ring-2 focus-within:ring-gr-accent/30">
        <Search size={15} className="shrink-0 text-slate-400" aria-hidden />
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            asked.current = { n: asked.current.n + 1, text: "" };
            if (result) setResult(null);
            setReadAs(null);
          }}
          placeholder={t("placeholder")}
          aria-label={t("inputAria")}
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          className="min-w-0 flex-1 appearance-none border-0! bg-transparent p-0 py-1 text-base text-slate-900 shadow-none! outline-none! placeholder:text-slate-400 sm:text-sm"
        />
        {text && (
          <button type="button" onClick={() => { reset(); inputRef.current?.focus(); }} aria-label={t("clear")} className="rounded p-1 text-slate-400 hover:text-slate-700">
            <X size={14} aria-hidden />
          </button>
        )}
        <button type="submit" aria-label={t("go")} disabled={!text.trim()} className="rounded-lg bg-gr-primary p-1.5 text-white hover:bg-gr-primary-dark disabled:opacity-40">
          <CornerDownLeft size={14} aria-hidden />
        </button>
      </form>

      {!active && <p className="mt-1.5 px-1 text-[11px] leading-snug text-slate-500">{t("examples")}</p>}
      {!active && <HabitChips onAsk={(say) => { setText(say); submit(say); }} />}
      {!active && visible && <RecentSearches onPick={(q) => { setText(q); setResult({ kind: "web", q }); }} />}

      <div aria-live="polite" className="mt-2 space-y-2 empty:hidden">
        {pending && (
          <p className="flex items-center gap-1.5 px-1 text-sm text-slate-500">
            {aiPending && <Sparkles size={14} className="animate-pulse text-gr-accent-strong" aria-hidden />}
            {aiPending ? t("aiThinking") : t("looking")}
          </p>
        )}
        {opening !== null && !pending && (
          <p className="flex items-center gap-1.5 px-1 text-sm text-slate-500">
            {openingAi && <Sparkles size={14} className="text-gr-accent-strong" aria-hidden />}
            {opening ? (openingAi ? opening : fill(t("openingNamed"), { label: opening })) : t("opening")}
          </p>
        )}

        {readAs && <p className="px-1 text-xs text-slate-500">{t("learnRead", { text: readAs })}</p>}
        {result && <ZefiroResult result={result} text={readAs ?? text} onGo={go} onChange={setResult} onCancel={reset} onAskHow={onAskHow} />}
        <ZefiroLesson />
      </div>
    </div>
  );
}
