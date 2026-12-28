import type { BriefingItem, BriefingLang } from "@/lib/agencyBriefing";
import { STALE_DAYS, type Quote } from "@/lib/salesPhase";

/** Riga del riepilogo in Home: i preventivi da richiamare, nel giorno scelto dall'agenzia o perché fermi (gratis, dai dati dei viaggi). */
export function quotesBriefing(quotes: Quote[], lang: BriefingLang, today: string): BriefingItem[] {
  const stale = quotes.filter((q) => q.stale).sort(
    // prima quelli con un giorno scelto, dal più vecchio; poi chi è fermo da più tempo
    (a, b) => (a.callOn ?? "9").localeCompare(b.callOn ?? "9") || b.days - a.days,
  );
  if (stale.length === 0) return [];
  const [q] = stale;
  const who = q.client ? ` (${q.client})` : "";
  const date = (iso: string) =>
    iso === today ? (lang === "en" ? "today" : "oggi") : `${lang === "en" ? "" : "il "}${new Date(`${iso}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "long" })}`;
  const chosenDay = (iso: string, quote: string) =>
    iso === today
      ? lang === "en" ? `Today is the day you chose to follow up on the quote ${quote}.` : `Oggi è il giorno scelto per richiamare il cliente del preventivo ${quote}.`
      : lang === "en" ? `The quote ${quote} was due a follow-up on ${date(iso)}.` : `Il cliente del preventivo ${quote} era da richiamare ${date(iso)}.`;
  if (stale.length === 1)
    return [
      {
        id: `quote-${q.id}`,
        tone: "warn",
        text: q.callOn
          ? chosenDay(q.callOn, `${lang === "en" ? `“${q.title}”` : `«${q.title}»`}${who}`)
          : lang === "en"
            ? `The quote “${q.title}”${who} has had no news for ${q.days} days: time to follow up.`
            : `Il preventivo «${q.title}»${who} è fermo da ${q.days} giorni: è ora di richiamare.`,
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
          ? `${stale.length} quotes to follow up${q.callOn ? "" : `, no news for ${STALE_DAYS} days or more`}. Start with “${q.title}”${who}, ${q.callOn ? `the day you chose is ${date(q.callOn)}` : `${q.days} days`}.`
          : `${stale.length} preventivi da richiamare${q.callOn ? "" : `, fermi da ${STALE_DAYS} giorni o più`}. Comincia da «${q.title}»${who}, ${q.callOn ? `il giorno scelto è ${date(q.callOn)}` : `fermo da ${q.days} giorni`}.`,
      href: "/dashboard/preventivi?vista=richiamare",
      score: 60,
    },
  ];
}
