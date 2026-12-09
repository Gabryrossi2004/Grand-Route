"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, MessageCircleQuestion, Send, ThumbsUp, Users } from "lucide-react";
import { askHelp, helpFeedback, sendIdea } from "@/lib/actions/help";

// Mini riquadro «Hai un dubbio? Chiedi a Zefiro»: Zefiro risponde; se non sa, la domanda passa al team di Grand Route.
// mode «idea»: un suggerimento o qualcosa che manca, va dritto al team.
export default function HelpAsk({
  context,
  mode = "question",
  collapsed = true,
  label,
  autoFocus = false,
  onBusyChange,
  onOpen,
}: {
  context?: string;
  mode?: "question" | "idea";
  collapsed?: boolean;
  label?: string;
  autoFocus?: boolean;
  onBusyChange?: (busy: boolean) => void;
  // chi contiene il riquadro può fare spazio quando si apre (es. il fumetto del giro)
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(!collapsed);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [res, setRes] = useState<{ id: string; answer: string | null; forwarded: boolean } | null>(null);
  const [voted, setVoted] = useState<"si" | "no" | null>(null);
  const [ideaSent, setIdeaSent] = useState(false);

  const setB = (b: boolean) => {
    setBusy(b);
    onBusyChange?.(b);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || text.trim().length < 3) return;
    setB(true);
    setError("");
    const page = window.location.pathname;
    if (mode === "idea") {
      const r = await sendIdea({ text, page, context });
      setB(false);
      if (!r.ok) return setError(r.error);
      setIdeaSent(true);
      setText("");
      return;
    }
    const r = await askHelp({ question: text, page, context });
    setB(false);
    if (!r.ok) return setError(r.error);
    setRes({ id: r.id, answer: r.answer, forwarded: r.forwarded });
    setVoted(null);
  }

  async function vote(helpful: boolean) {
    if (!res || voted) return;
    setVoted(helpful ? "si" : "no");
    await helpFeedback(res.id, helpful);
  }

  function again() {
    setRes(null);
    setText("");
    setVoted(null);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          onOpen?.();
        }}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-gr-muted underline decoration-gr-accent decoration-dotted underline-offset-4 transition hover:text-gr-primary"
      >
        <MessageCircleQuestion size={15} aria-hidden /> {label ?? (mode === "idea" ? "Hai un'idea o manca qualcosa?" : "Hai un dubbio? Chiedi a Zefiro")}
      </button>
    );
  }

  if (mode === "idea" && ideaSent) {
    return (
      <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] leading-snug text-emerald-800">
        <Check size={15} className="mt-0.5 shrink-0" aria-hidden /> Grazie! L&apos;idea è arrivata al team di Grand Route: ci aiuta a capire cosa migliorare.
      </p>
    );
  }

  return (
    <div className="rounded-2xl border border-gr-line bg-white/80 p-3">
      {!res ? (
        <form onSubmit={submit}>
          <label htmlFor={`help-${context ?? "q"}`} className="mb-1.5 block text-[13px] font-medium text-gr-primary">
            {mode === "idea" ? "Cosa vorresti trovare, o cosa miglioreresti?" : "Cosa vuoi sapere?"}
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id={`help-${context ?? "q"}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  (e.currentTarget.form as HTMLFormElement | null)?.requestSubmit();
                }
              }}
              rows={2}
              maxLength={800}
              autoFocus={autoFocus}
              placeholder={mode === "idea" ? "Es. mi servirebbe esportare i clienti in Excel" : "Es. come mando il viaggio a due clienti?"}
              className="min-h-[44px] w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-[14px] outline-none focus:border-gr-accent"
            />
            <button
              type="submit"
              disabled={busy || text.trim().length < 3}
              aria-label={mode === "idea" ? "Invia l'idea" : "Chiedi"}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gr-primary text-white transition hover:bg-gr-primary-dark disabled:opacity-50"
            >
              {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <Send size={17} aria-hidden />}
            </button>
          </div>
          {busy && mode === "question" && <p className="mt-1.5 text-xs text-slate-500">Zefiro ci pensa…</p>}
          {error && <p className="mt-1.5 text-xs text-[#b0413e]">{error}</p>}
          {mode === "question" && !busy && (
            <p className="mt-1.5 text-[11px] leading-snug text-slate-500">Se Zefiro non lo sa, la domanda arriva al team di Grand Route e ti rispondiamo noi.</p>
          )}
        </form>
      ) : (
        <div className="text-[14px] leading-snug text-slate-700">
          <p className="mb-1 text-xs font-medium text-slate-500">«{text}»</p>
          {res.answer && <p className="whitespace-pre-line">{res.answer}</p>}
          {res.forwarded || voted === "no" ? (
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-gr-cream px-3 py-2 text-[13px]">
              <Users size={15} className="mt-0.5 shrink-0 text-gr-muted" aria-hidden />
              <span>
                {res.forwarded && !res.answer ? "Questa non la so con certezza: " : ""}ho girato la domanda al team di Grand Route. Ti risponderanno presto: trovi la risposta in{" "}
                <Link href="/dashboard/domande" className="font-semibold underline">
                  Account → Le mie domande
                </Link>{" "}
                e ti arriva un avviso.
              </span>
            </p>
          ) : voted === "si" ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check size={14} aria-hidden /> Grazie!
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => vote(true)} className="inline-flex items-center gap-1.5 rounded-full border border-gr-line px-3 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream">
                <ThumbsUp size={13} aria-hidden /> Mi è stato utile
              </button>
              <button type="button" onClick={() => vote(false)} className="inline-flex items-center gap-1.5 rounded-full border border-gr-line px-3 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream">
                <Users size={13} aria-hidden /> Non basta: chiedi al team
              </button>
            </div>
          )}
          <button type="button" onClick={again} className="mt-2 text-xs font-medium text-gr-muted underline underline-offset-2 hover:text-gr-primary">
            Fai un&apos;altra domanda
          </button>
        </div>
      )}
    </div>
  );
}
