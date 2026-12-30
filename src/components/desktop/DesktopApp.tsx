"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, ExternalLink, Maximize2, MessageCircleQuestion, Minimize2, MoreHorizontal, Plane, SquarePen, Sun, X, type LucideIcon } from "lucide-react";
import Zefiro from "@/components/Zefiro";
import { HabitChips, ZefiroLesson } from "@/components/ZefiroLesson";
import { readLearned, tellOutcome } from "@/components/zefiroLearning";
import HelpAsk from "@/components/help/HelpAsk";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { runZefiroCommand, type CommandResult } from "@/app/dashboard/zefiroCommandActions";
import { parseCommand } from "@/lib/zefiroCommand";
import { ALERT_HREF, isSummaryAsk, newAlerts, type DesktopAlert } from "@/lib/zefiroDesktop";
import { FILE_ACCEPT, FILE_HREF, jobsFor, leaveFiles, type FileJob } from "@/lib/zefiroFile";
import { dueReminders, isReminder, parseReminder, type Reminder } from "@/lib/zefiroReminder";
import type { DesktopBridge } from "./bridge";
import { Ask, DueReminders, FileCard, Reminders, Talk, type SummaryItem, type Turn } from "./DesktopTalk";
import { useStored } from "./stored";
import { DESKTOP_TEXTS } from "./desktop.texts";

// Le stesse misure sono in desktop/main.cjs: la finestra chiusa è un quadrato di BOX, l'avatar sta al centro.
const BOX = 128;
const AVATAR = 104;
const DRAG_THRESHOLD = 5;
const EVERY = 5 * 60_000;
const TICK = 20_000;
const HOME = "/zefiro-desktop";
const KEEP_QUESTIONS = 30;
const HOURS = ["08:00", "08:30", "09:00", "09:30", "10:00"];

type KeptReminder = Reminder & { rung?: boolean };
type Morning = { hour: string; last: string };
const NO_REMINDERS: KeptReminder[] = [];
const NO_QUESTIONS: string[] = [];
const NO_MORNING: Morning = { hour: "", last: "" };

const pad = (n: number) => String(n).padStart(2, "0");
const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hourOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export type DesktopProps = {
  state: "on" | "off" | "other";
  isTitolare: boolean;
  userId: string;
  version: string;
  initialAlerts: DesktopAlert[];
};

