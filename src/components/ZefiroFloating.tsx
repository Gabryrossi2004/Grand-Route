"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ClipboardCheck, EyeOff, Hotel, Images, Languages, Lightbulb, ListPlus, ListTodo, MessageCircleQuestion, PencilLine, Route, Settings, TextCursorInput, Wand2 } from "lucide-react";
import HelpAsk from "@/components/help/HelpAsk";
import Zefiro from "@/components/Zefiro";
import ZefiroCommandBar from "@/components/ZefiroCommandBar";
import { setAvatarVisible } from "@/app/dashboard/settings/actions";
import { isDownload } from "@/lib/office/links";
import { useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { ZFLOAT_TEXTS } from "./zefiroFloating.texts";

const POSITION_KEY = "zefiro:pos";
const SEEN_KEY = "zefiro:seen";
const MARGIN = 8;
const DRAG_THRESHOLD = 6;

// Eventi con cui il personaggio chiede alle pagine di aprire le loro finestre.
export const ZEFIRO_ACTION_EVENT = "zefiro:action";
export const ZEFIRO_RESET_EVENT = "zefiro:reset-position";
export type ZefiroAction =
  | "new-trip"
  | "new-trip-proposals"
  | "trip-generate"
  | "trip-proposals"
  | "trip-edit"
  | "trip-review"
  | "trip-translate"
  | "trip-describe"
  | "trip-checklist"
  | "trip-suggest"
  | "trip-photos"
  | "trip-hotels";

export function triggerZefiroAction(action: ZefiroAction) {
  window.dispatchEvent(new CustomEvent<ZefiroAction>(ZEFIRO_ACTION_EVENT, { detail: action }));
}

type Position = { x: number; y: number };

function readStored(): { fx: number; fy: number } | null {
  try {
    const raw = window.localStorage.getItem(POSITION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.fx === "number" && typeof parsed?.fy === "number" ? parsed : null;
  } catch {
    return null;
  }
}

// Zefiro che fluttua sullo schermo: piccolo e discreto, si trascina dove si
// vuole (la posizione viene ricordata su questo dispositivo) e, con un clic,
// apre le sue azioni. Si nasconde dalle Impostazioni (o dal suo menu).
export default function ZefiroFloating() {
  const t = useTexts(ZFLOAT_TEXTS);
  const pathname = usePathname();
  const router = useRouter();

  const [size, setSize] = useState(96);
  const [pos, setPos] = useState<Position | null>(null);
  const [dragging, setDragging] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // aperta una volta, la finestra si nasconde invece di sparire: una risposta non si perde spostando Zefiro o cliccando altrove.
  // Il numero cambia quando si va a una pagina da qui: la volta dopo si riparte da capo.
  const [round, setRound] = useState(0);
  const [everOpen, setEverOpen] = useState(false);
  if (menuOpen && !everOpen) setEverOpen(true);
  // dentro il menu: la domanda sul funzionamento o l'idea per il team
  const [helpMode, setHelpMode] = useState<"question" | "idea" | null>(null);
  const [mood, setMood] = useState<"idle" | "happy">("idle");
  const [hint, setHint] = useState(false);
  // Durante il giro guidato Zefiro grande prende il suo posto; a giro finito ricompare dove l'hai lasciato
  const [tourActive, setTourActive] = useState(false);
  const [landing, setLanding] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const commandInput = useRef<HTMLInputElement>(null);
  // la barra «Cosa vuoi fare?» ha testo o risultati: al posto delle voci del menu si vedono quelli
  const [commandActive, setCommandActive] = useState(false);
  const drag = useRef<{ startX: number; startY: number; originX: number; originY: number; moved: boolean; wasOpen: boolean } | null>(null);
  const fractions = useRef<{ fx: number; fy: number } | null>(null);

  const clamp = useCallback(
    (x: number, y: number, s: number): Position => ({
      x: Math.min(Math.max(x, MARGIN), Math.max(MARGIN, window.innerWidth - s - MARGIN)),
      y: Math.min(Math.max(y, MARGIN), Math.max(MARGIN, window.innerHeight - s - MARGIN)),
    }),
    [],
  );

  // Calcola la posizione in pixel dalla posizione salvata (in frazioni dello
  // schermo, così resta sensata se cambia la finestra) o dal basso a destra.
  const place = useCallback(
    (s: number) => {
      const stored = fractions.current;
      const spaceX = Math.max(window.innerWidth - s - MARGIN * 2, 0);
      const spaceY = Math.max(window.innerHeight - s - MARGIN * 2, 0);
      if (stored) setPos(clamp(MARGIN + stored.fx * spaceX, MARGIN + stored.fy * spaceY, s));
      else setPos(clamp(window.innerWidth - s - 20, window.innerHeight - s - 28, s));
    },
    [clamp],
  );

  useEffect(() => {
    fractions.current = readStored();
    const apply = () => {
      const s = window.innerWidth < 640 ? 76 : 96;
      setSize(s);
      place(s);
    };
    apply();
    window.addEventListener("resize", apply);

    const reset = () => {
      fractions.current = null;
      try {
        window.localStorage.removeItem(POSITION_KEY);
      } catch {}
      apply();
    };
    window.addEventListener(ZEFIRO_RESET_EVENT, reset);

    const onTour = (event: Event) => {
      const active = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
      setTourActive(active);
      if (!active) {
        fractions.current = readStored();
        apply();
        setLanding(true);
        setTimeout(() => setLanding(false), 900);
      }
    };
    window.addEventListener("zefiro:tour", onTour);

    // Primo saluto, una volta sola
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let showTimer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!window.localStorage.getItem(SEEN_KEY)) {
        // si segna subito come visto: cambiando pagina non deve ricomparire sopra i contenuti
        showTimer = setTimeout(() => {
          setHint(true);
          try {
            window.localStorage.setItem(SEEN_KEY, "1");
          } catch {}
        }, 1200);
        hideTimer = setTimeout(() => setHint(false), 7000);
      }
    } catch {}

    return () => {
      window.removeEventListener("resize", apply);
      window.removeEventListener(ZEFIRO_RESET_EVENT, reset);
      window.removeEventListener("zefiro:tour", onTour);
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [place]);

  // Ctrl+K (⌘K su Mac): apre Zefiro già pronto a ricevere una frase
  useEffect(() => {
    if (tourActive) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey) {
        event.preventDefault();
        setHelpMode(null);
        setMenuOpen(true);
        setTimeout(() => commandInput.current?.focus(), 30);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tourActive]);

  // Chiude il menu con Esc o cliccando altrove
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    const onDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [menuOpen]);

  function celebrate() {
    setMood("happy");
    setTimeout(() => setMood("idle"), 1600);
  }

  function dismissHint() {
    if (!hint) return;
    setHint(false);
    try {
      window.localStorage.setItem(SEEN_KEY, "1");
    } catch {}
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (!pos || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startY: event.clientY, originX: pos.x, originY: pos.y, moved: false, wasOpen: menuOpen };
    dismissHint();
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (!state.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      state.moved = true;
      setDragging(true);
      setMenuOpen(false);
    }
    if (state.moved) setPos(clamp(state.originX + dx, state.originY + dy, size));
  }

  function finishDrag(event: React.PointerEvent<HTMLDivElement>, cancelled = false) {
    const state = drag.current;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!state) return;
    if (state.moved) {
      setDragging(false);
      if (state.wasOpen) setMenuOpen(true);
      if (pos) {
        const spaceX = Math.max(window.innerWidth - size - MARGIN * 2, 1);
        const spaceY = Math.max(window.innerHeight - size - MARGIN * 2, 1);
        fractions.current = { fx: (pos.x - MARGIN) / spaceX, fy: (pos.y - MARGIN) / spaceY };
        try {
          window.localStorage.setItem(POSITION_KEY, JSON.stringify(fractions.current));
        } catch {}
      }
      celebrate();
    } else if (!cancelled) {
      setMenuOpen((open) => !open);
      celebrate();
    }
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setMenuOpen((open) => !open);
    }
  }

  async function hide() {
    setMenuOpen(false);
    await setAvatarVisible(false);
    router.refresh();
  }

  // Nuovo viaggio: «genera» = Zefiro con AI, «proposte» = itinerari pronti della libreria (gratis)
  function startNewTrip(kind: "genera" | "proposte") {
    setMenuOpen(false);
    if (pathname === "/dashboard/trips/new") triggerZefiroAction(kind === "genera" ? "new-trip" : "new-trip-proposals");
    else router.push(`/dashboard/trips/new?zefiro=${kind}`);
  }

  function tripAction(action: ZefiroAction) {
    setMenuOpen(false);
    triggerZefiroAction(action);
  }

  if (!pos) return null;

  const onTripPage = /^\/dashboard\/trips\/(?!new(\/|$))[^/]+\/?$/.test(pathname);
  // Il menu si apre dal lato dove c'è più spazio
  const menuBelow = pos.y < window.innerHeight / 2;
  const menuRight = pos.x > window.innerWidth / 2;

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-gr-cream";

  return (
    <div
      ref={containerRef}
      className={`fixed z-40 print:hidden ${landing ? "zf-enter" : ""}`}
      style={{ left: pos.x, top: pos.y, width: size, height: size, touchAction: "none", visibility: tourActive ? "hidden" : undefined }}
    >
      <div
        role="button"
        tabIndex={0}
        aria-label={t("aria")}
        aria-expanded={menuOpen}
        title={t("title")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onKeyDown={onKeyDown}
        className={`select-none rounded-full outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-gr-accent ${
          dragging ? "cursor-grabbing opacity-100" : "cursor-grab opacity-95 hover:opacity-100"
        }`}
        style={{ width: size, height: size, filter: "drop-shadow(0 6px 8px rgba(35, 60, 94, 0.22))" }}
      >
        <div className="pointer-events-none">
          <Zefiro size={size} state={mood} />
        </div>
      </div>

      {hint && !menuOpen && (
        <div
          className={`pointer-events-none absolute w-52 rounded-2xl bg-white px-3 py-2 text-xs leading-snug text-slate-700 shadow-lg ring-1 ring-gr-line ${
            menuBelow ? "top-full mt-2" : "bottom-full mb-2"
          } ${menuRight ? "right-0" : "left-0"}`}
        >
          <Bold text={t("hint")} />
        </div>
      )}

      {everOpen && helpMode && (
        <div
          hidden={!menuOpen}
          className={`absolute w-80 max-w-[calc(100vw-24px)] rounded-2xl border border-gr-line bg-gr-paper-2 p-3 shadow-xl ${
            menuBelow ? "top-full mt-2" : "bottom-full mb-2"
          } ${menuRight ? "right-0" : "left-0"}`}
        >
          <button type="button" onClick={() => setHelpMode(null)} className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-gr-primary">
            <ArrowLeft size={13} aria-hidden /> {t("back")}
          </button>
          <HelpAsk key={helpMode} mode={helpMode} collapsed={false} autoFocus context={`zefiro: ${pathname}`} />
        </div>
      )}

      {everOpen && (
        <div
          role="menu"
          hidden={!menuOpen || helpMode !== null}
          // il menu non esce mai dallo schermo: se è più alto dello spazio libero, scorre al suo interno
          style={{ maxHeight: Math.max(220, menuBelow ? window.innerHeight - pos.y - size - MARGIN * 2 : pos.y - MARGIN * 2) }}
          className={`absolute w-72 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-2xl border border-gr-line bg-white p-2 shadow-xl ${
            menuBelow ? "top-full mt-2" : "bottom-full mb-2"
          } ${menuRight ? "right-0" : "left-0"}`}
        >
          <div className="sticky -top-2 z-10 -mx-2 -mt-2 mb-1 rounded-t-2xl bg-white px-3 pb-2 pt-3">
            <ZefiroCommandBar
              key={round}
              visible={menuOpen && helpMode === null}
              pathname={pathname}
              inputRef={commandInput}
              onActiveChange={setCommandActive}
              onAskHow={() => setHelpMode("question")}
              onGo={(href) => {
                // un file si scarica restando dove si è
                if (isDownload(href)) return window.location.assign(href);
                setMenuOpen(false);
                setCommandActive(false);
                setRound((n) => n + 1);
                router.push(href);
              }}
            />
          </div>
          {!commandActive && (
          <>
          <p className="px-3 pb-1 pt-1.5 text-xs text-slate-500">{t("howCanIHelp")}</p>
          <button type="button" role="menuitem" onClick={() => setHelpMode("question")} className={itemClass}>
            <MessageCircleQuestion size={16} className="shrink-0 text-gr-accent-strong" />
            <span>
              {t("howWorks")}
              <span className="block text-[11px] text-slate-500">{t("howWorksSub")}</span>
            </span>
          </button>
          <button type="button" role="menuitem" onClick={() => setHelpMode("idea")} className={itemClass}>
            <Lightbulb size={16} className="shrink-0 text-gr-accent-strong" />
            <span>
              {t("idea")}
              <span className="block text-[11px] text-slate-500">{t("ideaSub")}</span>
            </span>
          </button>
          <div className="my-1 border-t border-gr-sand" />
          {!onTripPage && <p className="px-3 pb-0.5 pt-1 text-xs font-medium text-slate-500">{t("newTrip")}</p>}
          {!onTripPage && (
            <>
              <button type="button" role="menuitem" onClick={() => startNewTrip("genera")} className={itemClass}>
                <Wand2 size={16} className="shrink-0 text-gr-primary" />
                <span>
                  {t("generate")}
                  <span className="block text-[11px] text-slate-500">{t("generateSub")}</span>
                </span>
              </button>
              <button type="button" role="menuitem" onClick={() => startNewTrip("proposte")} className={itemClass}>
                <Route size={16} className="shrink-0 text-emerald-700" />
                <span>
                  {t("proposals")}
                  <span className="block text-[11px] text-slate-500">{t("proposalsSub")}</span>
                </span>
              </button>
            </>
          )}
          {onTripPage && (
            <>
              <p className="px-3 pb-0.5 pt-1 text-xs font-medium text-slate-500">{t("forThisTrip")}</p>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-generate")} className={itemClass}>
                <Wand2 size={16} className="shrink-0 text-gr-primary" />
                <span>
                  {t("generate")}
                  <span className="block text-[11px] text-slate-500">{t("generateSub")}</span>
                </span>
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-proposals")} className={itemClass}>
                <Route size={16} className="shrink-0 text-emerald-700" />
                <span>
                  {t("proposals")}
                  <span className="block text-[11px] text-slate-500">{t("proposalsSub")}</span>
                </span>
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-edit")} className={itemClass}>
                <PencilLine size={16} className="shrink-0 text-gr-primary" />
                {t("edit")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-suggest")} className={itemClass}>
                <ListPlus size={16} className="shrink-0 text-gr-primary" />
                {t("suggest")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-describe")} className={itemClass}>
                <TextCursorInput size={16} className="shrink-0 text-gr-primary" />
                {t("describe")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-photos")} className={itemClass}>
                <Images size={16} className="shrink-0 text-gr-primary" />
                {t("photos")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-hotels")} className={itemClass}>
                <Hotel size={16} className="shrink-0 text-gr-primary" />
                {t("hotels")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-checklist")} className={itemClass}>
                <ListTodo size={16} className="shrink-0 text-gr-primary" />
                {t("checklist")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-review")} className={itemClass}>
                <ClipboardCheck size={16} className="shrink-0 text-gr-primary" />
                {t("review")}
              </button>
              <button type="button" role="menuitem" onClick={() => tripAction("trip-translate")} className={itemClass}>
                <Languages size={16} className="shrink-0 text-gr-primary" />
                {t("translate")}
              </button>
            </>
          )}
          <div className="my-1 border-t border-gr-sand" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false);
              router.push("/dashboard/settings#zefiro");
            }}
            className={itemClass}
          >
            <Settings size={16} className="shrink-0 text-slate-500" />
            {t("settings")}
          </button>
          <button type="button" role="menuitem" onClick={hide} className={itemClass}>
            <EyeOff size={16} className="shrink-0 text-slate-500" />
            <span>
              {t("hide")}
              <span className="block text-[11px] text-slate-500">{t("hideSub")}</span>
            </span>
          </button>
          </>
          )}
        </div>
      )}
    </div>
  );
}
