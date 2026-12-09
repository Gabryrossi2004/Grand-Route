"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";
import { requestQuote } from "@/app/client/(portal)/actions";

// Richiesta di preventivo «seria»: periodo, persone e spesa indicativa sono obbligatori, così l'agenzia riceve solo
// richieste di chi ha già in mente una partenza. Chi non ha ancora una data può salvare la meta tra i sogni (privati).
const WHEN = [
  { v: "entro 3 mesi", label: "Entro 3 mesi" },
  { v: "tra 3 e 6 mesi", label: "Tra 3 e 6 mesi" },
  { v: "tra 6 e 12 mesi", label: "Tra 6 e 12 mesi" },
  { v: "later", label: "Più avanti / non lo so ancora" },
] as const;
const BUDGET = ["fino a 1.500 €", "1.500 – 3.000 €", "3.000 – 5.000 €", "oltre 5.000 €"] as const;

export default function RequestQuoteButton({ title, size = "sm" }: { title: string; size?: "sm" | "lg" }) {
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
          <>
            Voglio partire!<span className="hidden sm:inline"> Chiedi un preventivo</span>
          </>
        ) : (
          "Chiedi un preventivo"
        )}
      </button>
    );

  const later = when === "later";
  const people_n = Number(people);
  const ready = !!when && !later && Number.isInteger(people_n) && people_n >= 1 && people_n <= 50 && !!budget;

  return (
    <div className="flex flex-col gap-2.5">
      <p className={`${text} text-slate-600`}>Tre informazioni, così la tua agenzia ti prepara una proposta che ha senso.</p>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">Quando vorresti partire?</span>
        <select value={when} onChange={(e) => setWhen(e.target.value)} className={field}>
          <option value="">Scegli…</option>
          {WHEN.map((w) => (
            <option key={w.v} value={w.v}>{w.label}</option>
          ))}
        </select>
      </label>
      {later && (
        <p className={`rounded-xl bg-gr-cream px-3 py-2 ${text} text-slate-700`}>
          Nessuna fretta: tieni la meta tra i tuoi sogni (il cuore) e torna qui quando hai un periodo in mente.
        </p>
      )}
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">In quanti siete?</span>
        <input type="number" inputMode="numeric" min={1} max={50} value={people} onChange={(e) => setPeople(e.target.value)} className={field} />
      </label>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">Spesa indicativa a persona</span>
        <select value={budget} onChange={(e) => setBudget(e.target.value)} className={field}>
          <option value="">Scegli…</option>
          {BUDGET.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>
      </label>
      <label className={text}>
        <span className="mb-1 block font-medium text-slate-700">Altro da dire (facoltativo)</span>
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
            if (r.ok) setResult("Richiesta inviata: la tua agenzia ti contatterà presto.");
            else setError(r.error ?? "Errore");
          })
        }
        className={`w-fit rounded-full bg-gr-primary font-semibold text-white disabled:opacity-50 ${big ? "px-5 py-2.5 text-base" : "px-3 py-1.5 text-xs"}`}
      >
        {pending ? "Invio…" : "Invia la richiesta"}
      </button>
    </div>
  );
}
