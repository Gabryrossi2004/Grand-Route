"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BellRing, Check, CheckCircle2, Clock, CloudRain, Loader2, MapPinCheck, SearchX, Send, Wrench, X } from "lucide-react";
import { sendServiceAlert, setServiceDone, type AlertKind } from "@/lib/actions/orders";
import type { AgendaRow } from "@/lib/network/agenda";
import { addDays } from "@/lib/orders/shared";

const MINUTES = [5, 10, 15, 20, 30, 45, 60];

const CHOICES: { kind: AlertKind; label: string; hint: string; icon: typeof Clock; tone: string }[] = [
  { kind: "arrivato", label: "Sono sul posto", hint: "L'agenzia sa che sei arrivato.", icon: MapPinCheck, tone: "border-emerald-300 text-emerald-800" },
  { kind: "ritardo", label: "Sono in ritardo", hint: "Scegli di quanti minuti.", icon: Clock, tone: "border-amber-300 text-amber-900" },
  { kind: "non_si_trova", label: "Non trovo il cliente", hint: "Puoi aggiungere dove ti trovi.", icon: SearchX, tone: "border-orange-300 text-orange-900" },
  { kind: "maltempo", label: "Maltempo: propongo di rimandare", hint: "Anche il giorno prima del servizio.", icon: CloudRain, tone: "border-sky-300 text-sky-900" },
  { kind: "problema_mezzo", label: "Problema con il mezzo", hint: "Guasto, ritardo del mezzo…", icon: Wrench, tone: "border-red-300 text-red-800" },
  { kind: "problema", label: "Altro problema", hint: "Scrivi cosa è successo.", icon: AlertTriangle, tone: "border-red-300 text-red-800" },
];

