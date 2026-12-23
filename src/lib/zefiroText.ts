// Confronto di testi per le risposte senza AI: minuscole, accenti, parole importanti, somiglianza.
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(
  "il lo la i gli le un uno una di del della dello dei degli delle a al alla allo ai agli alle da dal dalla dai in nel nella nei negli nelle con su sul sulla per tra fra e ed o od ma che chi cosa come dove quando quanto quanti quanta quante quale quali se non si mi ti ci vi ne lo sono sei siamo siete e' ho hai ha abbiamo avete hanno c'e ce ci c'e' posso puoi puo possiamo potete devo devi deve dobbiamo dovete anche gia piu molto poi qui li la' questo questa questi queste quello quella mio mia miei mie tuo tua suo sua nostro nostra vostro vostra loro bisogna serve servono fare essere avere grazie ciao buongiorno salve scusa scusi per favore".split(
    " ",
  ),
);

export function keywords(text: string): string[] {
  return normalize(text)
    .replace(/'/g, " ")
    .split(" ")
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map((w) => (w.length > 5 ? w.slice(0, w.length - 1) : w)); // singolare/plurale: "voli" ~ "volo"
}

// Somiglianza tra due domande (0-1): parole importanti in comune.
export function similarity(a: string, b: string): number {
  const A = new Set(keywords(a));
  const B = new Set(keywords(b));
  if (A.size === 0 || B.size === 0) return 0;
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  if (common < Math.min(2, Math.min(A.size, B.size))) return 0;
  return (2 * common) / (A.size + B.size);
}
