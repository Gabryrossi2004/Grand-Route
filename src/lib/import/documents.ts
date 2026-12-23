import { decodeText } from "@/lib/import/table";

// Testo di un programma di viaggio in Word, PDF o testo semplice, SENZA AI e dentro il browser.
// Restituisce le righe (una per paragrafo, gli elenchi con «• ») e, se si riconosce, il titolo in grande.

export type DocumentText = { lines: string[]; title: string | null };
export type DocumentError = "doc" | "scan" | "format" | "read" | "empty";

const MAX_CHARS = 400_000;
const tidy = (s: string) => s.replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u00ad\u200b-\u200d\ufeff]/g, "").replace(/\s+/g, " ").trim();
const BULLET = /^(?:[•●▪■◦‣·*✓✔➢➤►○\uf0b7\uf0a7\uf0d8]|[-–—](?=\s))\s*/;
export const isBullet = (l: string) => l.startsWith("• ");
const withBullet = (l: string) => {
  const t = tidy(l);
  return BULLET.test(t) ? `• ${t.replace(BULLET, "")}` : t;
};

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
const unescapeXml = (s: string) =>
  s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (all, hex, dec, name) => {
    if (name) return ENTITIES[name.toLowerCase()];
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });

// ── Word ────────────────────────────────────────────────────────────────────

type WordParagraph = { text: string; size: number; heading: boolean };

function wordParagraphs(xml: string): WordParagraph[] {
  return xml.split("</w:p>").flatMap((p) => {
    const heading = /<w:pStyle w:val="(?:Title|Titolo|Heading1|Titolo1)"/i.test(p);
    const size = Math.max(0, ...[...p.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => Number(m[1])));
    const bullet = (/<w:numPr>/.test(p) || /<w:pStyle w:val="(?:ListBullet|Puntoelenco|Elencopuntato)\d?"/i.test(p)) && !heading;
    const text = unescapeXml(
      p
        .replace(/<w:pPr>[\s\S]*?<\/w:pPr>/g, "")
        .replace(/<w:(?:tab|ptab)\b[^>]*>/g, " ")
        .replace(/<w:(?:br|cr)\b[^>]*>/g, "\n")
        .replace(/<w:noBreakHyphen\/>/g, "-")
        .replace(/<[^>]+>/g, ""),
    );
    return text.split("\n").flatMap((l, i) => {
      const line = withBullet(l);
      return line ? [{ text: bullet && i === 0 && !isBullet(line) ? `• ${line}` : line, size, heading }] : [];
    });
  });
}

const DAY_COLUMN = /^(giorno|giorni|gg|g|day|days|n°?|#)\.?$/i;

export function wordText(xml: string): DocumentText {
  const body = xml
    // testo cancellato, codici dei campi e copie «di riserva» delle caselle di testo
    .replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, "")
    .replace(/<w:del\b[^>]*>[\s\S]*?<\/w:del>/g, "")
    .replace(/<w:(instrText|delText)\b[^>]*>[\s\S]*?<\/w:\1>/g, "");
  const out: WordParagraph[] = [];
  // tabelle «Giorno | Programma» con il solo numero nella prima colonna: «1» diventa «Giorno 1»
  for (const part of body.split(/(<w:tbl>[\s\S]*?<\/w:tbl>)/)) {
    if (!part.startsWith("<w:tbl>")) {
      out.push(...wordParagraphs(part));
      continue;
    }
    let numbered = false;
    part.split("</w:tr>").forEach((row, i) => {
      const cells = row.split("</w:tc>").map(wordParagraphs).filter((c) => c.length);
      if (cells.length === 0) return;
      if (i === 0 && DAY_COLUMN.test(cells[0][0].text)) {
        numbered = true;
        return;
      }
      if (numbered && /^\d{1,2}$/.test(cells[0][0].text)) cells[0][0].text = `Giorno ${cells[0][0].text}`;
      out.push(...cells.flat());
    });
  }
  const first = out.slice(0, 25);
  const biggest = Math.max(0, ...first.map((p) => p.size));
  const title = first.find((p) => p.heading) ?? (biggest >= 28 ? first.find((p) => p.size === biggest) : undefined);
  return { lines: out.map((p) => p.text), title: title?.text ?? null };
}

// ── PDF ─────────────────────────────────────────────────────────────────────

export type PdfItem = { str: string; x: number; y: number; width: number; size: number; eol: boolean };
export type PdfPage = { height: number; items: PdfItem[] };
type PdfLine = { text: string; x: number; right: number; y: number; size: number; margin: boolean };

function pdfLines(page: PdfPage): PdfLine[] {
  const lines: PdfLine[] = [];
  let cur: PdfLine | null = null;
  let broken = true;
  for (const it of page.items) {
    if (!it.str.trim()) {
      if (it.eol) broken = true;
      else if (cur && it.str && !cur.text.endsWith(" ")) cur.text += " ";
      continue;
    }
    if (!cur || broken || Math.abs(it.y - cur.y) > Math.max(2, it.size * 0.45)) {
      // stessa altezza della riga prima: è la cella accanto di una tabella, resta sulla stessa riga
      if (cur && Math.abs(it.y - cur.y) <= 1.5 && it.x >= cur.right - 1) cur.text += ` ${it.str}`;
      else {
        cur = { text: it.str, x: it.x, right: it.x + it.width, y: it.y, size: it.size, margin: it.y < page.height * 0.09 || it.y > page.height * 0.91 };
        lines.push(cur);
      }
    } else cur.text += (it.x - cur.right > it.size * 0.15 && !cur.text.endsWith(" ") ? " " : "") + it.str;
    cur.right = Math.max(cur.right, it.x + it.width);
    cur.size = Math.max(cur.size, it.size);
    broken = it.eol;
  }
  return lines.flatMap((l) => (tidy(l.text) ? [{ ...l, text: tidy(l.text) }] : []));
}

