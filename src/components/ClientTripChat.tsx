"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Pencil } from "lucide-react";
import Modal from "@/components/Modal";
import { useTripRealtime } from "@/lib/useTripRealtime";
import { useI18n } from "@/components/I18nProvider";
import TripDialoguePanel, { type DayOption, type PanelPreset } from "@/components/TripDialoguePanel";
import type { ApprovalStatus, TripMessage } from "@/lib/types";

export const OPEN_TRIP_CHAT_EVENT = "trip-chat:open";

// Lato cliente: pulsante flottante "Scrivi all'agenzia" (con i messaggi non
// letti) che apre la conversazione, e banner di richiesta di approvazione.
export default function ClientTripChat({
  tripId,
  messages,
  days,
  approvalStatus,
  agencyLabel,
  stage,
  zefiroEnabled = false,
  compactOnPhone = false,
}: {
  tripId: string;
  messages: TripMessage[];
  days: DayOption[];
  approvalStatus: ApprovalStatus;
  agencyLabel: string;
  stage: "preliminare" | "finale";
  // Zefiro risponde alle domande sul viaggio (se l'agenzia lo ha acceso)
  zefiroEnabled?: boolean;
  // Sui telefoni stretti, con il tasto Emergenza accanto, resta solo l'icona (il nome lo legge chi usa lo screen reader)
  compactOnPhone?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // Il numero dei messaggi nuovi si aggiorna anche a chat chiusa
  useTripRealtime(tripId, !open);
  const [preset, setPreset] = useState<PanelPreset | undefined>(undefined);
  // Messaggi già visti aprendo la chat: il numero sparisce subito, senza aspettare il server
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const unread = open
    ? 0
    : messages.filter((m) => m.author_role === "agency" && !m.read_at && !seen.has(m.id)).length;
  // A chat aperta, i messaggi dell'agenzia contano come visti (già nello stesso disegno)
  const [seenFor, setSeenFor] = useState<{ open: boolean; messages: typeof messages } | null>(null);
  if (open && (seenFor?.open !== open || seenFor.messages !== messages)) {
    setSeenFor({ open, messages });
    setSeen((current) => {
      const next = new Set(current);
      for (const m of messages) if (m.author_role === "agency") next.add(m.id);
      return next;
    });
  } else if (!open && seenFor?.open) {
    setSeenFor({ open, messages });
  }

  useEffect(() => {
    const onOpen = (event: Event) => {
      setPreset((event as CustomEvent<PanelPreset | undefined>).detail);
      setOpen(true);
    };
    window.addEventListener(OPEN_TRIP_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TRIP_CHAT_EVENT, onOpen);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPreset(undefined);
              setOpen(true);
        }}
        className="fixed bottom-[calc(var(--tabbar-offset,0px)+1rem)] left-4 z-40 flex min-h-12 items-center gap-2 rounded-full bg-gr-primary px-4 py-2.5 text-sm font-medium text-white shadow-lg transition hover:bg-gr-primary-dark print:hidden"
      >
        <MessageCircle size={18} />
        <span className={compactOnPhone ? "max-[419px]:sr-only" : undefined}>{t("chat.button")}</span>
        {unread > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-gr-accent px-1 text-xs font-bold text-gr-primary-dark">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <Modal title={t("chat.title")} onClose={() => setOpen(false)}>
          <TripDialoguePanel
            key={`${preset?.activityId ?? ""}-${preset?.mode ?? ""}-${preset?.text ?? ""}`}
            preset={preset}
            tripId={tripId}
            role="client"
            messages={messages}
            days={days}
            approvalStatus={approvalStatus}
            agencyLabel={agencyLabel}
            stage={stage}
            zefiroHint={zefiroEnabled}
          />
        </Modal>
      )}
    </>
  );
}

// Pulsante su ogni attività: apre la richiesta di modifica già riferita a quella attività.
export function ActivityChangeButton({ activityId }: { activityId: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() =>
        window.dispatchEvent(new CustomEvent(OPEN_TRIP_CHAT_EVENT, { detail: { activityId, mode: "changes" } }))
      }
      className="flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-current/30 bg-white/70 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-white print:hidden"
    >
      <Pencil size={12} /> {t("chat.requestChange")}
    </button>
  );
}

// Banner in cima alla pagina del viaggio quando l'agenzia aspetta una risposta.
export function ApprovalBanner({
  approvalStatus,
  stage,
}: {
  approvalStatus: ApprovalStatus;
  stage: "preliminare" | "finale";
}) {
  const { t } = useI18n();
  if (approvalStatus !== "pending" || stage !== "preliminare") return null;
  return (
    <div className="bg-[#fdf1d6] px-4 py-2.5">
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_TRIP_CHAT_EVENT))}
        className="mx-auto flex w-full max-w-3xl items-center gap-2 text-left text-sm font-medium text-[#6b4e12] hover:text-[#4a360c]"
      >
        <MessageCircle size={15} className="shrink-0" />
        {t("chat.bannerApproval")}
      </button>
    </div>
  );
}
