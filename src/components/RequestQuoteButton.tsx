"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { requestQuote } from "@/app/client/(portal)/actions";
import { useTexts } from "@/components/I18nProvider";
import { REQUEST_QUOTE_TEXTS } from "@/components/nextTrip.texts";

// Richiesta di preventivo «seria»: periodo, persone e spesa indicativa sono obbligatori, così l'agenzia riceve solo
// richieste di chi ha già in mente una partenza. Chi non ha ancora una data può salvare la meta tra i sogni (privati).
// «v» è il testo che legge l'agenzia (in italiano), «key» quello che vede il cliente nella sua lingua.
const WHEN = [
  { v: "entro 3 mesi", key: "when3" },
  { v: "tra 3 e 6 mesi", key: "when6" },
  { v: "tra 6 e 12 mesi", key: "when12" },
  { v: "later", key: "whenLater" },
] as const;
const BUDGET = [
  { v: "fino a 1.500 €", key: "budget1" },
  { v: "1.500 – 3.000 €", key: "budget2" },
  { v: "3.000 – 5.000 €", key: "budget3" },
  { v: "oltre 5.000 €", key: "budget4" },
] as const;

export default function RequestQuoteButton({ title, size = "sm" }: { title: string; size?: "sm" | "lg" }) {
  const t = useTexts(REQUEST_QUOTE_TEXTS);
  const big = size === "lg";
  const [open, setOpen] = useState(false);
  const [when, setWhen] = useState("");
  const [people, setPeople] = useState("");
  const [budget, setBudget] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const text = big ? "text-base" : "text-xs";
  const field = `w-full rounded-xl border border-gr-line bg-white px-3 py-2 outline-none focus:border-gr-accent-strong ${text}`;

  if (result) return <p className={`${text} text-emerald-700`}>{result}</p>;
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center gap-1.5 rounded-full bg-gr-primary font-semibold text-white hover:bg-gr-primary-dark ${big ? "px-5 py-3 text-base shadow-lg shadow-gr-primary/20" : "px-3 py-1.5 text-xs"}`}
      >
        <Send size={big ? 17 : 13} /> {big ? (
          <span>
            {t("go")}<span className="hidden sm:inline"> {t("ask")}</span>
          </span>
        ) : (
          t("ask")
        )}
      </button>
    );

  const later = when === "later";
  const people_n = Number(people);
  const ready = !!when && !later && Number.isInteger(people_n) && people_n >= 1 && people_n <= 50 && !!budget;

  return (
    <div className="flex flex-col gap-2.5">
      <p className={`${text} text-slate-600`}>{t("intro")}</p>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">{t("when")}</span>
        <select value={when} onChange={(e) => setWhen(e.target.value)} className={field}>
          <option value="">{t("choose")}</option>
          {WHEN.map((w) => (
            <option key={w.v} value={w.v}>{t(w.key)}</option>
          ))}
        </select>
      </label>
      {later && (
        <p className={`rounded-xl bg-gr-cream px-3 py-2 ${text} text-slate-700`}>
          {t("noRush")}
        </p>
      )}
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">{t("people")}</span>
        <input type="number" inputMode="numeric" min={1} max={50} value={people} onChange={(e) => setPeople(e.target.value)} className={field} />
      </label>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">{t("budget")}</span>
        <select value={budget} onChange={(e) => setBudget(e.target.value)} className={field}>
          <option value="">{t("choose")}</option>
          {BUDGET.map((b) => (
            <option key={b.v} value={b.v}>{t(b.key)}</option>
          ))}
        </select>
      </label>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">{t("other")}</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={400} className={field} />
      </label>
      {error && <p className={`rounded-lg bg-red-50 px-3 py-2 ${text} text-red-700`}>{error}</p>}
      <button
        type="button"
        disabled={pending || !ready}
        onClick={() =>
          start(async () => {
            setError(null);
            const message = `Partenza: ${when}. Persone: ${people_n}. Spesa indicativa a persona: ${budget}.${note.trim() ? ` ${note.trim()}` : ""}`;
            const r = await requestQuote(title, message);
            if (r.ok) setResult(t("sent"));
            else setError(r.error ?? t("error"));
          })
        }
        className={`w-fit rounded-full bg-gr-primary font-semibold text-white disabled:opacity-50 ${big ? "px-5 py-2.5 text-base" : "px-3 py-1.5 text-xs"}`}
      >
        {pending ? t("sending") : t("send")}
      </button>
    </div>
  );
}