const PAGE_NUMBER = /^(?:pag(?:ina|e)?\.?\s*)?\d{1,3}(?:\s*(?:\/|di|of|-)\s*\d{1,3})?$/i;

export function pdfText(pages: PdfPage[]): DocumentText {
  const all = pages.map(pdfLines);
  // intestazioni e piè di pagina ripetuti, numeri di pagina
  const key = (l: PdfLine) => l.text.replace(/\d+/g, "#").toLowerCase();
  const seen = new Map<string, number>();
  for (const page of all) for (const k of new Set(page.filter((l) => l.margin).map(key))) seen.set(k, (seen.get(k) ?? 0) + 1);
  const repeated = (l: PdfLine) => l.margin && (PAGE_NUMBER.test(l.text) || (seen.get(key(l)) ?? 0) >= Math.max(2, pages.length * 0.5));

  const out: string[] = [];
  let prev: (PdfLine & { page: number; full: boolean }) | null = null;
  all.forEach((page, n) => {
    const kept = page.filter((l) => !repeated(l));
    const right = Math.max(0, ...kept.filter((l) => l.text.length > 25).map((l) => l.right));
    for (const l of kept) {
      const bullet = BULLET.test(l.text);
      // riga andata a capo solo perché finiva lo spazio: si riattacca al paragrafo
      const sameBlock =
        prev !== null &&
        prev.full &&
        !bullet &&
        Math.abs(prev.size - l.size) < 0.6 &&
        (prev.page !== n ? /^[a-zà-ÿ(]/.test(l.text) : prev.y - l.y > 0 && prev.y - l.y < l.size * 2.1);
      if (sameBlock) {
        const last = out[out.length - 1];
        out[out.length - 1] = /[a-zà-ÿ]-$/.test(last) && /^[a-zà-ÿ]/.test(l.text) ? last.slice(0, -1) + l.text : `${last} ${l.text}`;
      } else out.push(withBullet(l.text));
      prev = { ...l, page: n, full: l.right > right * 0.86 && l.text.length > 25 };
    }
  });

  const front = (all[0] ?? []).filter((l) => !repeated(l));
  const body = [...front].map((l) => l.size).sort((a, b) => a - b)[Math.floor(front.length / 2)] ?? 0;
  const biggest = Math.max(0, ...front.filter((l) => /[a-zà-ÿ]{3}/i.test(l.text)).map((l) => l.size));
  const start = front.findIndex((l) => l.size === biggest);
  let title: string | null = null;
  if (biggest > body * 1.25 && start >= 0) {
    let end = start + 1;
    while (end < front.length && end < start + 3 && Math.abs(front[end].size - biggest) < 0.5) end++;
    title = front.slice(start, end).map((l) => l.text).join(" ");
  }
  return { lines: out, title };
}

async function readPdf(data: ArrayBuffer): Promise<DocumentText> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const pages: PdfPage[] = [];
  let chars = 0;
  for (let n = 1; n <= Math.min(pdf.numPages, 150) && chars < MAX_CHARS; n++) {
    const page = await pdf.getPage(n);
    const [, y0, , y1] = page.view;
    const { items } = await page.getTextContent();
    const list: PdfItem[] = [];
    for (const i of items) {
      if (!("str" in i)) continue;
      chars += i.str.length;
      list.push({ str: i.str, x: i.transform[4], y: i.transform[5] - y0, width: i.width, size: Math.hypot(i.transform[2], i.transform[3]) || i.height, eol: i.hasEOL });
    }
    pages.push({ height: y1 - y0, items: list });
  }
  return pdfText(pages);
}

// ── File ────────────────────────────────────────────────────────────────────

export const DOCUMENT_FILE = /\.(docx?|pdf|txt|md|rtf|odt|pages)$/i;

export async function readDocumentFile(file: File): Promise<DocumentText | { error: DocumentError }> {
  let doc: DocumentText;
  let pdf = false;
  try {
    const data = await file.arrayBuffer();
    const head = new Uint8Array(data.slice(0, 1024));
    const start = String.fromCharCode(...head);
    if (head[0] === 0xd0 && head[1] === 0xcf) return { error: "doc" };
    if (start.includes("%PDF-")) {
      pdf = true;
      doc = await readPdf(data);
    } else if (start.startsWith("PK")) {
      const JSZip = (await import("jszip")).default;
      const xml = await (await JSZip.loadAsync(data)).file("word/document.xml")?.async("string");
      if (!xml) return { error: "format" };
      doc = wordText(xml);
    } else if (start.startsWith("{\\rtf")) return { error: "format" };
    else if (/\.(txt|md)$/i.test(file.name) || file.type.startsWith("text/")) doc = { lines: decodeText(data).split(/\r\n|\r|\n/).map(withBullet), title: null };
    else return { error: "format" };
  } catch (error) {
    console.error("[importa] lettura documento", error);
    return { error: "read" };
  }
  const chars = doc.lines.reduce((n, l) => n + l.length, 0);
  // un PDF fatto di sole immagini non ha testo da leggere
  if (chars < 40) return { error: pdf ? "scan" : "empty" };
  if (chars > MAX_CHARS) doc.lines = doc.lines.join("\n").slice(0, MAX_CHARS).split("\n");
  return doc;
}
