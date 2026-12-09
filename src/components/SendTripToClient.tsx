"use client";

import { useState, useTransition } from "react";
import { Check, Mail, Send, X } from "lucide-react";
import { sendTripToClient } from "@/lib/actions/sendTrip";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { TRIP_PARTS_TEXTS } from "./tripParts.texts";

type Props = {
  tripId: string;
  clientName: string | null;
  clientEmail: string | null;
  notifiedAt: string | null;
};

const when = (iso: string, locale: string) =>
  new Date(iso).toLocaleString(locale, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

// Pulsante «Invia al cliente» con conferma: la mail parte solo dopo aver
// premuto «Sì, invia» (così non si invia per sbaglio un viaggio ancora in modifica).
export default function SendTripToClient({ tripId, clientName, clientEmail, notifiedAt }: Props) {
  const t = useTexts(TRIP_PARTS_TEXTS);
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState<string | null>(notifiedAt);

  const base = "flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition";

  if (!clientEmail) {
    return (
      <span
        title={t("needClientEmail")}
        className={`${base} cursor-not-allowed border border-slate-200 text-slate-400`}
      >
        <Mail size={15} /> {t("sendToClient")}
      </span>
    );
  }

  function confirmSend() {
    setError(null);
    startTransition(async () => {
      const result = await sendTripToClient(tripId);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setSentAt(result.at);
      setOpen(false);
    });
  }

  return (
    <div className={open ? "w-full" : "flex flex-wrap items-center gap-2"}>
      {!open && (
        <>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
            className={`${base} border border-gr-primary text-gr-primary hover:bg-gr-primary hover:text-white`}
          >
            <Mail size={15} />
            {sentAt ? t("sendAgain") : t("sendToClient")}
          </button>
          {sentAt && (
            <span className="flex items-center gap-1 text-xs font-medium text-green-700">
              <Check size={13} /> {t("sentOn", { date: when(sentAt, locale) })}
            </span>
          )}
        </>
      )}

      {open && (
        <div role="alertdialog" aria-label={t("confirmSendLabel")} className="rounded-xl border border-gr-accent bg-gr-cream p-4">
          <p className="text-sm text-slate-800">
            {t("sendQuestionA")}<strong>{clientName || t("thisClient")}</strong> ({clientEmail})?
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {t("sendInfo")}
            {sentAt && t("alreadySent")}
          </p>
          {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmSend}
              disabled={pending}
              className={`${base} bg-gr-primary text-white hover:bg-gr-primary-dark disabled:opacity-60`}
            >
              <Send size={15} /> {pending ? t("sending") : t("yesSend")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              className={`${base} border border-slate-300 text-slate-700 hover:bg-white`}
            >
              <X size={15} /> {t("cancel")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
