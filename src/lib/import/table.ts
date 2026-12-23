// Lettura di file Excel e CSV esportati da altri programmi, SENZA AI e dentro il browser:
// il file resta sul computer dell'agente, al server arrivano solo le righe che conferma.

export type Table = { headers: string[]; rows: string[][] };
export type TableError = "xls" | "format" | "empty" | "read" | "tooMany";
export type DateOrder = "dmy" | "mdy";

export const MAX_IMPORT_ROWS = 3000;

/** Testo semplice per i confronti: minuscolo, senza accenti e segni. */
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** I CSV di Excel in Italia sono spesso in Windows-1252, non in UTF-8: si prova il primo e, se non torna, il secondo. */
export function decodeText(bytes: ArrayBuffer | Uint8Array): string {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data[0] === 0xff && data[1] === 0xfe) return new TextDecoder("utf-16le").decode(data).replace(/^\uFEFF/, "");
  if (data[0] === 0xfe && data[1] === 0xff) return new TextDecoder("utf-16be").decode(data).replace(/^\uFEFF/, "");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(data).replace(/^\uFEFF/, "");
  } catch {
    return new TextDecoder("windows-1252").decode(data);
  }
}

function splitCsv(text: string, sep: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell.trim() === "") {
      quoted = true;
      cell = "";
    } else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** CSV con virgola, punto e virgola, tabulazione o barra: vince il separatore che dà più colonne in modo regolare. */
export function parseCsv(text: string): string[][] {
  // Excel può scrivere «sep=;» nella prima riga
  const declared = text.match(/^sep=(.)\r?\n/i);
  if (declared) return splitCsv(text.slice(declared[0].length), declared[1]);
  let best: { rows: string[][]; score: number } | null = null;
  for (const sep of [";", ",", "\t", "|"]) {
    const rows = splitCsv(text.slice(0, 20000), sep).slice(0, 30).filter((r) => r.some((c) => c.trim()));
    if (rows.length === 0) continue;
    const counts = new Map<number, number>();
    for (const r of rows) counts.set(r.length, (counts.get(r.length) ?? 0) + 1);
    const [cols, times] = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
    const score = cols === 1 ? 0 : (times / rows.length) * 100 + Math.min(cols, 40);
    if (!best || score > best.score) best = { rows: splitCsv(text, sep), score };
  }
  return best?.rows ?? [];
}

type XlsxCell = { value: unknown };

function xlsxText(value: unknown): string {
  if (value == null) return "";
  // le date di Excel non hanno fuso orario: si leggono in UTC, altrimenti possono slittare di un giorno
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    const iso = value.toISOString();
    if (iso.startsWith("1899-12-3")) return iso.slice(11, 16); // cella con la sola ora
    return iso.slice(11, 16) === "00:00" ? iso.slice(0, 10) : `${iso.slice(0, 10)} ${iso.slice(11, 16)}`;
  }
  if (typeof value === "object") {
    const v = value as { result?: unknown; text?: unknown; richText?: { text: string }[]; error?: unknown };
    if (Array.isArray(v.richText)) return v.richText.map((p) => p.text).join("");
    if (v.error) return "";
    if (v.text != null) return xlsxText(v.text);
    if (v.result != null) return xlsxText(v.result);
    return "";
  }
  return String(value);
}

async function readXlsx(data: ArrayBuffer): Promise<string[][]> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(data);
  // il foglio con più righe: spesso il primo è una copertina o una legenda
  let sheet = wb.worksheets[0];
  for (const ws of wb.worksheets) if (ws.actualRowCount > (sheet?.actualRowCount ?? 0)) sheet = ws;
  if (!sheet) return [];
  const out: string[][] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const cells: string[] = [];
    for (let c = 1; c <= Math.min(sheet.columnCount, 120); c++) cells.push(xlsxText((row.getCell(c) as XlsxCell).value));
    out.push(cells);
  });
  return out;
}

const clean = (v: string) => v.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/^'+(?=[+\d])/, "").trim();

/**
 * Riga delle intestazioni: sopra possono esserci titolo, filtri, data di stampa. Vince la riga con più colonne riconosciute;
 * se nessuna lo è, la prima riga con almeno due celle piene di solo testo.
 */
export function toTable(raw: string[][], recognised: (header: string) => boolean): Table | null {
  const grid = raw.map((r) => r.map(clean)).filter((r) => r.some(Boolean));
  if (grid.length === 0) return null;
  let at = -1;
  let best = 0;
  for (let i = 0; i < Math.min(grid.length, 20); i++) {
    const n = grid[i].filter((c) => c && c.length < 60 && recognised(c)).length;
    if (n > best) {
      best = n;
      at = i;
    }
  }
  const width = Math.max(...grid.slice(0, 200).map((r) => r.length));
  const hasHeader = at >= 0;
  const headerRow = hasHeader ? grid[at] : [];
  const body = (hasHeader ? grid.slice(at + 1) : grid).filter(
    // intestazioni ripetute a ogni pagina di stampa
    (r) => !hasHeader || r.join("|") !== headerRow.join("|"),
  );
  // colonne del tutto vuote: via
  const keep: number[] = [];
  for (let c = 0; c < width; c++) if (body.some((r) => r[c])) keep.push(c);
  return {
    headers: keep.map((c) => headerRow[c] || ""),
    rows: body.map((r) => keep.map((c) => r[c] ?? "")),
  };
}

