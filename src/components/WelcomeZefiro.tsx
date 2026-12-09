"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Pointer, Sparkles, X } from "lucide-react";
import Zefiro from "@/components/Zefiro";
import { markOnboardingSeen } from "@/lib/actions/onboarding";
import { progressOf, type OnboardingStep } from "@/lib/onboarding";

export type WelcomeLabels = {
  hello: string; // saluto (già con il nome)
  intro: string; // «Sono Zefiro…»
  explain: string; // spiega il pulsante
  cta: string; // testo del pulsante
  listDone: string; // dopo il clic sul pulsante
  listAgain: string; // lista riaperta dal menu
  skip: string;
  close: string;
};

export const defaultWelcomeLabels = (name?: string): WelcomeLabels => ({
  hello: name ? `Ciao ${name}!` : "Ciao!",
  intro: "Sono Zefiro, il tuo assistente di viaggio.",
  explain: "Premi il pulsante: ti faccio vedere i primi passi uno alla volta, e li spunto io appena li hai fatti.",
  cta: "Per iniziare",
  listDone: "Da qui si parte. Tocca un passo e ti porto nel posto giusto.",
  listAgain: "Ecco i tuoi primi passi. Tocca un passo per andarci.",
  skip: "Più tardi",
  close: "Chiudi",
});

export const englishWelcomeLabels = (name?: string): WelcomeLabels => ({
  hello: name ? `Hi ${name}!` : "Hi!",
  intro: "I’m Zefiro, your assistant.",
  explain: "Press the button: I’ll show you the first steps one at a time, and tick them off as soon as you’ve done them.",
  cta: "Get started",
  listDone: "This is where you start. Tap a step and I’ll take you to the right place.",
  listAgain: "Here are your first steps. Tap one to go there.",
  skip: "Later",
  close: "Close",
});

// Scrive il testo lettera per lettera, come se Zefiro stesse parlando (subito intero se si preferiscono meno animazioni)
function Typed({ text, speed = 26 }: { text: string; speed?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setN((v) => (reduced ? text.length : Math.min(v + 1, text.length)));
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{text.slice(0, n)}</span>
    </>
  );
}

// Primo accesso: Zefiro entra con un'animazione, si presenta e indica il pulsante «Per iniziare», che apre la lista dei primi passi.
// Compare una volta sola; la lista si riapre quando si vuole (reopen = apri direttamente la lista).
export default function WelcomeZefiro({
  steps,
  name,
  reopen = false,
  labels,
}: {
  steps: OnboardingStep[];
  name?: string;
  reopen?: boolean;
  labels?: Partial<WelcomeLabels>;
}) {
  const L = { ...defaultWelcomeLabels(name), ...labels };
  const [phase, setPhase] = useState<"hello" | "point" | "list">(reopen ? "list" : "hello");
  const [closed, setClosed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // il riquadro si disegna sopra a tutta la pagina (fuori dal suo contenitore): serve il browser
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- si sa solo nel browser, dopo il primo disegno
    setMounted(true);
  }, []);

  // dal saluto si passa da soli al pulsante
  useEffect(() => {
    if (phase !== "hello") return;
    const id = setTimeout(() => setPhase("point"), 3600);
    return () => clearTimeout(id);
  }, [phase]);

  const finish = () => {
    setClosed(true);
    void markOnboardingSeen();
    if (reopen) router.replace(pathname);
  };

  // Esc = «più tardi»; la pagina sotto non scorre mentre Zefiro parla
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && finish();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (closed || !mounted) return null;
  const { done, total } = progressOf(steps);
  const pct = total ? Math.round((done / total) * 100) : 0;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={L.cta}
      className="modal-backdrop fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto overscroll-contain bg-gr-primary-dark/70 px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="my-auto flex w-full max-w-md flex-col items-center">
        <div className="zf-enter">
          <div className="zf-float">
            <Zefiro size={phase === "list" ? 72 : 112} state={phase === "hello" ? "happy" : "idle"} />
          </div>
        </div>

        <div
          key={phase}
          className="zf-bubble relative mt-3 w-full rounded-3xl bg-gr-paper-2 p-4 text-center sm:p-5 shadow-2xl ring-1 ring-gr-accent/60"
          onClick={() => phase === "hello" && setPhase("point")}
        >
          <span aria-hidden className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-gr-paper-2" />

          {phase === "hello" && (
            <p className="min-h-16 text-base font-medium leading-snug text-gr-primary sm:text-lg">
              <Typed text={`${L.hello} ${L.intro}`} />
            </p>
          )}

          {phase === "point" && (
            <>
              <p className="text-base leading-snug text-gr-primary">
                <Typed text={L.explain} speed={16} />
              </p>
              <div className="relative mb-9 mt-5 flex justify-center">
                <button
                  type="button"
                  autoFocus
                  onClick={() => {
                    void markOnboardingSeen();
                    setPhase("list");
                  }}
                  className="zf-ring relative inline-flex items-center gap-2.5 rounded-full bg-gr-primary px-7 py-3.5 text-base font-semibold sm:px-8 sm:py-4 sm:text-lg text-gr-paper-2 shadow-lg transition hover:scale-105 hover:bg-gr-primary-dark"
                >
                  <Sparkles size={22} className="text-gr-accent" aria-hidden /> {L.cta}
                </button>
                <Pointer aria-hidden size={40} className="zf-point pointer-events-none absolute -bottom-10 right-[18%] fill-white text-gr-primary drop-shadow" />
              </div>
            </>
          )}

          {phase === "list" && (
            <div className="text-left">
              <p className="text-center text-[15px] leading-snug text-gr-primary sm:text-base">{reopen ? L.listAgain : L.listDone}</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gr-line" role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
                  <div className="h-full rounded-full bg-gr-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-gr-primary">{done}/{total}</span>
              </div>
              <ul className="mt-2 flex flex-col">
                {steps.map((s) => (
                  <li key={s.key}>
                    <Link href={s.href} className={`flex items-start gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-gr-cream ${s.done ? "opacity-70" : ""}`}>
                      {s.done === null ? (
                        <ArrowRight size={18} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden />
                      ) : s.done ? (
                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
                      ) : (
                        <Circle size={18} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden />
                      )}
                      <span className="min-w-0">
                        <span className={`block text-[15px] font-semibold leading-tight text-gr-primary sm:text-sm ${s.done ? "line-through decoration-gr-primary/30" : ""}`}>{s.label}</span>
                        <span className="block text-xs leading-snug text-slate-500">{s.hint}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={finish} className="mt-3 w-full rounded-full bg-gr-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-gr-primary-dark">
                {L.close}
              </button>
            </div>
          )}
        </div>

        {phase !== "list" && (
          <button type="button" onClick={finish} className="mt-4 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-[#f2e9d8] transition hover:bg-white/10">
            <X size={14} aria-hidden /> {L.skip}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
