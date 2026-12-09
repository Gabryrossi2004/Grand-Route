"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import Modal from "@/components/Modal";
import { ZefiroThinking } from "@/components/Zefiro";
import { TRANSLATION_LANGUAGES } from "@/lib/translation";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { translateTrip } from "@/lib/actions/zefiroAgency";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { TRIP_DIALOGS_TEXTS } from "./tripDialogs.texts";

// Finestra "Traduci con Zefiro": crea una copia del viaggio in un'altra lingua.
export function TranslateTripDialog({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const t = useTexts(TRIP_DIALOGS_TEXTS);
  const { lang } = useI18n();
  const router = useRouter();
  const [language, setLanguage] = useState("en");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const result = await translateTrip(tripId, language);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (result.missing > 0) {
        // Alcuni testi sono rimasti in italiano: lo diciamo prima di aprire la copia
        window.alert(
          t(result.missing === 1 ? "missingOne" : "missingMany", { n: result.missing }),
        );
      }
      router.push(`/dashboard/trips/${result.tripId}`);
    } catch {
      setError(t("translateError"));
    } finally {
      setBusy(false);
    }
  }

  return (
        <Modal title={t("translateTitle")} onClose={() => !busy && onClose()}>
          {busy ? (
            <ZefiroThinking
              title={t("translating")}
              hint={t("translatingHint")}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-slate-600">
                {t("translateIntroA", { name: ASSISTANT_NAME })}<strong>{t("translateIntroB")}</strong>{t("translateIntroC")}
              </p>
              <div>
                <label htmlFor="translate_language" className="mb-1 block text-sm font-medium text-slate-700">
                  {t("language")}
                </label>
                <select
                  id="translate_language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {TRANSLATION_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {lang === "en" ? l.english : l.name}
                    </option>
                  ))}
                </select>
              </div>
              <ul className="list-disc space-y-0.5 pl-5 text-xs text-slate-500">
                <li>{t("tr1")}</li>
                <li>{t("tr2")}</li>
                <li>{t("tr3")}</li>
                <li>{t("tr4")}</li>
              </ul>
              {error && (
                <p className="text-sm text-red-700" role="alert">
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={run}
                className="min-h-11 rounded-xl bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark"
              >
                {t("createCopy")}
              </button>
            </div>
          )}
        </Modal>
  );
}

// Pulsante "Traduci con Zefiro" (usato dove serve un pulsante a sé).
export default function TranslateTripButton({ tripId }: { tripId: string }) {
  const t = useTexts(TRIP_DIALOGS_TEXTS);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        <Languages size={15} />
        {t("translateWith", { name: ASSISTANT_NAME })}
      </button>
      {open && <TranslateTripDialog tripId={tripId} onClose={() => setOpen(false)} />}
    </>
  );
}
