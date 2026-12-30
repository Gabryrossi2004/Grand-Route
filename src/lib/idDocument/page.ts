import type { Mrz } from "./mrz";

// La parte scritta del documento (luogo di nascita, rilascio, codice fiscale...). Qui non ci sono cifre di controllo:
// si accetta solo ciò che torna con le righe «<<<», con l'elenco dei comuni o con il codice fiscale, e resta «da controllare».

export type Word = { text: string; x0: number; y0: number; x1: number; y1: number };
export type Line = Word[];
/** [codice catastale, nome, provincia] */
export type Comune = [string, string, string];

export type PageData = { issued: string | null; birthPlace: string | null; fiscalCode: string | null; address: string | null; names: string[] };

export const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[’`´]/g, "'");
const bare = (s: string) => plain(s).replace(/[^A-Z]/g, "");

const MONTHS = ["GEN JAN JAI ENE STY SIJ", "FEB FEV FBR LUT", "MAR MRZ MAE", "APR AVR ABR KWI", "MAG MAY MAI MAJ MEI", "GIU JUN JUI CZE", "LUG JUL LIP", "AGO AUG AOU AVG SIE", "SET SEP WRZ", "OTT OCT OKT OUT PAZ", "NOV LIS", "DIC DEC DEZ GRU"].map((m) => m.split(" "));
const FIX: Record<string, string> = { "0": "O", "1": "I", "5": "S", "6": "G", "8": "B", "4": "A" };
function monthOf(word: string): number {
  const w = plain(word).replace(/[014568]/g, (c) => FIX[c]).replace(/[^A-Z]/g, "");
  if (w.startsWith("JUIL")) return 7;
  const at = MONTHS.findIndex((m) => m.includes(w.slice(0, 3))) + 1;
  // «GIUJUN», «MARIMAR»: due lingue attaccate, la barra letta come una lettera o sparita. Anche la seconda deve essere un mese.
  if (w.length > 4 && !MONTHS.some((m) => m.includes(w.slice(3, 6)) || m.includes(w.slice(4, 7)))) return FULL.test(w) ? at : 0;
  return at;
}
const FULL = /^(GENNAIO|FEBBRAIO|MARZO|APRILE|MAGGIO|GIUGNO|LUGLIO|AGOSTO|SETTEMBRE|OTTOBRE|NOVEMBRE|DICEMBRE|JANUARY|FEBRUARY|MARCH|APRIL|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)$/;
const D = (s: string) => s.replace(/[OQ]/g, "0").replace(/[IL|]/g, "1").replace(/S/g, "5").replace(/B/g, "8").replace(/Z/g, "2");

/** Tutte le date scritte nel testo: «14 GIU/JUN 2021», «17 APR /AVR 20», «14.06.2021». */
export function datesIn(text: string): string[] {
  const t = plain(text);
  const out: string[] = [];
  const add = (d: string, m: number, y: string) => {
    const day = Number(D(d));
    let year = Number(D(y));
    if (y.length === 2) year += year > 60 ? 1900 : 2000;
    if (!m || m > 12 || !day || day > 31 || year < 1900 || year > 2100) return;
    const iso = `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    if (new Date(iso + "T00:00:00Z").getUTCDate() === day && !out.includes(iso)) out.push(iso);
  };
  for (const m of t.matchAll(/(?<![A-Z0-9])([0-3OIQ|L][0-9OILSBZQ|])[ .,-]*([A-Z0-9]{3,9})\.?(?: ?[/|\\1I] ?[A-Z0-9]{3,5}\.?)?[ .,-]*((?:19|20|2O|I9|1S)[0-9OILSBZQ|]{2}|[0-9OILSBZ]{2})(?![A-Z0-9])/g)) add(m[1], monthOf(m[2]), m[3]);
  for (const m of t.matchAll(/(?<!\d)(\d{2})[ ./-]{1,2}(\d{2})[ ./-]{1,2}((?:19|20)\d{2})(?!\d)/g)) add(m[1], Number(m[2]), m[3]);
  return out;
}

const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400_000);
/** Data di rilascio: l'unica data della pagina che non è né nascita né scadenza e che viene prima della scadenza di dieci anni al massimo. */
export function issueDate(dates: string[], birth: string | null, expiry: string | null, today = new Date()): string | null {
  const now = today.toISOString().slice(0, 10);
  const fits = dates.filter((d) => d !== birth && d !== expiry && d <= now && (!birth || d >= birth) && (!expiry || (days(d, expiry) > 25 && days(d, expiry) < 4020)));
  if (fits.length < 2) return fits[0] ?? null;
  // più d'una (una cifra letta in due modi): vince quella a distanza di anni esatti dalla scadenza
  const exact = fits.filter((d) => expiry && [3, 5, 10].some((y) => Math.abs(days(`${Number(d.slice(0, 4)) + y}${d.slice(4)}`, expiry)) <= 1));
  return exact.length === 1 ? exact[0] : null;
}

