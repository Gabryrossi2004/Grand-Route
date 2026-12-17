// Legge il blocco «Strutture consigliate da Zefiro» (testo salvato in trips.ai_notes / note agente)
// e lo trasforma in dati per mostrarlo ordinato, con i link. Nessun import dal server: serve anche ai componenti.
//
// Formato scritto da hotelSuggestAi.ts:
//   Strutture consigliate da Zefiro (ricerca sul web del …; verifica …):
//   Giorno 2 – Titolo (Luogo):
//     – Nome | zona | perché | https://…
//   Giorno 5 – Titolo: nessuna struttura trovata, da cercare.

export const HOTEL_NOTE_PREFIX = "Strutture consigliate da Zefiro";

export type HotelOption = { name: string; area: string; why: string; url: string | null };
export type HotelStay = { head: string; location: string | null; options: HotelOption[]; empty: boolean };
export type HotelBlock = { title: string; stays: HotelStay[] };

export function isHotelNoteLine(line: string): boolean {
  return line.replace(/^•\s*/, "").trim().startsWith(HOTEL_NOTE_PREFIX);
}

function httpUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function parseHotelBlock(lines: string[]): HotelBlock {
  const clean = lines.map((l) => l.replace(/^•\s*/, "").replace(/\s+$/, "")).filter((l) => l.trim());
  const title = clean[0] ?? HOTEL_NOTE_PREFIX;
  const stays: HotelStay[] = [];
  for (const raw of clean.slice(1)) {
    const line = raw.trim();
    if (/^[–-]\s/.test(line) && stays.length > 0) {
      const parts = line.replace(/^[–-]\s*/, "").split("|").map((p) => p.trim());
      if (parts.length >= 2) {
        const [name, area = "", why = "", url = ""] = parts;
        if (name) stays[stays.length - 1].options.push({ name, area, why, url: url ? httpUrl(url) : null });
        continue;
      }
      // Vecchio formato «Nome, zona: perché https://…»
      const urlMatch = line.match(/https?:\/\/\S+/);
      const text = line.replace(/^[–-]\s*/, "").replace(/https?:\/\/\S+/, "").trim();
      const [nameArea, ...rest] = text.split(": ");
      const [name, ...area] = nameArea.split(", ");
      if (name) stays[stays.length - 1].options.push({ name, area: area.join(", "), why: rest.join(": "), url: urlMatch ? httpUrl(urlMatch[0]) : null });
      continue;
    }
    const emptyMatch = line.match(/^(.*?):?\s*nessuna struttura trovata, da cercare\.?$/);
    const head = (emptyMatch ? emptyMatch[1] : line).replace(/:$/, "").trim();
    const location = head.match(/\(([^()]+)\)\s*$/)?.[1] ?? null;
    stays.push({ head, location, options: [], empty: !!emptyMatch });
  }
  return { title, stays };
}

// Link di ricerca su Booking.com per nome e zona: è una ricerca, non una pagina promessa della struttura.
export function bookingSearchUrl(option: HotelOption, stayLocation: string | null): string {
  const query = [option.name, option.area || stayLocation].filter(Boolean).join(" ");
  return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(query)}`;
}
