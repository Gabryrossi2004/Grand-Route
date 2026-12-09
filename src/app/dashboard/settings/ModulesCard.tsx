"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import ItineraryModePicker from "@/components/ItineraryModePicker";
import type { ItineraryMode } from "@/lib/itineraryMode";
import { MODULES, PRESETS, type ModuleId } from "@/lib/modules";
import { saveModules } from "./actions";

// Impostazioni → Funzioni del gestionale: l'agenzia sceglie cosa usare (al primo accesso è tutto acceso).
// Le scelte rapide «Agenzia di viaggi» / «Tour operator» segnano le caselle; si salva con il pulsante.
export default function ModulesCard({
  initialOff,
  initialItinerary,
  canEdit,
  suggested,
}: {
  initialOff: ModuleId[];
  initialItinerary: ItineraryMode;
  canEdit: boolean;
  // la scelta rapida che corrisponde al tipo di attività indicato alla registrazione
  suggested: "agenzia" | "tour_operator" | null;
}) {
  const [off, setOff] = useState<Set<ModuleId>>(new Set(initialOff));
  const [itinerary, setItinerary] = useState<ItineraryMode>(initialItinerary);
  const [saved, setSaved] = useState({ off: [...initialOff].sort().join(","), itinerary: initialItinerary });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const offKey = [...off].sort().join(",");
  const dirty = offKey !== saved.off || itinerary !== saved.itinerary;
  const activePreset = PRESETS.find((p) => [...p.off].sort().join(",") === offKey && p.itinerary === itinerary)?.id ?? null;

  function toggle(id: ModuleId, on: boolean) {
    setMessage(null);
    setOff((prev) => {
      const next = new Set(prev);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await saveModules([...off], itinerary);
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else {
        setSaved({ off: offKey, itinerary });
        setMessage({ ok: true, text: "Salvato: il menu è aggiornato per tutto il team." });
      }
    } catch {
      setMessage({ ok: false, text: "Non è stato possibile salvare. Riprova." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="funzioni" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">Funzioni del gestionale</h2>
      <p className="mb-4 text-xs text-slate-500">
        Scegli cosa usa la tua attività. Le funzioni spente spariscono dal menu, dalla Home e dal giro guidato: i dati restano e puoi riaccenderle
        quando vuoi. La scelta vale per tutto il team.
      </p>

      {!canEdit && (
        <p className="mb-4 rounded-lg bg-gr-cream px-3 py-2 text-sm text-gr-muted-2">Le funzioni le sceglie un titolare dell&apos;agenzia.</p>
      )}

      <fieldset disabled={!canEdit || saving} className="disabled:opacity-80">
        <legend className="mb-2 block text-sm font-medium text-slate-700">Scelta rapida</legend>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {PRESETS.map((p) => {
            const on = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setOff(new Set(p.off));
                  setItinerary(p.itinerary);
                  setMessage(null);
                }}
                className={`relative min-w-0 rounded-lg border p-3 text-left transition ${
                  on ? "border-gr-primary bg-gr-primary/5 ring-1 ring-gr-primary" : "border-slate-300 bg-white hover:border-gr-accent"
                }`}
              >
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pr-5 text-sm font-semibold text-slate-800">
                  {p.label}
                  {suggested === p.id && (
                    <span className="whitespace-nowrap rounded-full bg-gr-sand px-2 py-0.5 text-[11px] font-semibold text-gr-muted-2">Il tuo profilo</span>
                  )}
                  {on && <Check size={15} className="absolute right-3 top-3 text-gr-primary" aria-hidden />}
                </span>
                <span className="mt-1 block text-xs text-slate-500">{p.description}</span>
              </button>
            );
          })}
        </div>

        <p className="mb-1 block text-sm font-medium text-slate-700">Le funzioni, una per una</p>
        <p className="mb-2 text-xs text-slate-500">Sempre presenti: Home, Viaggi, Clienti, Messaggi dei clienti e Impostazioni.</p>
        <ul className="mb-5 divide-y divide-[#efe6d4] rounded-lg border border-[#efe6d4]">
          {MODULES.map((m) => {
            const on = !off.has(m.id);
            return (
              <li key={m.id}>
                <label className="flex cursor-pointer items-start gap-3 px-3 py-3">
                  <input type="checkbox" className="mt-1" checked={on} onChange={(e) => toggle(m.id, e.target.checked)} />
                  <span className="min-w-0">
                    <span className={`block text-sm font-medium ${on ? "text-slate-800" : "text-slate-500"}`}>{m.label}</span>
                    <span className="block text-xs text-slate-500">{m.description}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        <ItineraryModePicker
          id="itinerary_default"
          legend="Itinerari dei viaggi nuovi"
          value={itinerary}
          onChange={(v) => {
            setItinerary(v);
            setMessage(null);
          }}
        />
        <p className="mt-1 text-xs text-slate-500">È solo il punto di partenza: in ogni viaggio nuovo puoi scegliere l&apos;altro modo.</p>
      </fieldset>

      {canEdit && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="rounded-full bg-gr-primary px-5 py-2 text-sm font-medium text-white transition hover:bg-gr-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Salvo…" : "Salva le funzioni"}
          </button>
          {message && <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</p>}
        </div>
      )}
    </section>
  );
}