export async function readTableFile(file: File, recognised: (header: string) => boolean): Promise<Table | { error: TableError }> {
  const name = file.name.toLowerCase();
  let raw: string[][];
  try {
    const data = await file.arrayBuffer();
    const head = new Uint8Array(data.slice(0, 8));
    const isZip = head[0] === 0x50 && head[1] === 0x4b;
    const isOle = head[0] === 0xd0 && head[1] === 0xcf;
    if (isOle) return { error: "xls" };
    if (isZip) {
      if (!/\.xls[xm]$/.test(name)) return { error: "format" };
      raw = await readXlsx(data);
    } else if (/\.(csv|txt|tsv)$/.test(name) || file.type.startsWith("text/")) raw = parseCsv(decodeText(data));
    else if (name.endsWith(".xls")) return { error: "xls" };
    else return { error: "format" };
  } catch (error) {
    console.error("[importa] lettura file", error);
    return { error: "read" };
  }
  const table = toTable(raw, recognised);
  if (!table || table.rows.length === 0 || table.headers.length === 0) return { error: "empty" };
  if (table.rows.length > MAX_IMPORT_ROWS) return { error: "tooMany" };
  return table;
}

// ── Date ────────────────────────────────────────────────────────────────────

export const MONTHS: Record<string, number> = {};
[
  ["gennaio", "gen", "january", "jan"],
  ["febbraio", "feb", "february"],
  ["marzo", "mar", "march"],
  ["aprile", "apr", "april"],
  ["maggio", "mag", "may"],
  ["giugno", "giu", "june", "jun"],
  ["luglio", "lug", "july", "jul"],
  ["agosto", "ago", "august", "aug"],
  ["settembre", "set", "sett", "september", "sep", "sept"],
  ["ottobre", "ott", "october", "oct"],
  ["novembre", "nov", "november"],
  ["dicembre", "dic", "december", "dec"],
].forEach((names, i) => names.forEach((n) => (MONTHS[n] = i + 1)));

const pad = (n: number) => String(n).padStart(2, "0");

export function isoIfReal(y: number, m: number, d: number): string | null {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null;
}

const NUMERIC = /^(\d{1,2})[/.\-\s](\d{1,2})[/.\-\s](\d{4}|\d{2})(?=$|[\sT,])/;

/** Giorno/mese o mese/giorno: lo dicono le date con un numero oltre il 12. Senza prove, «sure» è falso e sceglie l'agente. */
export function guessDateOrder(values: string[], fallback: DateOrder): { order: DateOrder; sure: boolean; numeric: boolean } {
  let dmy = 0;
  let mdy = 0;
  let numeric = false;
  for (const v of values) {
    const m = v.trim().match(NUMERIC);
    if (!m) continue;
    numeric = true;
    if (Number(m[1]) > 12 && Number(m[2]) <= 12) dmy++;
    else if (Number(m[2]) > 12 && Number(m[1]) <= 12) mdy++;
  }
  if (dmy === 0 && mdy === 0) return { order: fallback, sure: !numeric, numeric };
  return { order: dmy >= mdy ? "dmy" : "mdy", sure: dmy === 0 || mdy === 0, numeric };
}

/** Data in AAAA-MM-GG, o null se non è una data vera. Gli anni a due cifre: nel passato per le nascite, nel 2000 per il resto. */
export function parseDate(raw: string, order: DateOrder, kind: "birth" | "other" = "other", thisYear = new Date().getFullYear()): string | null {
  const v = raw.trim();
  if (!v) return null;
  let m = v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?=$|[\sT])/);
  if (m) return isoIfReal(Number(m[1]), Number(m[2]), Number(m[3]));
  const year = (y: string) => {
    if (y.length === 4) return Number(y);
    const n = 2000 + Number(y);
    return kind === "birth" && n > thisYear ? n - 100 : n;
  };
  m = v.match(NUMERIC);
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), year(m[3])];
    return order === "dmy" ? isoIfReal(y, b, a) : isoIfReal(y, a, b);
  }
  m = v.match(/^(?:[a-zà-ú]+\.?,?\s+)?(\d{1,2})(?:st|nd|rd|th|°|º)?[\s-]+([a-zà-ú]+)\.?,?[\s-]+(\d{4}|\d{2})\b/i);
  if (m && MONTHS[norm(m[2])]) return isoIfReal(year(m[3]), MONTHS[norm(m[2])], Number(m[1]));
  m = v.match(/^(?:[a-zà-ú]+\.?,?\s+)?([a-zà-ú]+)\.?[\s-]+(\d{1,2})(?:st|nd|rd|th)?,?[\s-]+(\d{4})\b/i);
  if (m && MONTHS[norm(m[1])]) return isoIfReal(Number(m[3]), MONTHS[norm(m[1])], Number(m[2]));
  // numero di serie di Excel (giorni dal 30/12/1899)
  if (/^\d{4,5}(\.0+)?$/.test(v)) {
    const n = Number(v);
    if (n > 3650 && n < 73050) return new Date(Date.UTC(1899, 11, 30) + n * 86400000).toISOString().slice(0, 10);
  }
  return null;
}