export default function DesktopApp({ bridge, state, isTitolare, userId, version, initialAlerts }: DesktopProps & { bridge: DesktopBridge }) {
  const t = useTexts(DESKTOP_TEXTS);
  const { lang, locale } = useI18n();
  const [alerts, setAlerts] = useState(initialAlerts);
  const [open, setOpen] = useState(false);
  const [large, setLarge] = useState(false);
  const [side, setSide] = useState({ above: true, left: true });
  const [mood, setMood] = useState<"idle" | "happy">("idle");
  const [asking, setAsking] = useState(false);
  const [text, setText] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileProblem, setFileProblem] = useState(false);
  const [over, setOver] = useState(false);
  const [questions, setQuestions] = useStored("domande", userId, NO_QUESTIONS);
  const [reminders, setReminders] = useStored<KeptReminder[]>("promemoria", userId, NO_REMINDERS);
  const [morning, setMorning] = useStored("mattina", userId, NO_MORNING);
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const openRef = useRef(false);
  const nextId = useRef(1);

  const celebrate = useCallback(() => {
    setMood("happy");
    setTimeout(() => setMood("idle"), 1600);
  }, []);

  // Prima si dispone la pagina, poi cresce la finestra: così l'avatar non si sposta dal suo posto
  const toggle = useCallback(
    async (next: boolean, wide = false) => {
      if (openRef.current === next) return;
      openRef.current = next;
      if (next) {
        setSide(await bridge.place());
        await bridge.setOpen(true, wide);
        setLarge(wide);
        setOpen(true);
        setTimeout(() => input.current?.focus(), 60);
      } else {
        setOpen(false);
        setLarge(false);
        setAsking(false);
        await bridge.setOpen(false);
      }
    },
    [bridge],
  );
  const resize = async (wide: boolean) => {
    await bridge.setOpen(true, wide);
    setLarge(wide);
    input.current?.focus();
  };

  useEffect(() => bridge.setLanguage(lang), [bridge, lang]);
  useEffect(() => bridge.onOpen((next) => void toggle(next)), [bridge, toggle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && void toggle(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggle]);

  // Avvisi: ogni 5 minuti. Quelli nuovi diventano una notifica del computer.
  useEffect(() => {
    if (state !== "on") return;
    const key = `zefiro:desktop:avvisi:${userId}`;
    const remember = (now: DesktopAlert[]) => {
      let before: DesktopAlert[] | null = null;
      try {
        before = JSON.parse(window.localStorage.getItem(key) ?? "null");
        window.localStorage.setItem(key, JSON.stringify(now));
      } catch {}
      const fresh = newAlerts(before, now);
      for (const a of fresh) bridge.notify({ title: t("notifyTitle"), body: t(`notify_${a.id}`), path: ALERT_HREF[a.id] });
      if (fresh.length) celebrate();
    };
    remember(initialAlerts);
    const check = async () => {
      let answer: Response;
      try {
        answer = await fetch("/zefiro-desktop/avvisi", { cache: "no-store" });
      } catch {
        return; // senza connessione si riprova al giro dopo
      }
      // sessione finita: ricaricando, il programma se ne accorge e chiede di entrare
      if (answer.redirected || answer.status === 401) return window.location.reload();
      if (!answer.ok) return;
      const data = (await answer.json()) as { alerts: DesktopAlert[]; version: string };
      setAlerts(data.alerts);
      remember(data.alerts);
      // è uscita una versione nuova del sito: si ricarica, ma non mentre qualcuno sta scrivendo
      if (data.version !== version && !openRef.current) window.location.reload();
    };
    const timer = setInterval(() => void check(), EVERY);
    return () => clearInterval(timer);
  }, [bridge, state, userId, version, initialAlerts, t, celebrate]);

  // ---------- conversazione ----------
  const addTurn = useCallback((turn: Omit<Turn, "id">) => {
    const id = nextId.current++;
    setTurns((now) => [...now.slice(-40), { ...turn, id }]);
    return id;
  }, []);
  const setTurn = useCallback((id: number, change: Partial<Turn>) => setTurns((now) => now.map((x) => (x.id === id ? { ...x, waiting: false, ...change } : x))), []);

  const summary = useCallback(async (): Promise<SummaryItem[] | null> => {
    try {
      const answer = await fetch("/zefiro-desktop/riepilogo", { cache: "no-store" });
      return answer.ok && !answer.redirected ? ((await answer.json()) as { items: SummaryItem[] }).items : null;
    } catch {
      return null;
    }
  }, []);
  const tellSummary = async (asked = t("today")) => {
    const id = addTurn({ text: asked, waiting: true });
    const items = await summary();
    setTurn(id, items ? { summary: items } : { note: t("todayError") });
  };

  const go = (path: string) => {
    bridge.openPage(path);
    if (!large) void toggle(false);
  };

  const ask = async (value: string) => {
    const asked = value.trim();
    if (!asked) return;
    setText("");
    if (isReminder(asked)) {
      const found = parseReminder(asked, new Date());
      if (!found.ok) return void addTurn({ text: asked, note: t(found.missing === "when" ? "remindWhen" : found.missing === "what" ? "remindWhat" : "remindPast") });
      setReminders((now) => [...now, { id: crypto.randomUUID(), at: found.at.getTime(), text: found.text }].sort((a, b) => a.at - b.at));
      const when = found.at.toLocaleString(locale, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
      return void addTurn({ text: asked, note: `${t("remindOk", { when, text: found.text })}\n${t("remindOn")}` });
    }
    setQuestions((now) => [asked, ...now.filter((q) => q.toLowerCase() !== asked.toLowerCase())].slice(0, KEEP_QUESTIONS));
    if (isSummaryAsk(asked)) return tellSummary(asked);
    // una frase imparata: da qui in poi vale quella che Zefiro capisce
    const readAs = readLearned(asked) ?? undefined;
    const read = readAs ?? asked;
    const intent = parseCommand(read);
    if (intent.kind === "empty") return void addTurn({ text: asked, result: { kind: "none", reason: "noMatch" } });
    // le pagine si aprono subito, senza interrogare il server
    if (intent.kind === "page") {
      tellOutcome(read, null);
      addTurn({ text: asked, readAs, note: t("openedInBrowser") });
      return go(intent.href);
    }
    const ai = intent.kind === "ai" || intent.kind === "web" || intent.kind === "help" || (intent.kind === "search" && read.split(/\s+/).length >= 4);
    const id = addTurn({ text: asked, readAs, waiting: true, ai });
    let result: CommandResult;
    try {
      result = await runZefiroCommand(read, null);
    } catch {
      result = { kind: "none", reason: "error" };
    }
    tellOutcome(read, result);
    if (result.kind === "go") {
      setTurn(id, { note: `${result.label}\n${t("openedInBrowser")}` });
      go(result.href);
    } else {
      setTurn(id, { result });
      if (result.kind === "file") go(result.href);
    }
  };

  // ---------- promemoria e riepilogo del mattino ----------
  const tick = useRef(() => {});
  useEffect(() => {
    tick.current = () => {
      const now = new Date();
      const due = dueReminders(reminders, now.getTime()).filter((r) => !(r as KeptReminder).rung);
      if (due.length) {
        for (const r of due) bridge.notify({ title: t("reminders"), body: r.text, path: HOME });
        setReminders((list) => list.map((r) => (due.some((d) => d.id === r.id) ? { ...r, rung: true } : r)));
        celebrate();
      }
      if (state === "on" && morning.hour && morning.last !== dayOf(now) && hourOf(now) >= morning.hour) {
        setMorning((m) => ({ ...m, last: dayOf(now) }));
        void summary().then((items) => {
          // senza rete si riprova al giro dopo
          if (!items) return setMorning((m) => ({ ...m, last: "" }));
          bridge.notify({ title: t("notifyTitle"), body: items.length ? t("morningNotify", { n: items.length }) : t("todayNothing"), path: HOME });
          addTurn({ text: t("today"), summary: items });
        });
      }
    };
  });
  useEffect(() => {
    const timer = setInterval(() => tick.current(), TICK);
    tick.current();
    return () => clearInterval(timer);
  }, []);
  const setHour = (hour: string) => {
    const now = new Date();
    // scelta un'ora già passata, si comincia domani
    setMorning(() => ({ hour, last: hour && hourOf(now) >= hour ? dayOf(now) : "" }));
  };

  // ---------- file ----------
  const receive = (list: FileList | null) => {
    const given = [...(list ?? [])];
    if (picker.current) picker.current.value = "";
    if (!given.length || state !== "on") return;
    setFiles(given);
    setFileProblem(false);
    setAsking(false);
    void toggle(true);
  };
  const work = async (job: FileJob) => {
    try {
      await leaveFiles(files);
    } catch {
      return setFileProblem(true);
    }
    bridge.openWork(FILE_HREF[job]);
    setFiles([]);
    void toggle(false);
  };
  const names = files.map((f) => f.name);

  const rung = reminders.filter((r) => r.rung);
  const coming = reminders.filter((r) => !r.rung);
  const total = alerts.reduce((sum, a) => sum + a.n, 0) + rung.length;
  const talking = turns.length > 0;

  return (
    <main
      className="fixed inset-0 select-none"
      onDragOver={(event) => {
        event.preventDefault();
        if (state === "on" && event.dataTransfer.types.includes("Files")) setOver(true);
      }}
      onDragLeave={(event) => event.relatedTarget === null && setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        receive(event.dataTransfer.files);
      }}
    >
      <input ref={picker} type="file" multiple accept={FILE_ACCEPT} aria-label={t("giveFile")} onChange={(event) => receive(event.target.files)} className="hidden" />
      {open && (
        <section
          aria-label="Zefiro"
          className="absolute inset-x-2 flex flex-col overflow-hidden rounded-2xl border border-gr-line bg-white shadow-lg"
          style={side.above ? { top: 8, bottom: BOX } : { top: BOX, bottom: 8 }}
        >
          <header className="flex items-center gap-1 border-b border-gr-sand bg-gr-cream px-3 py-2">
            {asking ? (
              <button type="button" onClick={() => setAsking(false)} className="mr-auto inline-flex items-center gap-1 text-sm font-medium text-gr-primary">
                <ArrowLeft size={15} aria-hidden /> {t("back")}
              </button>
            ) : (
              <h1 className="mr-auto text-base font-medium text-gr-primary">{t("hello")}</h1>
            )}
            {talking && !asking && <Tool icon={SquarePen} label={t("newTalk")} onClick={() => { setTurns([]); input.current?.focus(); }} />}
            {state === "on" && <Tool icon={large ? Minimize2 : Maximize2} label={t(large ? "smaller" : "larger")} onClick={() => void resize(!large)} />}
            <Tool icon={MoreHorizontal} label={t("menu")} onClick={() => bridge.showMenu()} />
            <Tool icon={X} label={t("close")} onClick={() => void toggle(false)} />
          </header>

          <div className="flex min-h-0 flex-1">
            {large && state === "on" && (
              <aside className="flex w-60 shrink-0 select-text flex-col gap-4 overflow-y-auto border-r border-gr-sand bg-gr-paper p-3">
                <div>
                  <div className="flex items-center px-1">
                    <h2 className="mr-auto text-xs font-medium text-slate-500">{t("before")}</h2>
                    {questions.length > 0 && <button type="button" onClick={() => setQuestions(() => [])} className="text-[11px] text-slate-500 underline-offset-2 hover:underline">{t("forget")}</button>}
                  </div>
                  {questions.length === 0 && <p className="px-1 pt-1 text-xs leading-snug text-slate-500">{t("beforeNone")}</p>}
                  <ul className="mt-1">
                    {questions.map((q) => (
                      <li key={q}>
                        <button type="button" onClick={() => { setAsking(false); void ask(q); }} title={q} className="w-full truncate rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-gr-cream">{q}</button>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <Reminders list={coming} onRemove={(id) => setReminders((now) => now.filter((r) => r.id !== id))} />
                </div>
                <p className="mt-auto px-1 text-[11px] leading-snug text-slate-500">{t("onlyHere")}</p>
              </aside>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 select-text overflow-y-auto overscroll-contain p-3">
                {state === "other" && (
                  <>
                    <p className="text-sm font-semibold text-gr-primary">{t("otherTitle")}</p>
                    <p className="mt-1 text-sm text-slate-600">{t("otherBody")}</p>
                  </>
                )}
                {state === "off" && (
                  <>
                    <p className="text-sm font-semibold text-gr-primary">{t("offTitle")}</p>
                    <p className="mt-1 text-sm text-slate-600">{isTitolare ? t("offOwner") : t("offMember")}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {isTitolare && (
                        <button type="button" onClick={() => bridge.openPage("/dashboard/settings#zefiro-desktop")} className="rounded-lg bg-gr-primary px-3 py-2 text-sm font-semibold text-white">
                          {t("openSettings")}
                        </button>
                      )}
                      <button type="button" onClick={() => window.location.reload()} className="rounded-lg border border-gr-line px-3 py-2 text-sm font-medium text-gr-primary">
                        {t("tryAgain")}
                      </button>
                    </div>
                  </>
                )}
                {state === "on" && asking && <HelpAsk mode="question" collapsed={false} autoFocus context="zefiro: desktop" />}
                {state === "on" && !asking && (
                  <>
                    {files.length > 0 && <FileCard names={names} jobs={jobsFor(names)} problem={fileProblem} onJob={(job) => void work(job)} onCancel={() => setFiles([])} />}
                    <DueReminders
                      list={rung}
                      onDone={(id) => setReminders((now) => now.filter((r) => r.id !== id))}
                      onLater={(id) => setReminders((now) => now.map((r) => (r.id === id ? { ...r, at: Date.now() + 10 * 60_000, rung: false } : r)).sort((a, b) => a.at - b.at))}
                    />
                    {talking ? (
                      <Talk turns={turns} onGo={go} onChange={(id, result) => setTurn(id, { result })} onDrop={(id) => setTurns((now) => now.filter((x) => x.id !== id))} onAskHow={() => setAsking(true)} />
                    ) : (
                      <>
                        <h2 className="px-1 text-xs font-medium text-slate-500">{t("toSee")}</h2>
                        {alerts.length === 0 && <p className="px-1 pt-1 text-sm text-slate-600">{t("nothingNew")}</p>}
                        <ul className="mt-1">
                          {alerts.map((a) => (
                            <li key={a.id}>
                              <button type="button" onClick={() => go(ALERT_HREF[a.id])} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm text-slate-800 hover:bg-gr-cream">
                                <span className="min-w-6 rounded-full bg-[#c0392b] px-1.5 text-center text-xs font-semibold leading-5 text-white">{a.n}</span>
                                <span className="flex-1">{t(`alert_${a.id}`)}</span>
                                <ChevronRight size={15} className="text-slate-400" aria-hidden />
                              </button>
                            </li>
                          ))}
                        </ul>
                        <div className="my-2 border-t border-gr-sand" />
                        <Item icon={Sun} label={t("today")} onClick={() => void tellSummary()} />
                        <label className="flex items-center gap-1.5 pb-1 pl-[34px] pr-2 text-xs text-slate-500">
                          {t("morning")}
                          <select value={morning.hour} onChange={(event) => setHour(event.target.value)} className="rounded-md border border-gr-line bg-white py-0.5 pl-1.5 pr-6 text-xs text-slate-700">
                            <option value="">{t("morningOff")}</option>
                            {HOURS.map((h) => <option key={h}>{h}</option>)}
                          </select>
                        </label>
                        <Item icon={Plane} label={t("newTrip")} onClick={() => go("/dashboard/trips/new")} />
                        <Item icon={MessageCircleQuestion} label={t("howWorks")} onClick={() => setAsking(true)} />
                        <Item icon={ExternalLink} label={t("openSite")} onClick={() => go("/dashboard")} />
                        {!large && (
                          <div className="mt-2 border-t border-gr-sand pt-2">
                            <Reminders list={coming} onRemove={(id) => setReminders((now) => now.filter((r) => r.id !== id))} />
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
              {state === "on" && !asking && (
                <div className="border-t border-gr-sand bg-white p-2.5">
                  {/* nella finestra grande ci sono già le domande di prima */}
                  {!talking && <ZefiroLesson />}
                  {!talking && !large && <HabitChips onAsk={(say) => void ask(say)} />}
                  <Ask value={text} onValue={setText} onAsk={() => void ask(text)} onFile={() => picker.current?.click()} inputRef={input} />
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <div
        role="button"
        tabIndex={0}
        aria-label={t("aria")}
        aria-expanded={open}
        onPointerDown={(event) => {
          if (event.button > 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          press.current = { x: event.screenX, y: event.screenY, moved: false };
        }}
        onPointerMove={(event) => {
          const p = press.current;
          if (!p || p.moved || Math.hypot(event.screenX - p.x, event.screenY - p.y) <= DRAG_THRESHOLD) return;
          p.moved = true;
          // da qui in poi è il programma a seguire il mouse, anche se esce dalla finestra
          void toggle(false).then(() => press.current && bridge.dragStart());
        }}
        onPointerUp={() => {
          const p = press.current;
          press.current = null;
          if (!p) return;
          if (p.moved) bridge.dragEnd();
          else void toggle(!openRef.current);
          celebrate();
        }}
        onPointerCancel={() => {
          if (press.current?.moved) bridge.dragEnd();
          press.current = null;
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          bridge.showMenu();
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          void toggle(!openRef.current);
        }}
        className="absolute grid cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-gr-accent"
        style={{ width: BOX, height: BOX, ...(side.above ? { bottom: 0 } : { top: 0 }), ...(side.left ? { right: 0 } : { left: 0 }), filter: "drop-shadow(0 4px 6px rgba(35, 60, 94, 0.28))" }}
      >
        <div className="pointer-events-none">
          <Zefiro size={AVATAR} state={mood} fps={30} />
        </div>
        {over && <span className="pointer-events-none absolute inset-x-1 bottom-1 rounded-full bg-gr-primary px-2 py-0.5 text-center text-[11px] font-semibold text-white">{t("drop")}</span>}
        {total > 0 && !open && (
          <span className="pointer-events-none absolute right-3 top-3 min-w-6 rounded-full bg-[#c0392b] px-1.5 text-center text-xs font-semibold leading-6 text-white">{total > 99 ? "99+" : total}</span>
        )}
      </div>
    </main>
  );
}

function Tool({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="rounded-lg p-1.5 text-slate-500 hover:bg-white">
      <Icon size={16} aria-hidden />
    </button>
  );
}

function Item({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-gr-cream">
      <Icon size={16} className="shrink-0 text-gr-accent-strong" aria-hidden /> {label}
    </button>
  );
}
