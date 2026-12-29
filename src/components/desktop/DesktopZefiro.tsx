"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronRight, ExternalLink, MessageCircleQuestion, MoreHorizontal, Plane, X, type LucideIcon } from "lucide-react";
import Zefiro from "@/components/Zefiro";
import ZefiroCommandBar from "@/components/ZefiroCommandBar";
import HelpAsk from "@/components/help/HelpAsk";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { ALERT_HREF, newAlerts, type DesktopAlert } from "@/lib/zefiroDesktop";
import { desktopBridge, type DesktopBridge } from "./bridge";
import { DESKTOP_TEXTS } from "./desktop.texts";

// Le stesse misure sono in desktop/main.cjs: la finestra chiusa è un quadrato di BOX, l'avatar sta al centro.
const BOX = 128;
const AVATAR = 104;
const DRAG_THRESHOLD = 5;
const EVERY = 5 * 60_000;
const SEEN_KEY = "zefiro:desktop:avvisi";

const noStore = () => () => {};

export default function DesktopZefiro({
  state,
  isTitolare,
  userId,
  version,
  initialAlerts,
}: {
  state: "on" | "off" | "other";
  isTitolare: boolean;
  userId: string;
  version: string;
  initialAlerts: DesktopAlert[];
}) {
  const t = useTexts(DESKTOP_TEXTS);
  const { lang } = useI18n();
  // undefined finché la pagina si sta caricando: sul server non si sa se siamo dentro al programma
  const bridge = useSyncExternalStore<DesktopBridge | null | undefined>(noStore, desktopBridge, () => undefined);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState({ above: true, left: true });
  const [mood, setMood] = useState<"idle" | "happy">("idle");
  const [asking, setAsking] = useState(false);
  const [commandActive, setCommandActive] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const openRef = useRef(false);

  const celebrate = useCallback(() => {
    setMood("happy");
    setTimeout(() => setMood("idle"), 1600);
  }, []);

  // Prima si dispone la pagina, poi cresce la finestra: così l'avatar non si sposta dal suo posto
  const toggle = useCallback(
    async (next: boolean) => {
      if (!bridge || openRef.current === next) return;
      openRef.current = next;
      if (next) {
        setSide(await bridge.place());
        await bridge.setOpen(true);
        setOpen(true);
        setTimeout(() => input.current?.focus(), 60);
      } else {
        setOpen(false);
        setAsking(false);
        await bridge.setOpen(false);
      }
    },
    [bridge],
  );

  useEffect(() => bridge?.setLanguage(lang), [bridge, lang]);
  useEffect(() => bridge?.onOpen((next) => void toggle(next)), [bridge, toggle]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && void toggle(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggle]);

  // Avvisi: ogni 5 minuti. Quelli nuovi diventano una notifica del computer.
  useEffect(() => {
    if (!bridge || state !== "on") return;
    const key = `${SEEN_KEY}:${userId}`;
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

  const go = (path: string) => {
    bridge?.openPage(path);
    void toggle(false);
  };

  if (bridge === undefined) return null;
  if (bridge === null)
    return (
      <main className="grid min-h-screen place-items-center bg-gr-cream p-6 text-center">
        <div className="max-w-sm">
          <Zefiro size={140} className="mx-auto" />
          <h1 className="mt-4 text-2xl text-gr-primary">{t("browserTitle")}</h1>
          <p className="mt-2 text-sm text-slate-600">{t("browserBody")}</p>
          <a href="/dashboard" className="mt-4 inline-flex rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white">{t("openSite")}</a>
        </div>
      </main>
    );

  const total = alerts.reduce((sum, a) => sum + a.n, 0);

  return (
    <main className="fixed inset-0 select-none">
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
            <button type="button" onClick={() => bridge.showMenu()} aria-label={t("menu")} className="rounded-lg p-1.5 text-slate-500 hover:bg-white">
              <MoreHorizontal size={17} aria-hidden />
            </button>
            <button type="button" onClick={() => void toggle(false)} aria-label={t("close")} className="rounded-lg p-1.5 text-slate-500 hover:bg-white">
              <X size={17} aria-hidden />
            </button>
          </header>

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
                <ZefiroCommandBar pathname="/zefiro-desktop" inputRef={input} onActiveChange={setCommandActive} onAskHow={() => setAsking(true)} onGo={go} />
                {!commandActive && (
                  <>
                    <h2 className="mt-4 px-1 text-xs font-medium text-slate-500">{t("toSee")}</h2>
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
                    <Item icon={Plane} label={t("newTrip")} onClick={() => go("/dashboard/trips/new")} />
                    <Item icon={MessageCircleQuestion} label={t("howWorks")} onClick={() => setAsking(true)} />
                    <Item icon={ExternalLink} label={t("openSite")} onClick={() => go("/dashboard")} />
                    <p className="px-2 pt-2 text-[11px] text-slate-500">{t("inBrowser")}</p>
                  </>
                )}
              </>
            )}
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
        {total > 0 && !open && (
          <span className="pointer-events-none absolute right-3 top-3 min-w-6 rounded-full bg-[#c0392b] px-1.5 text-center text-xs font-semibold leading-6 text-white">{total > 99 ? "99+" : total}</span>
        )}
      </div>
    </main>
  );
}

function Item({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-gr-cream">
      <Icon size={16} className="shrink-0 text-gr-accent-strong" aria-hidden /> {label}
    </button>
  );
}
