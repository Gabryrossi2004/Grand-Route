"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronDown, Loader2, Pointer, SkipForward, Wand2, X } from "lucide-react";
import Zefiro from "@/components/Zefiro";
import HelpAsk from "@/components/help/HelpAsk";
import { finishTour } from "@/app/dashboard/tour/actions";
import { buildTourSteps, isDemoClientName, isDemoTripTitle, type TourStep } from "@/lib/tour";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { TOUR_TEXTS } from "./tour.texts";

// Chiavi condivise con Zefiro «piccolo» (ZefiroFloating): la posizione in cui lo lasci resta anche dopo il giro
const POSITION_KEY = "zefiro:pos";
export const ZEFIRO_TOUR_EVENT = "zefiro:tour";
const MARGIN = 8;
const DOCK = 96; // dimensione di Zefiro a giro finito
const HOLE_PAD = 10;

type Rect = { left: number; top: number; width: number; height: number; right: number; bottom: number };
type Saved = { i: number; tripId: string | null; clientId: string | null; created: { client: boolean; trip: boolean }; done?: boolean };

const storageKey = (userId: string) => `gr-tour-v2:${userId}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

// Il testo si scrive a poco a poco, come Zefiro che parla
function Typed({ text, speed = 14 }: { text: string; speed?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <span aria-label={text}>
      <span aria-hidden>{text.slice(0, n)}</span>
      <span aria-hidden className="invisible">{text.slice(n)}</span>
    </span>
  );
}

function readHome(): { fx: number; fy: number } | null {
  try {
    const raw = window.localStorage.getItem(POSITION_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return typeof p?.fx === "number" && typeof p?.fy === "number" ? p : null;
  } catch {
    return null;
  }
}

// Giro guidato: Zefiro grande accompagna passo passo, oscura ciò che non interessa, indica i pulsanti e si può trascinare
export default function GuidedTour({
  auto,
  name,
  userId,
  titolareAzienda,
  stepsOverride,
  preview = false,
  hiddenRoutes = [],
}: {
  auto: boolean;
  name?: string;
  userId: string;
  titolareAzienda: boolean;
  hiddenRoutes?: string[];
  stepsOverride?: TourStep[];
  preview?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const t = useTexts(TOUR_TEXTS);
  const { lang } = useI18n();
  const hiddenKey = hiddenRoutes.join(",");
  const steps = useMemo(
    () => stepsOverride ?? buildTourSteps({ titolareAzienda, hiddenRoutes: hiddenKey ? hiddenKey.split(",") : [] }, name, lang),
    [stepsOverride, titolareAzienda, hiddenKey, name, lang],
  );

  const [active, setActive] = useState(false);
  const [i, setI] = useState(0);
  const [tripId, setTripId] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [created, setCreated] = useState({ client: false, trip: false });
  const [rect, setRect] = useState<Rect | null>(null);
  // il pulsante «invia» della tappa: il fumetto non deve mai coprirlo
  const [avoid, setAvoid] = useState<Rect | null>(null);
  const [off, setOff] = useState<{ id: string; dx: number; dy: number } | null>(null);
  const [vp, setVp] = useState({ w: 1280, h: 800 });
  const [gh, setGh] = useState(250);
  const [moving, setMoving] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [userPos, setUserPos] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [filling, setFilling] = useState(false);
  const [filled, setFilled] = useState(false);
  // «glide»: subito dopo il cambio di tappa riquadro e manina si spostano con un'animazione; poi seguono la pagina al millimetro
  const [glide, setGlide] = useState(true);
  // il riquadro «Hai un dubbio?» aperto in questa tappa: il fumetto nasconde i punti per restare compatto
  const [helpOpenFor, setHelpOpenFor] = useState<string | null>(null);
  // sul telefono i punti di approfondimento si aprono a richiesta (il fumetto resta basso)
  const [pointsOpenFor, setPointsOpenFor] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const pushedFor = useRef("");
  const prevPath = useRef(pathname);
  const submitValue = useRef("");
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const cardDrag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const step = steps[i];

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // ── Avvio: da solo dopo la registrazione, oppure da «Rifai il giro» (?giro=1); riprende da dove era rimasto ──
  // «Rifai il giro» è un collegamento dentro il sito: la pagina non si ricarica, quindi il parametro va seguito nel tempo
  const replay = params.get("giro");
  const started = useRef(false);
  useEffect(() => {
    const id = setTimeout(() => {
      if (replay) {
        started.current = true;
        try {
          window.localStorage.removeItem(storageKey(userId));
        } catch {}
        setI(0);
        setTripId(null);
        setClientId(null);
        setCreated({ client: false, trip: false });
        setUserPos(null);
        setLeaving(false);
        setActive(true);
        router.replace(pathname);
        return;
      }
      if (started.current) return;
      started.current = true;
      let saved: Saved | null = null;
      try {
        saved = JSON.parse(window.localStorage.getItem(storageKey(userId)) || "null");
      } catch {}
      if (preview) return setActive(true);
      if (auto && !saved?.done) {
        if (saved) {
          setI(clamp(saved.i, 0, steps.length - 1));
          setTripId(saved.tripId);
          setClientId(saved.clientId);
          setCreated(saved.created);
        }
        setActive(true);
      }
    }, 400);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replay]);

  // ── Ricorda il punto raggiunto (si riprende dopo un ricaricamento) ──
  useEffect(() => {
    if (!active || leaving || preview) return;
    try {
      window.localStorage.setItem(storageKey(userId), JSON.stringify({ i, tripId, clientId, created } satisfies Saved));
    } catch {}
  }, [active, leaving, i, tripId, clientId, created, userId, preview]);

  // ── Zefiro piccolo si nasconde mentre c'è il giro, e ricompare dove lo lasci ──
  useEffect(() => {
    if (!active) return;
    window.dispatchEvent(new CustomEvent(ZEFIRO_TOUR_EVENT, { detail: { active: true } }));
    return () => {
      window.dispatchEvent(new CustomEvent(ZEFIRO_TOUR_EVENT, { detail: { active: false } }));
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGlide(true);
    const t = setTimeout(() => setGlide(false), 1300);
    return () => clearTimeout(t);
  }, [active, i]);

  // ── Dimensioni dello schermo e del riquadro ──
  useEffect(() => {
    const apply = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);
  useEffect(() => {
    if (!active || !cardRef.current) return;
    const el = cardRef.current;
    const ro = new ResizeObserver(() => setGh(el.offsetHeight));
    ro.observe(el);
    setGh(el.offsetHeight);
    return () => ro.disconnect();
  }, [active, i]);

  // ── Pagina giusta per la tappa ──
  const wanted = useMemo(() => {
    if (!step?.route) return null;
    if (step.route === ":trip") return tripId ? `/dashboard/trips/${tripId}` : null;
    if (step.route === ":client") return clientId ? `/dashboard/clients/${clientId}` : null;
    return step.route;
  }, [step, tripId, clientId]);
  const routeOk = !step?.route || (wanted !== null && pathname === wanted);

  const next = useCallback(() => {
    setUserPos(null);
    setFilled(false);
    setI((n) => Math.min(n + 1, steps.length - 1));
  }, [steps.length]);

  /* La pagina e la tappa si tengono allineate: qui si reagisce a un cambio di pagina, che arriva da fuori */
  /* eslint-disable react-hooks/set-state-in-effect */
  // Un solo posto decide cosa fare quando cambia la pagina: o la tappa «submit» è andata a buon fine, oppure si porta l'utente alla pagina giusta
  useEffect(() => {
    if (!active || leaving || !step) return;
    const changed = prevPath.current !== pathname;
    prevPath.current = pathname;
    if (!preview && changed && step.kind === "submit" && pathname !== wanted) {
      const m = pathname.match(new RegExp(`^/dashboard/(clients|trips)/(${UUID})$`, "i"));
      if (m?.[1] === "clients") {
        setClientId(m[2]);
        setCreated((c) => ({ ...c, client: isDemoClientName(submitValue.current) }));
      }
      if (m?.[1] === "trips") {
        setTripId(m[2]);
        setCreated((c) => ({ ...c, trip: isDemoTripTitle(submitValue.current) }));
      }
      next();
      return;
    }
    // tappe che servono un viaggio o un cliente che non c'è: si saltano
    if ((step.needs === "trip" && !tripId) || (step.needs === "client" && !clientId)) {
      next();
      return;
    }
    if (!preview && wanted && pathname !== wanted && pushedFor.current !== `${step.id}:${wanted}`) {
      pushedFor.current = `${step.id}:${wanted}`;
      router.push(wanted);
    }
  }, [active, leaving, step, pathname, wanted, tripId, clientId, preview, router, next]);

  /* eslint-enable react-hooks/set-state-in-effect */

  // Nelle tappe «submit» si ricorda cosa è stato scritto, per sapere se sono dati di esempio
  useEffect(() => {
    if (!active || step?.kind !== "submit") return;
    const first = step.fill?.[0]?.selector;
    const onSubmit = () => {
      const el = first ? document.querySelector<HTMLInputElement>(first) : null;
      submitValue.current = el?.value ?? "";
    };
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, [active, step]);

  // Tappe «click»: quando l'utente (o Zefiro) preme il pulsante e compare l'elemento atteso, si va avanti da soli
  useEffect(() => {
    if (!active || leaving || step?.kind !== "click" || !step.done || !routeOk) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const check = setInterval(() => {
      if (t || !document.querySelector(step.done as string)) return;
      t = setTimeout(next, 900);
    }, 300);
    return () => {
      clearInterval(check);
      clearTimeout(t);
    };
  }, [active, leaving, step, routeOk, next]);
  const clickNow = () => {
    if (!step?.target) return;
    document.querySelector<HTMLElement>(`${step.target} button`)?.click();
  };

  // ── Trova l'elemento da mettere in evidenza e ne segue la posizione ──
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setRect(null);
    setAvoid(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (!active || !step?.target || !routeOk) return;
    let stopped = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let raf = 0;
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const same = (a: Rect | null, r: DOMRect) => a && Math.abs(a.left - r.left) < 1 && Math.abs(a.top - r.top) < 1 && Math.abs(a.width - r.width) < 1 && Math.abs(a.height - r.height) < 1;
    const toRect = (r: DOMRect): Rect => ({ left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom });
    const find = () => {
      if (stopped) return;
      const el = [...document.querySelectorAll(step.target as string)].find(visible);
      if (el) {
        // nelle tappe «submit» il pulsante vero deve restare visibile e libero
        const btn = step.kind === "submit" ? el.querySelector<HTMLElement>('button[type="submit"]') : null;
        const measure = () => {
          const r = el.getBoundingClientRect();
          setRect((old) => (same(old, r) ? old : toRect(r)));
          if (btn) {
            const b = btn.getBoundingClientRect();
            setAvoid((old) => (same(old, b) ? old : toRect(b)));
          }
        };
        const tall = el.getBoundingClientRect().height > window.innerHeight * 0.7;
        (btn && tall ? btn : el).scrollIntoView({ block: btn && tall ? "center" : "center", behavior: "smooth" });
        measure();
        // misura a ogni fotogramma: il riquadro resta incollato all'elemento anche mentre si scorre la pagina
        const loop = () => {
          measure();
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        // sul telefono il fumetto occupa parte dello schermo: si porta l'elemento (o il suo pulsante) nella parte libera
        if (window.innerWidth < 768) {
          const adjust = () => {
            // nei moduli si mostra l'inizio del modulo (i campi che Zefiro compila); altrimenti l'elemento
            if (step.kind === "submit") {
              const top = el.getBoundingClientRect().top;
              if (Math.abs(top - 70) > 20) window.scrollBy({ top: top - 70, behavior: "smooth" });
              return;
            }
            const r = (btn ?? el).getBoundingClientRect();
            const cardH = cardRef.current?.offsetHeight ?? 250;
            const limit = window.innerHeight - cardH - 90;
            if (r.bottom > limit) window.scrollBy({ top: Math.min(r.bottom - limit, Math.max(0, r.top - 70)), behavior: "smooth" });
          };
          setTimeout(adjust, 700);
          setTimeout(adjust, 1500);
        }
        return;
      }
      if (++tries < 26) timer = setTimeout(find, 120);
    };
    find();
    return () => {
      stopped = true;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [active, step, routeOk]);

  // ── Dove sta il riquadro di Zefiro ──
  const mobile = vp.w < 768;
  const S = mobile ? 112 : 196; // dimensione di base di Zefiro (grande: nel giro si deve vedere bene)
  const overlap = mobile ? 0 : 34;
  const bigK = step?.final || step?.id === "welcome" ? (mobile ? 1.15 : 1.45) : 1;
  // Sul telefono, nelle tappe normali, Zefiro sta piccolo dentro il fumetto: fuori coprirebbe proprio ciò che indica
  const inlineMascot = mobile && !(step?.final || step?.id === "welcome");
  const extra = (bigK - 1) * S; // quando Zefiro è ingrandito sporge a sinistra
  const spot = useMemo(() => {
    const pad = 16;
    const FULL = mobile ? vp.w - 16 : 390;
    const boxOf = (w: number) => (mobile ? w : w + S - overlap);
    const area = (a: { left: number; top: number; w: number; h: number }, r: Rect | null) =>
      r ? Math.max(0, Math.min(a.left + a.w, r.right) - Math.max(a.left, r.left)) * Math.max(0, Math.min(a.top + a.h, r.bottom) - Math.max(a.top, r.top)) : 0;
    if (mobile) {
      const below = rect ? vp.h - rect.bottom : 0;
      const above = rect ? rect.top : 0;
      const needed = gh + (inlineMascot ? 0 : S * 0.55) + 24;
      const bottomTop = Math.max(8, vp.h - gh - 10);
      // il fumetto in basso non deve coprire il pulsante: se lo copre, va in alto
      const coversBottom = avoid ? avoid.bottom > bottomTop - S * 0.5 : false;
      const coversTop = avoid ? avoid.top < 8 + gh + S * 0.4 : false;
      // nei moduli il fumetto resta in basso: ha i suoi pulsanti «Compila per me» e «Crea…», e sopra si vedono i campi
      const atTop = step?.kind !== "submit" && Boolean(rect) && ((below < needed && above > needed) || (coversBottom && !coversTop));
      const top = atTop ? 8 : bottomTop;
      const free = !atTop && rect ? rect.bottom + 52 < top - S * 0.5 : false;
      return { left: 8, top, cardW: FULL, dir: free ? ("up" as const) : null, atTop };
    }
    if (!rect) return { left: (vp.w - boxOf(FULL) - extra) / 2 + extra, top: Math.max(pad, (vp.h - gh) / 2), cardW: FULL, dir: null, atTop: false };
    const gap = 58; // abbastanza per la manina (44 px) tra l'elemento e il fumetto
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const bf = boxOf(FULL);
    if (rect.bottom + gap + gh < vp.h - pad) return { left: clamp(cx - bf / 2, pad, vp.w - bf - pad), top: rect.bottom + gap, cardW: FULL, dir: "up" as const, atTop: false };
    if (rect.top - gap - gh > pad) return { left: clamp(cx - bf / 2, pad, vp.w - bf - pad), top: rect.top - gap - gh, cardW: FULL, dir: "down" as const, atTop: false };
    // di lato: il fumetto si restringe fino a stare nello spazio libero accanto all'elemento
    const minW = 300;
    const wRight = Math.min(FULL, vp.w - rect.right - gap - pad - (S - overlap));
    if (wRight >= minW) return { left: rect.right + gap, top: clamp(cy - gh / 2, pad, vp.h - gh - pad), cardW: wRight, dir: "left" as const, atTop: false };
    const wLeft = Math.min(FULL, rect.left - gap - pad - (S - overlap));
    if (wLeft >= minW) return { left: rect.left - gap - boxOf(wLeft), top: clamp(cy - gh / 2, pad, vp.h - gh - pad), cardW: wLeft, dir: "right" as const, atTop: false };
    // elemento grande e poco spazio: l'angolo dello schermo che copre meno l'elemento, e mai il suo pulsante
    const corners = [
      { left: pad, top: vp.h - gh - pad },
      { left: vp.w - bf - pad, top: vp.h - gh - pad },
      { left: pad, top: pad + 56 },
      { left: vp.w - bf - pad, top: pad + 56 },
    ].map((c) => ({ ...c, score: area({ ...c, w: bf, h: gh }, avoid) * 1000 + area({ ...c, w: bf, h: gh }, rect) }));
    const best = corners.reduce((a, b) => (b.score < a.score ? b : a));
    return { left: best.left, top: best.top, cardW: FULL, dir: null, atTop: false };
  }, [mobile, rect, avoid, vp, gh, extra, S, overlap, inlineMascot, step?.kind]);
  const cardW = spot.cardW;

  // Sul telefono il fumetto occupa il basso dello schermo: si lascia alla pagina lo spazio per scorrere oltre, così nulla resta nascosto sotto
  useEffect(() => {
    if (!active || !mobile) return;
    const prev = document.body.style.paddingBottom;
    document.body.style.paddingBottom = `${gh + 150}px`;
    return () => {
      document.body.style.paddingBottom = prev;
    };
  }, [active, mobile, gh]);
  const offs = off && step && off.id === step.id ? off : { id: "", dx: 0, dy: 0 };

  const k = bigK;
  // Zefiro sta accanto al fumetto (sul telefono: sopra o sotto il bordo); se è ingrandito sporge a sinistra tenendo il piede allineato
  const mascotBase = mobile
    ? { x: 4 + offs.dx, y: (spot.atTop ? spot.top + gh - 34 : spot.top - S + 34) + offs.dy }
    : { x: spot.left - (k - 1) * (S / 2) + offs.dx, y: spot.top + gh - S + 14 - (k - 1) * (S / 2) + offs.dy };

  // quando si sposta, Zefiro «vola» inclinandosi un po'
  const lastSpot = useRef("");
  useEffect(() => {
    const key = `${Math.round(spot.left)}:${Math.round(spot.top)}`;
    if (lastSpot.current && lastSpot.current !== key && glide) {
      setMoving(true);
      const id = setTimeout(() => setMoving(false), 800);
      lastSpot.current = key;
      return () => clearTimeout(id);
    }
    lastSpot.current = key;
  }, [spot.left, spot.top, glide]);
  const tilt = moving ? (spot.left > vp.w / 2 ? -9 : 9) : 0;

  // dove va Zefiro a giro finito: dove l'hai lasciato, altrimenti in basso a destra
  const dockTarget = useMemo(() => {
    const stored = typeof window !== "undefined" ? readHome() : null;
    const spaceX = Math.max(vp.w - DOCK - MARGIN * 2, 0);
    const spaceY = Math.max(vp.h - DOCK - MARGIN * 2, 0);
    const x96 = stored ? MARGIN + stored.fx * spaceX : vp.w - DOCK - 20;
    const y96 = stored ? MARGIN + stored.fy * spaceY : vp.h - DOCK - 28;
    const kd = DOCK / S;
    const off = (S - S * kd) / 2;
    return { x: x96 - off, y: y96 - off, k: kd };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vp, S, leaving]);

  const mascot = leaving ? { x: dockTarget.x, y: dockTarget.y, k: dockTarget.k } : userPos ? { ...userPos, k } : { ...mascotBase, k };

  // ── Zefiro si trascina; dove lo lasci, lì tornerà piccolo ──
  const onPointerDown = (e: React.PointerEvent) => {
    if (leaving) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, ox: mascot.x, oy: mascot.y, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    d.moved = true;
    setDragging(true);
    setUserPos({ x: clamp(d.ox + e.clientX - d.sx, -S * 0.1, vp.w - S * 0.9), y: clamp(d.oy + e.clientY - d.sy, -S * 0.1, vp.h - S * 0.9) });
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d?.moved || !userPos) return;
    // il centro di Zefiro dove l'hai lasciato diventa il centro del Zefiro piccolo
    const cx = userPos.x + S / 2;
    const cy = userPos.y + S / 2;
    const x96 = clamp(cx - DOCK / 2, MARGIN, vp.w - DOCK - MARGIN);
    const y96 = clamp(cy - DOCK / 2, MARGIN, vp.h - DOCK - MARGIN);
    const spaceX = Math.max(vp.w - DOCK - MARGIN * 2, 1);
    const spaceY = Math.max(vp.h - DOCK - MARGIN * 2, 1);
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify({ fx: clamp((x96 - MARGIN) / spaceX, 0, 1), fy: clamp((y96 - MARGIN) / spaceY, 0, 1) }));
    } catch {}
  };

  // ── Il fumetto si può spostare trascinando la sua riga in alto ──
  const onCardDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cardDrag.current = { sx: e.clientX, sy: e.clientY, ox: offs.dx, oy: offs.dy };
  };
  const onCardMove = (e: React.PointerEvent) => {
    const d = cardDrag.current;
    if (!d || !step) return;
    setOff({ id: step.id, dx: d.ox + e.clientX - d.sx, dy: d.oy + e.clientY - d.sy });
  };
  const onCardUp = () => {
    cardDrag.current = null;
  };

  // «Crea cliente» dal fumetto: se il pulsante vero fosse coperto o fuori vista, si invia il modulo da qui
  const submitNow = () => {
    const found = document.querySelector<HTMLElement>(step?.target ?? "form");
    const form = found instanceof HTMLFormElement ? found : found?.closest("form");
    if (!form) return;
    try {
      form.requestSubmit();
    } catch {
      form.submit();
    }
  };

  // ── «Compila per me»: Zefiro scrive i dati di esempio nei campi, lettera per lettera ──
  const fillForMe = async () => {
    if (!step?.fill || filling) return;
    setFilling(true);
    for (const f of step.fill) {
      const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(f.selector);
      if (!el) continue;
      // menu a tendina: si sceglie la voce che contiene il testo (per esempio il cliente di esempio)
      if (el instanceof HTMLSelectElement) {
        const opt = [...el.options].find((o) => o.text.includes(f.value));
        if (opt) {
          el.value = opt.value;
          el.dispatchEvent(new Event("change", { bubbles: true }));
          await sleep(250);
        }
        continue;
      }
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      let text = "";
      for (const ch of f.value) {
        if (!alive.current) return;
        text += ch;
        setter?.call(el, text);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        await sleep(22);
      }
    }
    if (alive.current) {
      setFilling(false);
      setFilled(true);
    }
  };

  // ── Uscita: Zefiro torna piccolo nella posizione scelta ──
  const exit = async (cleanup: boolean) => {
    if (busy) return;
    setBusy(true);
    if (!preview) {
      try {
        await finishTour(cleanup);
      } catch {}
      try {
        window.localStorage.setItem(storageKey(userId), JSON.stringify({ i, tripId, clientId, created, done: true } satisfies Saved));
      } catch {}
    }
    setUserPos(null);
    setLeaving(true);
    await sleep(1100);
    if (!alive.current) return;
    setActive(false);
    setLeaving(false);
    setBusy(false);
    if (!preview) {
      router.push("/dashboard");
      router.refresh();
    }
  };

  const skip = () => {
    const finalIndex = steps.findIndex((s) => s.final);
    if ((created.client || created.trip) && !step?.final && finalIndex >= 0) {
      setUserPos(null);
      setI(finalIndex);
      return;
    }
    void exit(false);
  };

  if (!active || !step) return null;

  const isFinal = Boolean(step.final);
  const ready = routeOk || preview;
  const bodyText = ready ? (mobile && step.shortText ? step.shortText : step.text) : t("goingThere");
  // i testi lunghi si scrivono più in fretta: Zefiro non deve far aspettare
  const typeSpeed = Math.max(5, Math.min(14, 1800 / Math.max(1, bodyText.length)));
  const showPoints = ready && Boolean(step.points?.length) && !(mobile && step.shortText) && helpOpenFor !== step.id;
  const isWelcome = step.id === "welcome";
  const total = steps.length;
  const hole = rect
    ? {
        left: clamp(rect.left - HOLE_PAD, 0, vp.w),
        top: clamp(rect.top - HOLE_PAD, 0, vp.h),
        right: clamp(rect.right + HOLE_PAD, 0, vp.w),
        bottom: clamp(rect.bottom + HOLE_PAD, 0, vp.h),
      }
    : null;
  const fade = leaving ? "opacity-0" : "opacity-100";
  const hand = (() => {
    if (!rect || leaving) return null;
    const dir = spot.dir;
    if (!dir) return null;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (dir === "up") return { x: clamp(cx - 22, 8, vp.w - 52), y: rect.bottom + 6, r: 0 };
    if (dir === "down") return { x: clamp(cx - 22, 8, vp.w - 52), y: rect.top - 54, r: 180 };
    if (dir === "left") return { x: rect.right + 6, y: clamp(cy - 22, 8, vp.h - 52), r: -90 };
    return { x: rect.left - 54, y: clamp(cy - 22, 8, vp.h - 52), r: 90 };
  })();

  return (
    <div className="tour-root pointer-events-none fixed inset-0 z-[80]" role="dialog" aria-modal="false" aria-label={t("dialog")}>
      {/* Oscura tutto tranne l'elemento in evidenza */}
      <div className={`absolute inset-0 transition-opacity duration-700 ${fade}`}>
        {hole ? (
          <>
            {/* Quattro riquadri invisibili bloccano i clic fuori dall'elemento; il «buco» arrotondato è disegnato dall'ombra */}
            <div className="pointer-events-auto absolute left-0 top-0" style={{ width: vp.w, height: hole.top }} />
            <div className="pointer-events-auto absolute left-0" style={{ top: hole.bottom, width: vp.w, height: Math.max(0, vp.h - hole.bottom) }} />
            <div className="pointer-events-auto absolute left-0" style={{ top: hole.top, width: hole.left, height: hole.bottom - hole.top }} />
            <div className="pointer-events-auto absolute" style={{ top: hole.top, left: hole.right, width: Math.max(0, vp.w - hole.right), height: hole.bottom - hole.top }} />
            {/* Nelle tappe in cui si guarda soltanto, l'elemento non è cliccabile */}
            {step.kind !== "submit" && step.kind !== "click" && <div className="pointer-events-auto absolute" style={{ left: hole.left, top: hole.top, width: hole.right - hole.left, height: hole.bottom - hole.top }} />}
            <div
              className={`pointer-events-none absolute rounded-2xl ${glide ? "transition-all duration-[600ms] ease-[cubic-bezier(0.4,0,0.2,1)]" : ""}`}
              style={{ left: hole.left, top: hole.top, width: hole.right - hole.left, height: hole.bottom - hole.top, boxShadow: "0 0 0 100vmax rgba(23, 40, 63, 0.48)" }}
            >
              <div className="tour-ring absolute inset-0 rounded-2xl border-[3px] border-gr-accent" />
            </div>
          </>
        ) : (
          <div className="pointer-events-auto absolute inset-0 bg-gr-primary-dark/45" />
        )}
      </div>

      {/* La manina che indica */}
      {hand && (
        <div
          key={`${step.id}-${hand.r}`}
          className={`pointer-events-none absolute z-[4] ${glide ? "transition-all duration-[700ms] ease-[cubic-bezier(0.34,1.45,0.5,1)]" : ""}`}
          style={{ left: hand.x, top: hand.y, width: 44, height: 44 }}
        >
          <Pointer size={44} className="tour-hand fill-white text-gr-primary drop-shadow-lg" style={{ ["--r" as string]: `${hand.r}deg` }} aria-hidden />
        </div>
      )}

      {/* Il fumetto */}
      <div
        ref={cardRef}
        className={`pointer-events-auto absolute z-[3] rounded-3xl bg-gr-paper-2 p-5 shadow-2xl ring-1 ring-gr-accent/70 transition-[left,top,opacity] ${glide ? "duration-[800ms] ease-[cubic-bezier(0.34,1.3,0.5,1)]" : "duration-200 ease-out"} ${fade}`}
        style={{ left: (mobile ? spot.left : spot.left + S - overlap) + offs.dx, top: spot.top + offs.dy, width: cardW, paddingLeft: mobile ? 20 : 30, maxHeight: vp.h - 16, overflowY: "auto" }}
      >
        <div
          className="flex cursor-grab touch-none items-center justify-between gap-3 active:cursor-grabbing"
          onPointerDown={onCardDown}
          onPointerMove={onCardMove}
          onPointerUp={onCardUp}
          onPointerCancel={onCardUp}
          title={t("dragBubble")}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {inlineMascot && (
              <span className="-my-2 -ml-1 shrink-0" aria-hidden>
                <Zefiro size={40} state={filling || step.mood === "happy" ? "happy" : step.mood === "thinking" ? "thinking" : "idle"} />
              </span>
            )}
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gr-line" role="progressbar" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={total}>
              <div className="h-full rounded-full bg-gr-primary transition-all duration-500" style={{ width: `${((i + 1) / total) * 100}%` }} />
            </div>
            <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-500">
              {i + 1}/{total}
            </span>
          </div>
          {!isFinal && (
            <button type="button" onClick={skip} disabled={busy} className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-gr-cream hover:text-gr-primary">
              <X size={12} aria-hidden /> {t("skipTutorial")}
            </button>
          )}
        </div>

        <div key={step.id} className="zf-bubble">
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold leading-tight text-gr-primary">{step.title}</h2>
          <p className="mt-1.5 text-[15px] leading-snug text-slate-700">
            <Typed key={routeOk || preview ? `t${mobile}` : "w"} text={bodyText} speed={typeSpeed} />
          </p>
          {showPoints && mobile && pointsOpenFor !== step.id && (
            <button
              type="button"
              onClick={() => setPointsOpenFor(step.id)}
              className="mt-2 inline-flex items-center gap-1 rounded-full bg-gr-sand/60 px-3 py-1 text-[13px] font-semibold text-gr-muted"
            >
              {t("more", { n: step.points!.length })} <ChevronDown size={14} aria-hidden />
            </button>
          )}
          {showPoints && (!mobile || pointsOpenFor === step.id) && (
            <ul className="mt-2.5 space-y-1.5">
              {step.points!.map((pt, n) => (
                <li
                  key={pt}
                  className="tour-point flex gap-2 text-[14px] leading-snug text-slate-700"
                  style={{ animationDelay: `${mobile ? n * 90 : Math.round(bodyText.length * typeSpeed + 150 + n * 140)}ms` }}
                >
                  <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-gr-accent" aria-hidden />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          )}
          {/* Un dubbio su questo passo: risponde Zefiro, o il team di Grand Route */}
          {ready && !isFinal && !(mobile && step.kind && step.kind !== "info") && (
            <div className="mt-3">
              <HelpAsk key={step.id} context={`giro: ${step.id}`} onOpen={() => setHelpOpenFor(step.id)} />
            </div>
          )}
          {ready && isFinal && (
            <div className="mt-3">
              <HelpAsk key="idea" mode="idea" context="giro: fine" label={t("ideaLabel")} onOpen={() => setHelpOpenFor(step.id)} />
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {step.kind === "submit" ? (
              <>
                {step.fill && (
                  <button
                    type="button"
                    onClick={fillForMe}
                    disabled={filling}
                    className={`inline-flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-70 ${filled ? "" : "zf-ring"}`}
                  >
                    {filling ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Wand2 size={15} aria-hidden />} {filled ? t("filled") : t("fillForMe")}
                  </button>
                )}
                {step.submitLabel && (
                  <button
                    type="button"
                    onClick={submitNow}
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      filled ? "bg-emerald-600 text-white hover:bg-emerald-700" : "border border-gr-accent text-gr-primary hover:bg-gr-cream"
                    }`}
                  >
                    {step.submitLabel} <ArrowRight size={15} aria-hidden />
                  </button>
                )}
                <button type="button" onClick={next} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-gr-cream">
                  <SkipForward size={14} aria-hidden /> {t("skipStep")}
                </button>
              </>
            ) : step.kind === "click" ? (
              <>
                {step.clickLabel && (
                  <button
                    type="button"
                    onClick={clickNow}
                    disabled={!routeOk && !preview}
                    className="zf-ring inline-flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60"
                  >
                    <Wand2 size={15} aria-hidden /> {step.clickLabel}
                  </button>
                )}
                <button type="button" onClick={next} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-gr-cream">
                  <SkipForward size={14} aria-hidden /> {t("skipStep")}
                </button>
              </>
            ) : isFinal ? (
              <>
                {(created.client || created.trip) && (
                  <button type="button" disabled={busy} onClick={() => exit(true)} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60">
                    {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : null} {t("deleteSamples")}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => exit(false)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${
                    created.client || created.trip ? "border border-gr-accent text-gr-primary hover:bg-gr-cream" : "bg-gr-primary text-white hover:bg-gr-primary-dark"
                  }`}
                >
                  {created.client || created.trip ? t("keepSamples") : t("done")}
                </button>
              </>
            ) : (
              <button type="button" autoFocus onClick={next} disabled={!routeOk && !preview} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white transition hover:scale-[1.03] hover:bg-gr-primary-dark disabled:opacity-50">
                {isWelcome ? t("start") : t("next")} <ArrowRight size={16} aria-hidden />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Zefiro grande: si sposta, indica, si trascina; a giro finito diventa piccolo dove l'hai lasciato */}
      <div
        className={`pointer-events-auto absolute left-0 top-0 z-[4] select-none ${inlineMascot && !leaving ? "invisible" : ""}`}
        style={{
          width: S,
          height: S,
          touchAction: "none",
          cursor: dragging ? "grabbing" : "grab",
          transform: `translate3d(${mascot.x}px, ${mascot.y}px, 0) scale(${mascot.k})`,
          transition: dragging ? "none" : glide || leaving ? "transform 0.95s cubic-bezier(0.34, 1.45, 0.5, 1)" : "transform 0.2s ease-out",
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        title={t("dragMe")}
      >
        <div style={{ transform: `rotate(${dragging ? 0 : tilt}deg)`, transition: "transform 0.45s ease-out" }}>
          <div className="zf-enter">
            <div className={leaving ? "" : "zf-float"} style={{ filter: "drop-shadow(0 12px 16px rgba(0, 0, 0, 0.32))" }}>
              <div className="pointer-events-none">
                <Zefiro size={S} state={filling || step.mood === "happy" || leaving ? "happy" : step.mood === "thinking" ? "thinking" : "idle"} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
