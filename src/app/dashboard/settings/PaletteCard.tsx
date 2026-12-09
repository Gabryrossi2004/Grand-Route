"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { BACKGROUNDS, PALETTES, basePrimary, isHex, paletteVars, type BackgroundId, type PaletteId } from "@/lib/palettes";
import { savePalette } from "./actions";

// Impostazioni → Colori del gestionale: un tema (colore principale + accento) e uno sfondo.
// L'anteprima qui sotto cambia subito; il gestionale cambia per tutto il team quando si salva.
export default function PaletteCard({
  initialPalette,
  initialBackground,
  brandColor,
  canEdit,
}: {
  initialPalette: PaletteId;
  initialBackground: BackgroundId;
  brandColor: string | null;
  canEdit: boolean;
}) {
  const [palette, setPalette] = useState<PaletteId>(initialPalette);
  const [background, setBackground] = useState<BackgroundId>(initialBackground);
  const [saved, setSaved] = useState(`${initialPalette}|${initialBackground}`);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const dirty = `${palette}|${background}` !== saved;
  const preview = useMemo(() => paletteVars({ palette, background }, brandColor), [palette, background, brandColor]);
  const hasBrand = isHex(brandColor);
  const options = [
    ...PALETTES,
    { id: "agenzia" as const, label: "Come il colore del brand", primary: basePrimary({ palette: "agenzia", background }, brandColor), accent: "#cda876" },
  ];

  async function save() {
    setSaving(true);
    setMessage(null);
    try {
      const result = await savePalette(palette, background);
      if ("error" in result) setMessage({ ok: false, text: result.error });
      else {
        setSaved(`${palette}|${background}`);
        setMessage({ ok: true, text: "Salvato: i nuovi colori valgono per tutto il team." });
      }
    } catch {
      setMessage({ ok: false, text: "Non è stato possibile salvare. Riprova." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section id="colori" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">Colori del gestionale</h2>
      <p className="mb-4 text-xs text-slate-500">
        Scegli i colori che vedete tu e il tuo team nel gestionale. Le pagine che ricevono i clienti restano con il logo e il colore della tua agenzia,
        come sempre.
      </p>

      {!canEdit && (
        <p className="mb-4 rounded-lg bg-gr-cream px-3 py-2 text-sm text-gr-muted-2">I colori li sceglie un titolare dell&apos;agenzia.</p>
      )}

      <fieldset disabled={!canEdit || saving} className="disabled:opacity-80">
        <legend className="mb-2 block text-sm font-medium text-slate-700">Tema</legend>
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {options.map((p) => {
            const on = palette === p.id;
            const unavailable = p.id === "agenzia" && !hasBrand;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                disabled={unavailable}
                title={unavailable ? "Scegli prima il «Colore del brand» più sotto in questa pagina" : undefined}
                onClick={() => {
                  setMessage(null);
                  setPalette(p.id);
                }}
                className={`relative flex flex-col items-start gap-1.5 rounded-lg border px-3 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span className="flex shrink-0 -space-x-1.5" aria-hidden>
                  <span className="h-6 w-6 rounded-full border-2 border-white" style={{ backgroundColor: p.primary }} />
                  <span className="h-6 w-6 rounded-full border-2 border-white" style={{ backgroundColor: p.accent }} />
                </span>
                <span className="min-w-0 font-medium leading-tight text-slate-800">{p.label}</span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>

        <p className="mb-2 block text-sm font-medium text-slate-700">Sfondo</p>
        <div className="mb-5 grid gap-2 sm:grid-cols-2">
          {BACKGROUNDS.map((b) => {
            const on = background === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setMessage(null);
                  setBackground(b.id);
                }}
                className={`relative flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                  on ? "border-gr-primary bg-gr-cream ring-1 ring-gr-primary" : "border-gr-line bg-white hover:bg-gr-paper"
                }`}
              >
                <span
                  className="h-8 w-8 shrink-0 rounded-md border border-black/10"
                  style={{ background: b.id === "bianco" ? "linear-gradient(135deg,#f6f7f9,#e6eaf0)" : "linear-gradient(135deg,#faf3e6,#edddb8)" }}
                  aria-hidden
                />
                <span className="min-w-0 pr-4">
                  <span className="block text-sm font-medium text-slate-800">{b.label}</span>
                  <span className="block text-xs text-slate-500">{b.hint}</span>
                </span>
                {on && <Check size={14} className="absolute right-2 top-2 text-gr-primary" aria-hidden />}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Anteprima: un pezzo di gestionale con i colori scelti */}
      <p className="mb-2 text-sm font-medium text-slate-700">Anteprima</p>
      <div
        style={(preview.vars ?? undefined) as React.CSSProperties | undefined}
        className="mb-4 overflow-hidden rounded-lg border border-gr-line bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end p-4"
        aria-hidden
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="font-[family-name:var(--font-display)] text-base font-semibold text-gr-primary">Viaggio in Giappone</span>
          <span className="rounded-full bg-gr-accent/25 px-2.5 py-0.5 text-xs font-medium text-gr-accent-deep">Confermato</span>
        </div>
        <div className="mb-3 rounded-lg border border-gr-line bg-white p-3">
          <p className="text-sm font-medium text-gr-primary-ink">Giorno 3 · Kyoto</p>
          <p className="text-xs text-gr-muted">Tempio d&apos;oro e passeggiata a Gion con la guida</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-medium text-white">Invia al cliente</span>
          <span className="rounded-lg border border-gr-line bg-gr-paper px-3 py-1.5 text-xs font-medium text-gr-primary">Modifica</span>
          <span className="rounded-lg bg-gr-accent-strong px-3 py-1.5 text-xs font-medium text-white">Chiedi a Zefiro</span>
        </div>
      </div>
      {palette === "agenzia" && (
        <p className="mb-2 text-xs text-gr-muted-2">
          Il gestionale segue il «Colore del brand» scelto più sotto, nei dati dell&apos;agenzia: se lo cambi lì, cambia anche qui.
        </p>
      )}
      {preview.adjusted && (
        <p className="mb-4 text-xs text-gr-muted-2">
          Abbiamo scurito un po&apos; il colore principale, così le scritte restano facili da leggere.
        </p>
      )}

      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={save}
            disabled={!dirty || saving}
            className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white transition hover:bg-gr-primary-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Salvataggio…" : "Salva i colori"}
          </button>
          {message && <span className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>{message.text}</span>}
        </div>
      )}
    </section>
  );
}
