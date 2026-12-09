"use client";

import { useState, useTransition } from "react";
import { Crown, Palmtree, Phone } from "lucide-react";
import { saveAway, saveInterno } from "@/app/dashboard/interni/actions";
import { DEPARTMENTS } from "@/lib/mail/shared";

export type InternoData = {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
  isFounder: boolean;
  isSelf: boolean;
  canEdit: boolean;
  defaultDepartment: string; // quello che deriva dal ruolo
  jobTitle: string;
  department: string; // vuoto = quello del ruolo
  extension: string;
  visible: boolean;
  awayFrom: string;
  awayUntil: string;
  substitute: string;
};

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand disabled:bg-slate-50 disabled:text-slate-500";

// Il «biglietto da visita» interno di una persona del team: ruolo, reparto, numero breve, contattabile dai partner, ferie
export default function InternoCard({ person, colleagues }: { person: InternoData; colleagues: { id: string; name: string }[] }) {
  const [pending, start] = useTransition();
  const [jobTitle, setJobTitle] = useState(person.jobTitle);
  const [department, setDepartment] = useState(person.department);
  const [extension, setExtension] = useState(person.extension);
  const [visible, setVisible] = useState(person.visible);
  const [from, setFrom] = useState(person.awayFrom);
  const [until, setUntil] = useState(person.awayUntil);
  const [substitute, setSubstitute] = useState(person.substitute);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const others = colleagues.filter((c) => c.id !== person.id);
  const deptLabel = (id: string) => DEPARTMENTS.find((d) => d.id === id)?.label ?? id;

  const saveCard = () =>
    start(async () => {
      setMsg(null);
      const r = await saveInterno(person.id, { jobTitle, department, extension, visible });
      setMsg("error" in r ? { kind: "err", text: r.error } : { kind: "ok", text: "Salvato." });
    });
  const saveHoliday = (clear: boolean) =>
    start(async () => {
      setMsg(null);
      const r = await saveAway(person.id, clear ? { from: "", until: "", substitute: "" } : { from, until, substitute });
      if ("error" in r) return setMsg({ kind: "err", text: r.error });
      if (clear) {
        setFrom("");
        setUntil("");
        setSubstitute("");
      }
      setMsg({ kind: "ok", text: clear ? "Ferie tolte." : "Ferie salvate: in quei giorni i messaggi vanno al sostituto." });
    });

  return (
    <li className="rounded-2xl border border-gr-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-900">
            {person.name} {person.isSelf && <span className="font-normal text-slate-500">(tu)</span>}
          </p>
          <p className="truncate text-xs text-slate-500">{person.email}</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-gr-cream px-3 py-1 text-xs font-semibold text-gr-accent-deep">
          {person.isFounder && <Crown size={13} aria-hidden />} {person.roleLabel}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Ruolo in agenzia</span>
          <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} maxLength={80} disabled={!person.canEdit} placeholder="es. Responsabile booking" className={field} />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-slate-700">Reparto</span>
          <select value={department} onChange={(e) => setDepartment(e.target.value)} disabled={!person.canEdit} className={field}>
            <option value="">{deptLabel(person.defaultDepartment)} (dal ruolo)</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 flex items-center gap-1.5 font-medium text-slate-700">
            <Phone size={13} aria-hidden /> Interno
          </span>
          <input value={extension} onChange={(e) => setExtension(e.target.value)} maxLength={12} disabled={!person.canEdit} placeholder="es. 21" className={field} />
        </label>
        <label className="flex items-start gap-2 self-end rounded-lg bg-gr-cream px-3 py-2 text-sm text-slate-700">
          <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} disabled={!person.canEdit} className="mt-0.5 h-4 w-4 accent-gr-primary" />
          <span>
            <strong className="text-slate-900">Contattabile dai partner.</strong> Il partner può scegliere questa persona scrivendo all&apos;agenzia.
          </span>
        </label>
      </div>
      {person.canEdit && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={saveCard} disabled={pending} className="rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
            Salva
          </button>
          {msg && <span className={`text-sm ${msg.kind === "ok" ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</span>}
        </div>
      )}

      <div className="mt-5 border-t border-gr-sand-2 pt-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-gr-primary">
          <Palmtree size={15} aria-hidden /> Ferie e sostituto
        </p>
        <p className="mt-1 text-xs text-slate-500">Nei giorni indicati le conversazioni nuove e gli avvisi vanno al sostituto, che vede anche quelle già aperte di chi sostituisce.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Dal</span>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} disabled={!person.canEdit} className={field} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Al</span>
            <input type="date" value={until} min={from || undefined} onChange={(e) => setUntil(e.target.value)} disabled={!person.canEdit} className={field} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-slate-700">Sostituto</span>
            <select value={substitute} onChange={(e) => setSubstitute(e.target.value)} disabled={!person.canEdit} className={field}>
              <option value="">Scegli…</option>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {person.canEdit && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => saveHoliday(false)} disabled={pending || !from || !until || !substitute} className="rounded-full border border-gr-line bg-white px-4 py-1.5 text-sm font-medium text-gr-primary hover:border-gr-accent-strong disabled:opacity-50">
              Salva le ferie
            </button>
            {(person.awayFrom || from) && (
              <button type="button" onClick={() => saveHoliday(true)} disabled={pending} className="rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 underline disabled:opacity-50">
                Togli le ferie
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