const ODD: Record<string, number> = Object.fromEntries([..."0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((c, i) => [c, [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23][i]]));
export function fiscalCodeOk(cf: string): boolean {
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-EHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf)) return false;
  let t = 0;
  for (let i = 0; i < 15; i++) {
    const c = cf[i];
    t += i % 2 === 0 ? ODD[c] : /\d/.test(c) ? Number(c) : c.charCodeAt(0) - 65;
  }
  return String.fromCharCode(65 + (t % 26)) === cf[15];
}
const CF_LETTER = [0, 1, 2, 3, 4, 5, 8, 11, 15];
export function fiscalCodeIn(text: string): string | null {
  const t = plain(text).replace(/[^A-Z0-9 ]/g, " ");
  for (const m of t.matchAll(/[A-Z0-9]{16}/g)) {
    const cf = [...m[0]].map((c, i) => (CF_LETTER.includes(i) ? (FIX[c] ?? (c === "2" ? "Z" : c)) : D(c === "G" ? "6" : c))).join("");
    if (fiscalCodeOk(m[0])) return m[0];
    if (fiscalCodeOk(cf)) return cf;
  }
  return null;
}

function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const title = (s: string) => s.toLowerCase().replace(/(^|[ '(-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/\b(Di|Del|Della|Dei|Degli|Delle|In|Al|Alla|Sul|Sulla|Nell|Dell|Sull|Con|E|Da|La|Lo|Le)\b(?=[ '])/g, (w, _x, at) => (at ? w.toLowerCase() : w));

