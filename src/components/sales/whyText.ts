import type { TFn } from "@/lib/i18n/texts";
import type { PhaseNow } from "@/lib/salesPhase";
import type { SALES_TEXTS } from "./sales.texts";

/** «Inviato per email 3 giorni fa», «Prezzo troppo alto»… */
export function whyText(t: TFn<typeof SALES_TEXTS>, now: PhaseNow, days: number): string {
  if (now.phase === "perso" && now.lostReason) return t(`reason_${now.lostReason}`);
  return t(`why_${now.why}`, { when: days === 0 ? t("today") : days === 1 ? t("yesterday") : t("daysAgo", { n: days }) });
}
