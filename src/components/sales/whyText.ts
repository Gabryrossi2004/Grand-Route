import type { TFn } from "@/lib/i18n/texts";
import type { PhaseNow } from "@/lib/salesPhase";
import type { SALES_TEXTS } from "./sales.texts";

/** «Inviato per email 3 giorni fa», «Prezzo troppo alto»… */
export function whyText(t: TFn<typeof SALES_TEXTS>, now: PhaseNow, days: number): string {
  if (now.phase === "perso" && now.lostReason) return t(`reason_${now.lostReason}`);
  return t(`why_${now.why}`, { when: days === 0 ? t("today") : days === 1 ? t("yesterday") : t("daysAgo", { n: days }) });
}

/** «Da richiamare il 12 gennaio», «Da richiamare oggi»: solo con un giorno scelto dall'agenzia. */
export function callText(t: TFn<typeof SALES_TEXTS>, callOn: string, today: string, locale: string): string {
  if (callOn === today) return t("callBackToday");
  const date = new Date(`${callOn}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", ...(callOn.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" as const }) });
  return t(callOn < today ? "callBackWas" : "callBackOn", { date });
}