/** «ROMA (RM)»: il comune si riconosce nell'elenco ufficiale, anche con una lettera letta male. */
function comuneIn(text: string, comuni: Comune[]): string | null {
  const t = plain(text).replace(/[{[]/g, "(").replace(/[}\]]/g, ")");
  for (const m of t.matchAll(/([A-Z0-9][A-Z0-9' .-]{1,45}?) ?\( ?([A-Z0-9]{2}) ?[)IJ1]/g)) {
    const prov = m[2].replace(/[014568]/g, (c) => FIX[c]);
    const words = m[1].replace(/[014568]/g, (c) => FIX[c]).trim().split(/ +/);
    const here = comuni.filter((c) => c[2] === prov);
    let best: { name: string; d: number; n: number } | null = null;
    // prima del nome può esserci altro («M ROMA (RM)»): si provano le ultime parole, dalle più lunghe
    for (let n = Math.min(words.length, 7); n > 0; n--) {
      const said = bare(words.slice(-n).join(""));
      const max = said.length < 5 ? 0 : said.length < 9 ? 1 : 2;
      for (const c of here) {
        const d = distance(said, bare(c[1]), max);
        if (d <= max && (!best || d < best.d)) best = { name: c[1], d, n };
      }
      if (best?.d === 0) break;
    }
    if (best) return `${best.name} (${prov})`;
  }
  return null;
}

/** «ROMARM», «SANGIOVANNIROTONDOCFG»: comune e provincia attaccati, come li vede chi legge le righe «<<<». Solo se combaciano per intero. */
function comuneGlued(rows: string[], comuni: Comune[]): string | null {
  const said = new Set(rows.flatMap((row) => [bare(row), bare(row).replace(/^[A-Z]?[MF]/, ""), bare(row).replace(/^[MF]/, "")]).filter((x) => x.length > 5));
  const hit = comuni.find((c) => c[2].length === 2 && (said.has(bare(c[1]) + c[2]) || said.has(`${bare(c[1])}C${c[2]}`)));
  return hit ? `${hit[1]} (${hit[2]})` : null;
}

/** Nei passaporti il luogo di nascita sta sulla stessa riga del sesso: «F  MANCHESTER». */
function afterSex(lines: Line[], sex: string | null): string | null {
  if (!sex) return null;
  for (const l of lines) {
    const at = l.findIndex((w) => new RegExp(`^${sex}[a-z.,]?$`).test(w.text));
    if (at < 0 || at > 2) continue;
    const got: Word[] = [];
    for (const w of l.slice(at + 1)) {
      if (got.length && w.x0 - got[got.length - 1].x1 > (w.y1 - w.y0) * 2.2) break;
      got.push(w);
    }
    const said = text(got).replace(/[^\p{L}'’() -]/gu, " ").replace(/ +/g, " ").trim();
    if (bare(said).length >= 4 && said === said.toUpperCase() && !LABEL.test(plain(said))) return said;
  }
  return null;
}

const text = (l: Line) => l.map((w) => w.text).join(" ");
const PLACE = /LUOGO|PLACE\s*OF\s*B|LIEU\s*DE\s*N|LUGAR\s*DE\s*N|GEBURTSORT/;
const HOME = /RESIDEN|INDIRIZZO/;
const LABEL = /[A-Z]{3,}\s*\/\s*[A-Z]|DATE|DATA|SURNAME|NATIONAL|AUTHORITY|AUTORIT|SCADENZA|RILASCIO|COGNOME|SESSO|\(\d+\)/;

/** Il valore scritto sotto la sua etichetta: le parole della riga dopo che partono da lì, fino al primo spazio largo. */
function under(lines: Line[], label: RegExp): string | null {
  for (let i = 0; i < lines.length; i++) {
    const words = lines[i];
    if (!label.test(plain(text(words)))) continue;
    const at = words.findIndex((w, k) => label.test(plain(text(words.slice(k, k + 4)))) && !label.test(plain(text(words.slice(k + 1, k + 5)))));
    const x = words[Math.max(0, at)].x0;
    const h = words[0].y1 - words[0].y0;
    const low = Math.max(...words.map((w) => w.y1));
    for (const next of lines) {
      const top = Math.min(...next.map((w) => w.y0));
      if (next === words || top < low - h || top > low + h * 5) continue;
      const from = next.filter((w) => w.x1 > x - h);
      const got: Word[] = [];
      for (const w of from) {
        if (got.length && w.x0 - got[got.length - 1].x1 > (w.y1 - w.y0) * 2.2) break;
        got.push(w);
      }
      const said = text(got).replace(/[^\p{L}\p{N}'’(),./ -]/gu, " ").replace(/ +/g, " ").trim();
      if (bare(said).length >= 3 && !LABEL.test(plain(said))) return said;
    }
  }
  return null;
}

export function readPage(lines: Line[], mrz: Mrz | null, comuni: Comune[], today = new Date(), glued: string[] = []): PageData {
  const rows = lines.map(text);
  const all = rows.join("\n");
  const fiscalCode = fiscalCodeIn(all);
  const cfOk = fiscalCode && (!mrz?.birth || fiscalCode.slice(6, 8) === mrz.birth.slice(2, 4));
  const bornCode = cfOk ? fiscalCode.slice(11, 15) : null;
  let birthPlace: string | null = null;
  for (const row of rows) {
    if (birthPlace || /\d{5}|\bVIA\b|\bPIAZZA\b|QUESTURA/.test(plain(row))) continue;
    birthPlace = comuneIn(row, comuni);
  }
  birthPlace ??= comuneGlued(glued, comuni);
  if (!birthPlace && bornCode) {
    const c = comuni.find((x) => x[0] === bornCode);
    if (c) birthPlace = `${c[1]} (${c[2]})`;
  }
  if (!birthPlace) {
    const said = (under(lines, PLACE) ?? (mrz?.passport ? afterSex(lines, mrz.sex) : null))?.replace(/\d.*$/, "").replace(/( \p{L})?[^\p{L})]*$/u, "").trim();
    if (said && bare(said).length >= 3) birthPlace = title(said);
  }
  const home = under(lines, HOME);
  return {
    issued: issueDate(datesIn(all), mrz?.birth ?? null, mrz?.expiry ?? null, today),
    birthPlace,
    fiscalCode: cfOk ? fiscalCode : null,
    address: home && /\d/.test(home) ? title(home) : null,
    // parole con accento o apostrofo: servono a rimettere gli accenti che le righe «<<<» non hanno
    names: [...new Set(rows.join(" ").split(/ +/).filter((w) => /[À-Ý'’"”“]/.test(w.toUpperCase()) && bare(w).length > 1))],
  };
}

const OPEN_END = /^(NICOLO|NICCOLO|NOE|MOSE|GIOSUE|GESU)$/;
/** «NICOLO» + «NICOLO'» letto nella pagina = «Nicolò»; «DANGELO» + «D'ANGELO» = «D'Angelo». */
export function withAccents(name: string, seen: string[]): string {
  const GRAVE: Record<string, string> = { A: "À", E: "È", I: "Ì", O: "Ò", U: "Ù" };
  const fixed = name.split(" ").map((w) => {
    // le virgolette dopo il nome sono un accento letto male o una macchia: valgono solo per i nomi che finiscono davvero con l'accento
    const hit = seen.find((s) => bare(s) === w && (!/["”“]/.test(s) || OPEN_END.test(w)));
    if (!hit) return w;
    const up = hit.toUpperCase().replace(/["”“]/g, "'").replace(/[’`´]/g, "'").replace(/[^A-ZÀ-Ý']/g, "");
    return /[AEIOU]'$/.test(up) ? up.slice(0, -2) + GRAVE[up[up.length - 2]] : up.replace(/^'|'$/g, "");
  });
  return fixed.join(" ").toLowerCase().replace(/(^|[ '-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}
