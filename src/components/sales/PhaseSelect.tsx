"use client";

import { useState, useTransition } from "react";
import Modal from "@/components/Modal";
import { useTexts } from "@/components/I18nProvider";
import { setSalesPhase } from "@/lib/actions/salesPhase";
import { isPhase, LOST_REASONS, PHASES, type LostReason, type Phase } from "@/lib/salesPhase";
import { SALES_TEXTS } from "./sales.texts";

const PHASE_STYLE: Record<Phase, string> = {
  da_inviare: "bg-slate-100 text-slate-700 border-slate-300",
  inviato: "bg-sky-50 text-sky-800 border-sky-300",
  trattativa: "bg-amber-50 text-amber-800 border-amber-300",
  vinto: "bg-green-50 text-green-800 border-green-300",
  perso: "bg-rose-50 text-rose-800 border-rose-300",
};

// La fase di un preventivo, da cambiare con un tocco. «Perso» chiede il motivo, facoltativo.
export default function PhaseSelect({ tripId, title, phase, id }: { tripId: string; title: string; phase: Phase | null; id?: string }) {
  const t = useTexts(SALES_TEXTS);
  // quello appena scelto, finché la pagina non arriva aggiornata dal server
  const [chosen, setChosen] = useState<{ from: Phase | null; to: Phase } | null>(null);
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<LostReason | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const shown = chosen && chosen.from === phase ? chosen.to : phase;

  function save(to: Phase, lost?: { reason: LostReason | null; note: string }) {
    setError(null);
    setChosen({ from: phase, to });
    start(async () => {
      const res = await setSalesPhase(tripId, to, lost);
      if ("error" in res) {
        setChosen(null);
        setError(res.error);
      } else setAsking(false);
    });
  }

  return (
    <>
      <select
        id={id}
        aria-label={id ? undefined : t("phaseOf", { title })}
        value={shown ?? ""}
        disabled={pending}
        onChange={(e) => {
          const to = e.target.value;
          if (!isPhase(to)) return;
          if (to === "perso") {
            setError(null);
            setReason(null);
            setNote("");
            setAsking(true);
          } else save(to);
        }}
        className={`max-w-full rounded-full border px-3 py-1.5 text-sm font-medium outline-none focus:ring-2 focus:ring-gr-accent disabled:opacity-60 ${shown ? PHASE_STYLE[shown] : "border-gr-line bg-white text-slate-600"}`}
      >
        {!shown && <option value="">{t("notQuote")}</option>}
        {PHASES.map((p) => (
          <option key={p} value={p}>
            {t(p)}
          </option>
        ))}
      </select>
      {error && !asking && <p role="alert" className="w-full text-xs text-red-700">{error}</p>}

      {asking && (
        <Modal title={t("lostTitle")} onClose={() => setAsking(false)}>
          <p className="font-medium text-gr-primary">{title}</p>
          <p className="mt-1 text-sm text-slate-600">{t("lostIntro")}</p>
          <fieldset className="mt-4 flex flex-col gap-1">
            <legend className="sr-only">{t("reasonsTitle")}</legend>
            {LOST_REASONS.map((r) => (
              <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm text-slate-800 hover:bg-gr-cream">
                <input type="radio" name={`motivo-${tripId}`} checked={reason === r} onChange={() => setReason(r)} className="h-4 w-4 shrink-0 accent-gr-primary" />
                {t(`reason_${r}`)}
              </label>
            ))}
          </fieldset>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            {t("lostNote")}
            <textarea
              value={note}
              maxLength={500}
              rows={2}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
            />
          </label>
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setAsking(false)} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
              {t("cancel")}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => save("perso", { reason, note })}
              className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60"
            >
              {pending ? t("saving") : t("lostSave")}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
