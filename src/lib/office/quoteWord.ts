import { AlignmentType, BorderStyle, HeadingLevel, Paragraph, Table, TableCell, TableLayoutType, TableRow, TextRun, WidthType, type FileChild } from "docx";
import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { localeFor, type Lang } from "@/lib/i18n";
import { formatEuro } from "@/lib/price";
import { isBlankLine, lineTotals, quoteTotals, type QuickQuote } from "@/lib/quickQuote";
import { BLUE, BROWN, GREY, heading, NO_BORDERS, SAND, TEXT_WIDTH, textLines, TITLE_FONT, wordFile, type WordHead } from "./parts";

// Il preventivo rapido in Word: le stesse colonne della stampa (src/components/sales/QuickQuotePrint.tsx).
// Per il cliente restano solo voce e prezzo: dal netto si ricaverebbe la commissione.

type Text = (key: keyof typeof QUICK_TEXTS, vars?: Record<string, string | number>) => string;

export async function quoteWord({ quote, head, lang, t, forClient, withNotes, today }: { quote: QuickQuote; head: WordHead; lang: Lang; t: Text; forClient: boolean; withNotes: boolean; today: string }): Promise<Buffer> {
  const locale = localeFor(lang);
  const euro = (v: number | null) => (v === null ? "–" : formatEuro(v, locale));
  const percent = (v: number | null) => (v === null ? "–" : `${v.toLocaleString(locale, { maximumFractionDigits: 2 })}%`);
  const lines = quote.lines.filter((l) => !isBlankLine(l));
  const totals = quoteTotals(lines);
  const title = quote.title.trim() || t("untitled");

  const figures = forClient ? [1900] : [1560, 1000, 1560, 1560];
  const widths = [TEXT_WIDTH - figures.reduce((a, b) => a + b, 0), ...figures];
  type Look = { bold?: boolean; color?: string; size?: number };
  const row = (cells: string[], look: Look, line: { size: number; color: string; top?: boolean }, sub?: string) =>
    new TableRow({
      cantSplit: true,
      tableHeader: look.size === 18,
      children: cells.map((text, i) => new TableCell({
        width: { size: widths[i], type: WidthType.DXA },
        borders: { ...NO_BORDERS, [line.top ? "top" : "bottom"]: { style: BorderStyle.SINGLE, size: line.size, color: line.color } },
        margins: { top: 80, bottom: 80, left: i ? 120 : 0, right: 0 },
        children: [
          new Paragraph({ alignment: i ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text, ...look })] }),
          ...(sub && !i ? [new Paragraph({ children: [new TextRun({ text: sub, size: 17, color: GREY })] })] : []),
        ],
      })),
    });

  const table = new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    layout: TableLayoutType.FIXED,
    rows: [
      row(forClient ? [t("item"), t("price")] : [t("item"), t("net"), t("pct"), t("gross"), t("commission")], { bold: true, color: BLUE, size: 18 }, { size: 12, color: BLUE }),
      ...lines.map((l) => {
        const all = lineTotals(l);
        const each = l.qty > 1 ? (forClient ? t("printEachClient", { n: l.qty, gross: euro(l.gross) }) : t("printEach", { n: l.qty, net: euro(l.net), gross: euro(l.gross) })) : undefined;
        return row(forClient ? [l.label || "–", euro(all.gross)] : [l.label || "–", euro(all.net), percent(l.pct), euro(all.gross), euro(all.commission)], {}, { size: 4, color: SAND }, each);
      }),
      row(forClient ? [t("total"), euro(totals.gross)] : [t("total"), euro(totals.net), percent(totals.pct), euro(totals.gross), euro(totals.commission)], { bold: true, color: BLUE }, { size: 12, color: BLUE, top: true }),
    ],
  });

  const day = new Date(`${today}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const children: FileChild[] = [
    new Paragraph({ children: [new TextRun({ text: `${t(forClient ? "printClient" : "printInternal")} · ${day}`, size: 18, color: BROWN })] }),
    new Paragraph({ heading: HeadingLevel.TITLE, spacing: { before: 40, after: 60 }, children: [new TextRun({ text: title, font: TITLE_FONT, bold: true, size: 46, color: BLUE })] }),
    ...(quote.client_name.trim() ? [new Paragraph({ children: [new TextRun({ text: `${t("client")}: ${quote.client_name.trim()}`, color: GREY })] })] : []),
    new Paragraph({ spacing: { after: 160 }, children: [] }),
    table,
  ];
  if (!forClient && totals.incomplete > 0) children.push(new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: t(totals.incomplete === 1 ? "incomplete_one" : "incomplete_other", { n: totals.incomplete }), size: 18 })] }));
  if ((!forClient || withNotes) && quote.notes.trim()) children.push(heading(t("notes")), new Paragraph({ children: textLines(quote.notes.trim()) }));
  return wordFile({ title, head, lang, children });
}
