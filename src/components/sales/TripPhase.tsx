"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Handshake } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { setSalesPhase } from "@/lib/actions/salesPhase";
import type { PhaseNow } from "@/lib/salesPhase";
import CallBack from "./CallBack";
import WriteClient from "./WriteClient";
import PhaseSelect from "./PhaseSelect";
import { SALES_TEXTS } from "./sales.texts";
import { whyText } from "./whyText";

// La fase del preventivo nella scheda del viaggio, con il perché (il cliente non la vede)
// call = null: preventivo chiuso, viaggio già partito o fuori elenco, non c'è nessuno da richiamare
export default function TripPhase({ tripId, title, now, days, call }: { tripId: string; title: string; now: PhaseNow; days: number; call: { on: string | null; today: string; client: boolean } | null }) {
  const t = useTexts(SALES_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div data-tour="trip-phase" className="flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-1.5 rounded-2xl border border-gr-line bg-white px-4 py-2.5 text-sm shadow-sm">
      <Handshake size={16} className="text-gr-accent-strong" aria-hidden />
      <label htmlFor="trip-phase" className="font-medium text-gr-primary">
        {t("tripPhase")}
      </label>
      <PhaseSelect id="trip-phase" tripId={tripId} title={title} phase={now.phase} />
      {now.phase && (
        <span className="text-xs text-slate-600">
          {whyText(t, now, days)}
          {!now.manual && ` · ${t("autoHint")}`}
        </span>
      )}
      {now.manual && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setError(null);
            start(async () => {
              const res = await setSalesPhase(tripId, null);
              if ("error" in res) setError(res.error);
            });
          }}
          className="text-xs font-medium text-gr-primary hover:underline disabled:opacity-60"
        >
          {t("autoAgain")}
        </button>
      )}
      {call && <CallBack tripId={tripId} title={title} callOn={call.on} today={call.today} />}
      {call?.client && now.phase && <WriteClient tripId={tripId} title={title} phase={now.phase} today={call.today} />}
      <Link href="/dashboard/preventivi" className="text-xs font-medium text-gr-primary hover:underline">
        {t("seeAll")}
      </Link>
      {error && <span role="alert" className="w-full text-xs text-red-700">{error}</span>}
    </div>
  );
}
