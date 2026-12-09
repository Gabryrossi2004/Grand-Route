"use client";

import ErrorPanel from "@/components/ErrorPanel";
import { useTexts } from "@/components/I18nProvider";
import { ERRORS_TEXTS } from "@/components/errors.texts";

// Rete di sicurezza della pagina del viaggio: messaggio chiaro e «Riprova» invece di una
// pagina vuota (o di un itinerario che sembra sparito).
export default function TripPageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTexts(ERRORS_TEXTS);
  return (
    <ErrorPanel
      error={error}
      reset={reset}
      text={t("trip")}
    />
  );
}
