"use client";

import { useSyncExternalStore } from "react";
import { useTexts } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import Bold from "@/lib/i18n/Bold";

// Supabase ha già fatto il suo lavoro prima di arrivare qui, e scrive com'è andata nell'indirizzo (dopo «?» o dopo «#»):
// «error» = link scaduto o già usato, «message» = manca l'altra conferma, «code» o «access_token» = cambio fatto.
// Il codice non si usa: aprirebbe una sessione nuova, senza il secondo passaggio.
function outcome(address: string): "done" | "half" | "bad" {
  const p = new URLSearchParams(address.replace(/[?#]/g, "&"));
  if (p.has("error") || p.has("error_code")) return "bad";
  if (p.has("message")) return "half";
  return p.has("code") || p.has("access_token") ? "done" : "bad";
}

const never = () => () => {};

export default function LinkOutcome() {
  const t = useTexts(AUTH_TEXTS);
  const address = useSyncExternalStore<string | null>(never, () => window.location.search + window.location.hash, () => null);
  const what = address === null ? null : outcome(address);
  return (
    <div className="min-h-28" role="status">
      {what && (
        <>
          <h1 className="mb-2 text-xl font-semibold text-slate-900">{t(`el_${what}Title`)}</h1>
          <p className="mb-6 text-sm leading-relaxed text-slate-600">
            <Bold text={t(`el_${what}`)} />
          </p>
        </>
      )}
    </div>
  );
}
