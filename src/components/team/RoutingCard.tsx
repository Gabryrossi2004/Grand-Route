"use client";

import { useState, useTransition } from "react";
import { Route } from "lucide-react";
import { saveRouting, type RoutingInput } from "@/app/dashboard/interni/actions";
import { DEPARTMENTS } from "@/lib/mail/shared";

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Smistamento: dove vanno riconferme, richieste di servizio, fatture e messaggi generali (solo titolari)
export default function RoutingCard({ initial, people }: { initial: RoutingInput; people: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [mode, setMode] = useState(initial.mode);
  const [person, setPerson] = useState(initial.person);
  const [copy, setCopy] = useState(initial.copy);
  const [orders, setOrders] = useState(initial.orders);
  const [invoices, setInvoices] = useState(initial.invoices);
  const [general, setGeneral] = useState(initial.general);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const targetOptions = (
    <>
      <option value="general">Posta generale (la vedono i titolari)</option>
      <optgroup label="Un reparto">
        {DEPARTMENTS.map((d) => (
          <option key={d.id} value={`dept:${d.id}`}>
            Reparto {d.label}
          </option>
        ))}
      </optgroup>
      <optgroup label="Una persona">
        {people.map((p) => (
          <option key={p.id} value={`person:${p.id}`}>
            {p.name}
          </option>
        ))}
      </optgroup>
    </>
  );

  const save = () =>
    start(async () => {
      setMsg(null);
      const r = await saveRouting({ mode, person, copy, orders, invoices, general });
      setMsg("error" in r ? { kind: "err", text: r.error } : { kind: "ok", text: "Smistamento salvato." });
    });

  return (
    <section id="smistamento" className="rounded-2xl border border-gr-line bg-white p-5 shadow-sm">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-medium text-gr-primary">
        <Route size={18} aria-hidden /> Smistamento
      </h2>
      <p className="mb-4 border-b border-gr-line pb-3 text-sm text-slate-600">
        Chi riceve cosa quando qualcuno scrive all&apos;agenzia. Se la persona scelta è in ferie, arriva al suo sostituto; se non c&apos;è nessuno, ai titolari.
      </p>

      <div className="flex flex-col gap-5">
        <fieldset className="rounded-xl bg-gr-cream p-4">
          <legend className="px-1 text-sm font-semibold text-slate-900">Riconferme dei fornitori — chi le riceve</legend>
          <div className="mt-2 flex flex-col gap-2 text-sm text-slate-700">
            <label className="flex items-start gap-2">
              <input type="radio" name="reconfirm" checked={mode === "own"} onChange={() => setMode("own")} className="mt-0.5 h-4 w-4 accent-gr-primary" />
              <span>Ognuno riceve quelle delle proprie pratiche (chi segue il viaggio)</span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" name="reconfirm" checked={mode === "person"} onChange={() => setMode("person")} className="mt-0.5 h-4 w-4 accent-gr-primary" />
              <span>Una persona riceve tutte le riconferme (l&apos;addetto)</span>
            </label>
          </div>
          <label className="mt-3 block text-sm">
            <span className="mb-1 block font-medium text-slate-700">{mode === "person" ? "Chi è l'addetto" : "Addetto di ripiego, per le pratiche senza responsabile"}</span>
            <select value={person} onChange={(e) => setPerson(e.target.value)} className={field}>
              <option value="">{mode === "person" ? "Scegli…" : "Nessuno: vanno ai titolari"}</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={copy} onChange={(e) => setCopy(e.target.checked)} disabled={!person} className="mt-0.5 h-4 w-4 accent-gr-primary" />
            <span>
              {mode === "person" ? "…e in copia a chi segue la pratica" : "…e in copia all'addetto"}
              {!person && <span className="block text-xs text-slate-500">Scegli prima l&apos;addetto.</span>}
            </span>
          </label>
          <p className="mt-2 text-xs text-slate-500">Vale per le email della sera prima e per le bozze che il fornitore invia a mano (in quel caso la stessa email va a tutte le persone interessate).</p>
        </fieldset>

        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">Nuove richieste di servizio</span>
          <select value={orders} onChange={(e) => setOrders(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">Di base le riceve chi segue il viaggio; questa scelta vale per quelle senza un responsabile.</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">Fatture e pagamenti</span>
          <select value={invoices} onChange={(e) => setInvoices(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">Gli avvisi di una fattura nuova arrivano a chi scegli qui (di base, il reparto Contabilità).</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-900">Messaggi generali</span>
          <select value={general} onChange={(e) => setGeneral(e.target.value)} className={field}>
            {targetOptions}
          </select>
          <span className="mt-1 block text-xs text-slate-500">Quando un partner scrive all&apos;agenzia senza scegliere una persona o un reparto.</span>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={pending || (mode === "person" && !person)} className="rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
          Salva lo Smistamento
        </button>
        {msg && <span className={`text-sm ${msg.kind === "ok" ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
      </div>
    </section>
  );
}
