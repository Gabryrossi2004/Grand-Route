import {
  AlignmentType, BorderStyle, Document, Footer, Header, ImageRun, LevelFormat, LineRuleType, Packer, PageNumber, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun, VerticalAlignTable, WidthType,
  type FileChild, type ITableCellBorders,
} from "docx";
import type { Lang } from "@/lib/i18n";

// I pezzi comuni dei documenti Word: la carta intestata «Classica» delle stampe (src/components/print/PrintLetterhead.tsx),
// con gli stessi colori, e caratteri che ogni computer con Office ha già.

export const BLUE = "233C5E";
export const GOLD = "C58F2D";
export const BROWN = "8A5A12";
export const GREY = "4D5A6D";
export const INK = "1D2B40";
export const SAND = "E6D7BB";
export const LINK = "1D4ED8";
export const TITLE_FONT = "Georgia";
const TEXT_FONT = "Calibri";

/** Una foto già pronta per il documento: Word legge solo JPEG e PNG. */
export type Picture = { data: Buffer; type: "jpg" | "png"; width: number; height: number };

const mm = (v: number) => Math.round(v * 56.6929); // in ventesimi di punto
export const px = (v: number) => Math.round((v / 25.4) * 96); // le immagini si misurano in pixel a 96 dpi
const PAGE = { width: mm(210), height: mm(297), side: mm(18) };
/** Larghezza utile del foglio. */
export const TEXT_WIDTH = PAGE.width - PAGE.side * 2;
export const TEXT_MM = 174;

const NONE = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
export const NO_BORDERS: ITableCellBorders = { top: NONE, bottom: NONE, left: NONE, right: NONE };

export function image(p: Picture, maxWidthMm: number, maxHeightMm: number): ImageRun {
  const scale = Math.min(px(maxWidthMm) / p.width, px(maxHeightMm) / p.height);
  return new ImageRun({ type: p.type, data: p.data, transformation: { width: Math.max(1, Math.round(p.width * scale)), height: Math.max(1, Math.round(p.height * scale)) } });
}

/** Più righe in un paragrafo solo. */
export const textLines = (text: string, style: { color?: string; size?: number; bold?: boolean } = {}) => text.split(/\r?\n/).map((line, i) => new TextRun({ text: line, ...style, ...(i ? { break: 1 } : {}) }));

export const heading = (text: string, before = 280) =>
  new Paragraph({ keepNext: true, spacing: { before, after: 100 }, children: [new TextRun({ text, font: TITLE_FONT, bold: true, size: 26, color: BLUE })] });

export const small = (text: string) => new Paragraph({ keepNext: true, spacing: { before: 160, after: 40 }, children: [new TextRun({ text, bold: true, size: 18, color: BROWN })] });

/** Una tabella semplice con i bordi sottili: quelle scritte dall'agenzia nelle descrizioni. */
export function grid(rows: { cells: Paragraph[][]; head: boolean }[], columns: number): Table {
  const width = Math.floor(TEXT_WIDTH / columns);
  const line = { style: BorderStyle.SINGLE, size: 4, color: SAND } as const;
  return new Table({
    width: { size: width * columns, type: WidthType.DXA },
    columnWidths: Array(columns).fill(width),
    layout: TableLayoutType.FIXED,
    rows: rows.map(
      (r) =>
        new TableRow({
          tableHeader: r.head,
          cantSplit: true,
          children: Array.from({ length: columns }, (_, i) => new TableCell({
            width: { size: width, type: WidthType.DXA },
            borders: { top: line, bottom: line, left: line, right: line },
            margins: { top: 60, bottom: 40, left: 90, right: 90 },
            ...(r.head ? { shading: { type: ShadingType.CLEAR, fill: "FAF3E6", color: "auto" } } : {}),
            children: r.cells[i]?.length ? r.cells[i] : [new Paragraph("")],
          })),
        }),
    ),
  });
}

export type WordHead = { name: string; contacts: string; logo: Picture | null };