// Il giorno del servizio: avvisi rapidi all'agenzia («sono in ritardo di 15 minuti») e «Servizio svolto».
// Si vedono solo al fornitore, per i servizi confermati e solo quando servono.
export default function ServiceActions({ row, today }: { row: Pick<AgendaRow, "id" | "role" | "status" | "phase" | "service_date" | "end_date" | "done">; today: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<AlertKind | null>(null);
  const [minutes, setMinutes] = useState(15);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (row.role !== "seller" || row.status !== "confermato" || row.phase === "fatturato") return null;
  const last = row.end_date ?? row.service_date;
  const inProgress = today >= row.service_date && today <= last;
  const canDone = last <= today;
  // l'avviso di maltempo si può mandare già il giorno prima, per decidere se rimandare
  const weatherWindow = !inProgress && today >= addDays(row.service_date, -1) && today <= last;
  if (!inProgress && !canDone && !weatherWindow) return null;
  const choices = inProgress ? CHOICES : CHOICES.filter((c) => c.kind === "maltempo");

  const needsNote = kind === "problema" || kind === "altro";
  const send = () =>
    start(async () => {
      if (!kind) return;
      setError(null);
      if (needsNote && note.trim().length < 3) return setError("Scrivi cosa è successo.");
      const r = await sendServiceAlert(row.id, kind, kind === "ritardo" ? minutes : undefined, note);
      if (!r.ok) return setError(r.error);
      setSent(r.text.replace(/^Avviso dal fornitore:\s*/, ""));
      setOpen(false);
      setKind(null);
      setNote("");
      router.refresh();
    });

  const done = (value: boolean) =>
    start(async () => {
      setError(null);
      const r = await setServiceDone(row.id, value);
      if (!r.ok) return setError(r.error);
      router.refresh();
    });

  const btn = "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition active:scale-[0.97] disabled:opacity-60 sm:flex-none";

  return (
    <div className="mt-3 border-t border-gr-sand pt-3 print:hidden">
      {sent && (
        <p className="mb-2 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
          <Check size={16} className="mt-0.5 shrink-0" aria-hidden /> Avviso inviato all&apos;agenzia: {sent}
        </p>
      )}
      {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {(inProgress || weatherWindow) && !open && (
          <button type="button" onClick={() => { setOpen(true); setSent(null); }} className={`${btn} border border-gr-accent-strong bg-gr-cream text-gr-primary hover:bg-[#f5ead0]`}>
            {weatherWindow ? <CloudRain size={16} aria-hidden /> : <BellRing size={16} aria-hidden />} {weatherWindow ? "Avvisa del maltempo" : "Avvisa l&apos;agenzia"}
          </button>
        )}
        {canDone && !row.done && (
          <button type="button" disabled={pending} onClick={() => done(true)} className={`${btn} bg-emerald-600 text-white hover:bg-emerald-700`}>
            {pending && !open ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CheckCircle2 size={16} aria-hidden />} Servizio svolto
          </button>
        )}
        {row.done && (
          <p className="flex min-h-11 flex-1 flex-wrap items-center gap-2 text-sm font-semibold text-emerald-700">
            <CheckCircle2 size={17} aria-hidden /> Hai confermato che il servizio è stato svolto
            <button type="button" disabled={pending} onClick={() => done(false)} className="text-xs font-medium text-slate-500 underline">Annulla</button>
          </p>
        )}
      </div>

      {open && (
        <div className="mt-3 rounded-xl border border-gr-line bg-white p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-gr-primary">Cosa vuoi comunicare all&apos;agenzia?</p>
            <button type="button" onClick={() => { setOpen(false); setKind(null); setError(null); }} aria-label="Chiudi" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {choices.map((c) => {
              const Icon = c.icon;
              const on = kind === c.kind;
              return (
                <button
                  key={c.kind}
                  type="button"
                  onClick={() => { setKind(c.kind); setError(null); }}
                  aria-pressed={on}
                  className={`flex min-h-12 items-center gap-2.5 rounded-xl border bg-white px-3 py-2 text-left text-sm font-semibold transition active:scale-[0.98] ${c.tone} ${on ? "bg-gr-cream ring-2 ring-gr-primary" : "hover:bg-slate-50"}`}
                >
                  <Icon size={18} className="shrink-0" aria-hidden />
                  <span className="min-w-0"><span className="block">{c.label}</span><span className="block text-xs font-normal text-slate-500">{c.hint}</span></span>
                </button>
              );
            })}
          </div>

          {kind === "ritardo" && (
            <div className="mt-3">
              <p className="mb-1.5 text-sm font-medium text-slate-700">Di quanti minuti?</p>
              <div className="flex flex-wrap gap-1.5">
                {MINUTES.map((m) => (
                  <button key={m} type="button" onClick={() => setMinutes(m)} aria-pressed={minutes === m} className={`min-h-10 min-w-12 rounded-lg px-3 text-sm font-semibold ${minutes === m ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>
                    {m}
                  </button>
                ))}
                <label className="flex items-center gap-1.5 text-sm text-slate-600">
                  altro:
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={600}
                    value={MINUTES.includes(minutes) ? "" : minutes}
                    onChange={(e) => setMinutes(Math.min(600, Math.max(1, Number(e.target.value) || 1)))}
                    className="h-10 w-20 rounded-lg border border-slate-300 px-2 text-sm"
                  />
                </label>
              </div>
            </div>
          )}

          {kind && (
            <div className="mt-3">
              <label htmlFor={`alert-note-${row.id}`} className="mb-1 block text-sm font-medium text-slate-700">
                {needsNote ? "Scrivi cosa è successo" : "Una nota (facoltativa)"}
              </label>
              <textarea
                id={`alert-note-${row.id}`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                rows={2}
                placeholder={kind === "non_si_trova" ? "Es. sono davanti al cancello nord" : kind === "ritardo" ? "Es. traffico sul raccordo" : ""}
                className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2 text-[15px] outline-none focus:border-gr-accent"
              />
              <button type="button" disabled={pending} onClick={send} className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white active:scale-[0.98] disabled:opacity-60 sm:w-auto">
                {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Send size={16} aria-hidden />} Invia avviso
              </button>
              <p className="mt-1.5 text-xs text-slate-500">L&apos;avviso arriva sul telefono dell&apos;agenzia e resta nella conversazione del servizio.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
