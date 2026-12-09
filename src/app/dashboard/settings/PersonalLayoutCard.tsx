"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, RotateCcw } from "lucide-react";
import { DEFAULT_MENU, MENU_ENTRIES, START_PAGES, type Density, type MenuKey } from "@/lib/personalLayout";
import { savePersonalLayout } from "./actions";

const DENSITIES: { id: Density; label: string; hint: string }[] = [
  { id: "normale", label: "Normale", hint: "Ariosa, come sempre" },
  { id: "compatta", label: "Compatta", hint: "Meno spazio vuoto, più righe per schermata" },
];

// Impostazioni → Il tuo gestionale: scelte personali di ciascuno (non cambiano nulla per i colleghi).
export default function PersonalLayoutCard({
  initialDensity,
  initialMenu,
  initialStart,
}: {
  initialDensity: Density;
  initialMenu: MenuKey[];
  initialStart: string;
}) {
  const [density, setDensity] = useState<Density>(initialDensity);
  const [menu, setMenu] = useState<MenuKey[]>(initialMenu);
  const [start, setStart] = useState(initialStart);
  const [saved, setSaved] = useState(`${initialDensity}|${initialMenu.join(",")}|${initialStart}`);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const ref = useRef<HTMLElement>(null);

  const key = `${density}|${menu.join(",")}|${start}`;
  const dirty = key !== saved;
  const savedDensity = saved.split("|")[0];

  // Anteprima immediata della vista compatta su tutta la pagina; se si esce senza salvare torna com'era
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>('[data-ui="agency"]');
    if (!root) return;
    if (density === "compatta") root.dataset.density = "compatta";
    else delete root.dataset.density;
    return () => {
      if (savedDensity === "compatta") root.dataset.density = "compatta";
      else delete root.dataset.density;
    };
  }, [density, savedDensity]);

  function move(index: number, by: -1 | 1) {
    setMessage(null);
    setMenu((prev) => {
      const next = [...prev];
      const to = index + by;
      if (to < 0 || to >= next.length) return prev;
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await savePersonalLayout(density, menu, start);
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else {
        setSaved(key);
        setMessage({ ok: true, text: "Salvato: vale solo per te." });
      }
    } catch {
      setMessage({ ok: false, text: "Non è stato possibile salvare. Riprova." });
    } finally {
      setSaving(false);
    }
  }

  const labelOf = (k: MenuKey) => MENU_ENTRIES.find((e) => e.key === k)?.label ?? k;

  return (
    <section ref={ref} id="il-tuo-gestionale" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">Il tuo gestionale</h2>
      <p className="mb-4 text-xs text-slate-500">
        Scelte solo tue: i colleghi non vedono cambiare nulla. Anche la dimensione e lo stile del carattere, più sotto, sono personali.
      </p>

      <fieldset disabled={saving}>
        <legend className="mb-2 block text-sm font-medium text-slate-700">Vista</legend>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {DENSITIES.map((d) => {
            const on = density === d.id;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setDensity(d.id);
                }}
                className={`relative rounded-lg border px-3 py-2.5 text-left transition ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span className="block pr-5 text-sm font-medium text-slate-800">{d.label}</span>
                <span className="block text-xs text-slate-500">{d.hint}</span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>

        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-700">Ordine del menu</p>
          {menu.join(",") !== DEFAULT_MENU.join(",") && (
            <button
              type="button"
              onClick={() => {
                setMessage(null);
                setMenu([...DEFAULT_MENU]);
              }}
              className="flex items-center gap-1 text-xs text-gr-muted-2 underline-offset-2 hover:underline"
            >
              <RotateCcw size={12} aria-hidden /> Ordine di sempre
            </button>
          )}
        </div>
        <p className="mb-2 text-xs text-slate-500">Metti in alto le voci che usi di più: nel menu compaiono da sinistra a destra. Account resta sempre in fondo.</p>
        <ol className="mb-5 divide-y divide-gr-line overflow-hidden rounded-lg border border-gr-line">
          {menu.map((k, i) => (
            <li key={k} className="flex items-center gap-3 bg-white px-3 py-2">
              <span className="w-5 text-right text-xs tabular-nums text-slate-400">{i + 1}</span>
              <span className="flex-1 text-sm text-slate-800">{labelOf(k)}</span>
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                aria-label={`Sposta ${labelOf(k)} più a sinistra`}
                className="rounded-md p-1.5 text-gr-primary hover:bg-gr-cream disabled:opacity-25"
              >
                <ArrowUp size={15} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === menu.length - 1}
                aria-label={`Sposta ${labelOf(k)} più a destra`}
                className="rounded-md p-1.5 text-gr-primary hover:bg-gr-cream disabled:opacity-25"
              >
                <ArrowDown size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ol>

        <label htmlFor="ui_start" className="mb-1 block text-sm font-medium text-slate-700">
          Pagina di partenza
        </label>
        <p className="mb-2 text-xs text-slate-500">La pagina che si apre quando accedi a Grand Route.</p>
        <select
          id="ui_start"
          value={start}
          onChange={(e) => {
            setMessage(null);
            setStart(e.target.value);
          }}
          className="mb-5 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent sm:w-80"
        >
          {START_PAGES.map((p) => (
            <option key={p.href} value={p.href}>
              {p.label}
            </option>
          ))}
        </select>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving}
          className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-gr-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Salvataggio…" : "Salva le mie scelte"}
        </button>
        {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</span>}
        {!message && density === "compatta" && savedDensity !== "compatta" && (
          <span className="text-xs text-gr-muted-2">Stai vedendo l&apos;anteprima della vista compatta: salva per tenerla.</span>
        )}
      </div>
    </section>
  );
}
