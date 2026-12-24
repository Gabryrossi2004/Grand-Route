"use client";

import { useState } from "react";
import { PhoneCall } from "lucide-react";
import { notifyEmergencyPush } from "@/app/client/(portal)/actions";
import { useI18n } from "@/components/I18nProvider";

export default function EmergencyButton({
  tripId,
  tripTitle,
  clientName,
  agencyPhone,
}: {
  tripId: string;
  tripTitle: string;
  clientName: string;
  agencyPhone: string;
}) {
  const [sent, setSent] = useState(false);
  const { t, lang } = useI18n();

  function handleClick() {
    const digits = agencyPhone.replace(/[^\d]/g, "");
    // lo legge l'agenzia: chi usa il sito in inglese manda il messaggio nelle due lingue
    const english = lang === "en" ? `Emergency - ${clientName} - trip "${tripTitle}": I need assistance, could you call me back as soon as possible?\n\n` : "";
    const message = `${english}Emergenza - ${clientName} - viaggio "${tripTitle}": ho bisogno di assistenza, puoi richiamarmi appena possibile?`;
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setSent(true);
    notifyEmergencyPush(tripId, tripTitle);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="fixed bottom-[calc(var(--tabbar-offset,0px)+1.25rem)] right-5 z-[45] flex items-center gap-2 rounded-full bg-red-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-900/30 transition hover:bg-red-700"
    >
      <PhoneCall size={18} />
      {sent ? t("sos.opened") : t("sos.button")}
    </button>
  );
}
