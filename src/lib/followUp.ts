// Il messaggio pronto per risentire il cliente di un preventivo: testo fisso secondo la fase, niente AI.
// L'agenzia lo rilegge, lo cambia e lo invia da WhatsApp o dalla sua email.
import { SALES_TEXTS } from "@/components/sales/sales.texts";
import { makeT } from "@/lib/i18n/texts";
import type { OPEN_PHASES } from "@/lib/salesPhase";

export type FollowUpPhase = (typeof OPEN_PHASES)[number];

export function followUpMessage(
  who: { name: string; agency: string; place: string; start: string | null; end: string | null },
  phase: FollowUpPhase | "itinerario",
  lang: "it" | "en",
): { subject: string; text: string } {
  const t = makeT(SALES_TEXTS, lang);
  const day = (iso: string, year: boolean) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "long", ...(year ? { year: "numeric" as const } : {}) });
  const dates = !who.start ? "" : who.end && who.end !== who.start ? `${day(who.start, who.start.slice(0, 4) !== who.end.slice(0, 4))} – ${day(who.end, true)}` : day(who.start, true);
  return {
    subject: t("msgSubject", { place: who.place }),
    text: [
      who.name ? t("msgHello", { name: who.name }) : t("msgHelloNoName"),
      t(`msg_${phase}`, { trip: [who.place, dates].filter(Boolean).join(", ") }),
      "",
      t("msgBye"),
      who.agency,
    ]
      .join("\n")
      .trim(),
  };
}

/** L'email che accompagna un preventivo rapido. */
export function quoteMessage(who: { name: string; agency: string; title: string }, lang: "it" | "en"): { subject: string; text: string } {
  const t = makeT(SALES_TEXTS, lang);
  return {
    subject: who.title ? t("msgQuoteSubject", { title: who.title }) : t("msgQuoteSubjectNoTitle"),
    text: [who.name ? t("msgHello", { name: who.name }) : t("msgHelloNoName"), t("msg_preventivo"), "", t("msgBye"), who.agency].join("\n").trim(),
  };
}
