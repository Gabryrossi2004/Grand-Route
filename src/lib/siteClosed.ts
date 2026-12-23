import type { SiteClosure } from "@/data/siteClosures";
import { holidaysOn } from "@/lib/holidays";

// Regole comuni per le chiusure dei luoghi (src/data/siteClosures.ts), senza AI: usate dai controlli del
// viaggio (tripPreflight) e dalla lettura delle richieste (requestAnalysis).

/** Testo pronto per il confronto: senza accenti, minuscolo, solo lettere e numeri, con uno spazio ai bordi. */
export const siteText = (...parts: (string | null | undefined)[]) =>
  ` ${parts
    .map((v) => (v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g, "i").replace(/ł/g, "l").replace(/ø/g, "o").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim())
    .filter(Boolean)
    .join("  ")} `;

/** Il testo (già passato da siteText) parla di questo luogo? */
export function siteMatches(site: Pick<SiteClosure, "countries" | "match" | "not" | "needsCountry">, text: string, countries: ReadonlySet<string>): boolean {
  if (countries.size === 0 ? site.needsCountry : !site.countries.some((c) => countries.has(c))) return false;
  return site.match.every((group) => group.some((word) => text.includes(word))) && !(site.not ?? []).some((word) => text.includes(word));
}

const plusDays = (at: Date, n: number) => new Date(at.getTime() + n * 86400000);

/** Il luogo è chiuso in quella data (AAAA-MM-GG)? Conta giorno della settimana, mesi, festività e ultima domenica. */
export function siteClosedOn(site: SiteClosure, date: string): boolean {
  const at = new Date(`${date}T12:00:00Z`);
  const isHoliday = (d: Date) => site.countries.some((c) => holidaysOn(c, [d.toISOString().slice(0, 10)]).length > 0);
  const weekly = (d: Date) => site.closed.includes(d.getUTCDay()) && (!site.months || site.months.includes(d.getUTCMonth() + 1));
  if (weekly(at)) {
    if (site.openLastSunday && at.getUTCDay() === 0 && at.getUTCMonth() !== plusDays(at, 7).getUTCMonth()) return false;
    return !(site.openOnHoliday && isHoliday(at));
  }
  // Se il giorno di chiusura era festivo, alcuni luoghi aprono e chiudono il giorno dopo.
  const before = plusDays(at, -1);
  return !!site.shiftAfterHoliday && weekly(before) && isHoliday(before);
}