function letterhead(head: WordHead): Header {
  // il logo e il nome a sinistra, i contatti a destra, sotto la doppia riga oro
  const logoMm = head.logo ? Math.min(45, (head.logo.width / head.logo.height) * 18) : 0;
  const left = logoMm ? mm(logoMm + 4) : 0;
  const right = head.contacts ? mm(62) : 0;
  const cell = (width: number, child: Paragraph) => new TableCell({ width: { size: width, type: WidthType.DXA }, borders: NO_BORDERS, verticalAlign: VerticalAlignTable.CENTER, margins: { left: 0, right: 60 }, children: [child] });
  const middle = TEXT_WIDTH - left - right;
  const cells = [
    ...(head.logo ? [cell(left, new Paragraph({ children: [image(head.logo, 45, 18)] }))] : []),
    cell(middle, new Paragraph({ children: [new TextRun({ text: head.name, font: TITLE_FONT, bold: true, size: 38, color: BLUE })] })),
    ...(head.contacts ? [cell(right, new Paragraph({ alignment: AlignmentType.RIGHT, children: textLines(head.contacts, { size: 17, color: GREY }) }))] : []),
  ];
  return new Header({
    children: [
      new Table({
        width: { size: TEXT_WIDTH, type: WidthType.DXA },
        columnWidths: [...(left ? [left] : []), middle, ...(right ? [right] : [])],
        layout: TableLayoutType.FIXED,
        borders: { ...NO_BORDERS, insideHorizontal: NONE, insideVertical: NONE },
        rows: [new TableRow({ children: cells })],
      }),
      new Paragraph({ spacing: { before: 60, after: 240, line: 120, lineRule: LineRuleType.EXACT }, border: { bottom: { style: BorderStyle.DOUBLE, size: 6, color: GOLD, space: 1 } }, children: [] }),
    ],
  });
}

function footer(name: string, lang: Lang): Footer {
  const [page, of] = lang === "en" ? ["Page ", " of "] : ["Pagina ", " di "];
  const style = { size: 16, color: GREY };
  return new Footer({
    children: [
      new Paragraph({
        border: { top: { style: BorderStyle.SINGLE, size: 4, color: GOLD, space: 6 } },
        tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }],
        children: [new TextRun({ text: `${name}\t`, ...style }), new TextRun({ children: [page, PageNumber.CURRENT, of, PageNumber.TOTAL_PAGES], ...style })],
      }),
    ],
  });
}

const levels = (format: (typeof LevelFormat)[keyof typeof LevelFormat], text: (n: number) => string) =>
  [0, 1, 2, 3].map((level) => ({ level, format, text: text(level), alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360 * (level + 1), hanging: 260 } } } }));

/** Il documento finito: carta intestata sul primo foglio, nome e numero di pagina in fondo a tutti. */
export async function wordFile({ title, head, lang, children }: { title: string; head: WordHead; lang: Lang; children: FileChild[] }): Promise<Buffer> {
  const foot = footer(head.name, lang);
  const doc = new Document({
    title,
    creator: head.name || "Grand Route",
    lastModifiedBy: head.name || "Grand Route",
    features: { updateFields: false },
    styles: { default: { document: { run: { font: TEXT_FONT, size: 21, color: INK, language: { value: lang === "en" ? "en-GB" : "it-IT" } }, paragraph: { spacing: { line: 264, lineRule: LineRuleType.AUTO } } } } },
    numbering: { config: [{ reference: "punti", levels: levels(LevelFormat.BULLET, () => "•") }, { reference: "numeri", levels: levels(LevelFormat.DECIMAL, (n) => `%${n + 1}.`) }] },
    sections: [
      {
        properties: { titlePage: true, page: { size: { width: PAGE.width, height: PAGE.height }, margin: { top: mm(16), bottom: mm(18), left: PAGE.side, right: PAGE.side, header: mm(11), footer: mm(9) } } },
        headers: { first: letterhead(head), default: new Header({ children: [new Paragraph("")] }) },
        footers: { first: foot, default: footer(head.name, lang) },
        children,
      },
    ],
  });
  return Packer.toBuffer(doc);
}
