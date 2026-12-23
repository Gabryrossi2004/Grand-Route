import type { BriefingItem, BriefingLang } from "@/lib/agencyBriefing";
import { STALE_DAYS, type Quote } from "@/lib/salesPhase";

/** Riga del riepilogo in Home: i preventivi fermi da richiamare (gratis, dai dati dei viaggi). */
export function quotesBriefing(quotes: Quote[], lang: BriefingLang): BriefingItem[] {
  const stale = quotes.filter((q) => q.stale).sort((a, b) => b.days - a.days);
  if (stale.length === 0) return [];
  const [q] = stale;
  const who = q.client ? ` (${q.client})` : "";
  if (stale.length === 1)
    return [
      {
        id: `quote-${q.id}`,
        tone: "warn",
        text: lang === "en" ? `The quote “${q.title}”${who} has had no news for ${q.days} days: time to follow up.` : `Il preventivo «${q.title}»${who} è fermo da ${q.days} giorni: è ora di richiamare.`,
        href: `/dashboard/trips/${q.id}`,
        score: 60,
      },
    ];
  return [
    {
      id: "quotes-stale",
      tone: "warn",
      text:
        lang === "en"
          ? `${stale.length} quotes have had no news for ${STALE_DAYS} days or more: time to follow up. The oldest is “${q.title}”${who}, ${q.days} days.`
          : `${stale.length} preventivi sono fermi da ${STALE_DAYS} giorni o più: è ora di richiamare. Il più vecchio è «${q.title}»${who}, ${q.days} giorni.`,
      href: "/dashboard/preventivi?vista=richiamare",
      score: 60,
    },
  ];
}
