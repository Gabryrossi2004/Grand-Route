"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";
import { clearAiNotes } from "@/app/dashboard/trips/[id]/actions";
import { ASSISTANT_NAME } from "@/lib/assistant";
import AssistantIcon from "@/components/AssistantIcon";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";
import HotelNoteView from "@/components/HotelNoteView";
import { isHotelNoteLine } from "@/lib/hotelNote";
import { importedNotes } from "@/lib/import/notes";

// Note lasciate dall'AI dopo la generazione dell'itinerario (ipotesi fatte,
// dubbi, tragitti da verificare). Si leggono e poi si nascondono.
export default function AiNotes({ tripId, notes }: { tripId: string; notes: string }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [hidden, setHidden] = useState(false);
  const router = useRouter();
  if (hidden) return null;

  // Ogni nota inizia con «• »; il blocco delle strutture occupa più righe e si impagina a parte.
  const items: ({ kind: "text"; text: string } | { kind: "hotels"; lines: string[] })[] = [];
  for (const raw of notes.split("\n")) {
    if (!raw.trim()) continue;
    const last = items[items.length - 1];
    if (raw.startsWith("• ") || !last) {
      items.push(isHotelNoteLine(raw) ? { kind: "hotels", lines: [raw] } : { kind: "text", text: raw.replace(/^•\s*/, "").trim() });
    } else if (last.kind === "hotels") last.lines.push(raw);
    else last.text += ` ${raw.trim()}`;
  }

  const imported = importedNotes(notes);

  async function dismiss() {
    // le note del vecchio programma (codici, condizioni) non si perdono con un clic distratto
    if (imported && !window.confirm(t("importedNotesAsk"))) return;
    setHidden(true);
    await clearAiNotes(tripId);
    router.refresh();
  }

  return (
    <div className="mx-5 mt-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          {imported ? <FileUp size={17} aria-hidden /> : <AssistantIcon size={20} />} {imported ? t("importedNotesTitle") : t("aiNotesTitle", { name: ASSISTANT_NAME })}
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label={t("hideNotes")}
          title={t("readHide")}
          className="rounded p-1 text-amber-800 transition hover:bg-amber-100"
        >
          <X size={15} />
        </button>
      </div>
      <ul className={`mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950 ${imported ? "max-h-72 overflow-y-auto" : ""}`}>
        {items.map((item, index) => (item.kind === "text" ? <li key={index}>{item.text}</li> : null))}
      </ul>
      {items.map((item, index) => (item.kind === "hotels" ? <div key={index} className="mt-3"><HotelNoteView lines={item.lines} /></div> : null))}
      <p className="mt-2 text-xs text-amber-800">
        {t(imported ? "importedNotesHint" : "aiNotesWarning")}
      </p>
    </div>
  );
}
