import { librarySheet } from "@/lib/countrySheetLibrary";

// Periodo migliore di un paese, ricavato dal testo «Periodo migliore» della Libreria Grand Route
// (es. "Fine marzo–maggio (ciliegi) e ottobre–novembre (foliage)"). Senza AI: si leggono i nomi dei mesi
// e gli intervalli «da–a». Restituisce i mesi (1-12) o null se il testo non indica mesi precisi.

const MONTHS = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const SEASONS: Record<string, number[]> = { inverno: [12, 1, 2], primavera: [3, 4, 5], estate: [6, 7, 8], autunno: [9, 10, 11] };

function monthRange(from: number, to: number): number[] {
  const out: number[] = [];
  for (let m = from; ; m = (m % 12) + 1) {
    out.push(m);
    if (m === to || out.length > 12) break;
  }
  return out;
}

// Parole che descrivono mesi da evitare («giugno è la stagione delle piogge»): quelle frasi non contano.
const BAD = /piogg|piove|piovos|tifon|uragan|ciclon|monsone|umid|molto caldo|sconsigli|evitar|chius|ventos|torrid|afos/;

export function bestMonthsFromText(text: string | null | undefined): Set<number> | null {
  const good = (text ?? "")
    .toLowerCase()
    .replace(/tra un monsone e l.altro/g, " ")
    .replace(/\([^)]*\)/g, (group) => (BAD.test(group) ? " " : group))
    .split(/;|\bmentre\b/)
    .filter((clause) => !BAD.test(clause))
    .join(" ; ");
  if (!good.trim()) return null;
  if (/tutto l.anno/.test(good)) return new Set(monthRange(1, 12));
  // «Estate australe» e simili: le stagioni dell'emisfero sud non coincidono con le nostre, quindi lì si
  // contano solo i mesi scritti per nome.
  const useSeasons = !/austral/.test(good);
  const names = useSeasons ? [...MONTHS, ...Object.keys(SEASONS)] : MONTHS;
  const word = `(${names.join("|")})`;
  const months = new Set<number>();
  const toMonths = (w: string) => (SEASONS[w] ? SEASONS[w] : [MONTHS.indexOf(w) + 1]);
  // Intervalli: «marzo–maggio», «marzo - maggio», «da marzo a maggio», «fine marzo–metà maggio»
  const range = new RegExp(`${word}\\s*(?:[–—-]|\\ba\\b)\\s*(?:(?:inizio|metà|fine)\\s+)?${word}`, "g");
  let rest = good;
  for (const m of good.matchAll(range)) {
    const a = toMonths(m[1]);
    const b = toMonths(m[2]);
    monthRange(a[0], b[b.length - 1]).forEach((x) => months.add(x));
    rest = rest.replace(m[0], " ");
  }
  for (const m of rest.matchAll(new RegExp(word, "g"))) toMonths(m[1]).forEach((x) => months.add(x));
  return months.size > 0 ? months : null;
}

/** Mesi migliori (letti dal testo italiano) e testo da mostrare nella lingua scelta. */
export function countryBestPeriod(code: string, lang: "it" | "en" = "it"): { text: string; months: Set<number> } | null {
  const months = bestMonthsFromText(librarySheet(code, "it")?.content.facts.bestPeriod);
  const text = librarySheet(code, lang)?.content.facts.bestPeriod;
  return text && months && months.size < 12 ? { text, months } : null;
}
