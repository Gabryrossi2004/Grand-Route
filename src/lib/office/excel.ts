import ExcelJS from "exceljs";
import type { Lang } from "@/lib/i18n";

// Un elenco in un foglio Excel: numeri e date veri (si sommano e si ordinano), filtri nelle colonne, titoli fermi scorrendo.
// Il testo resta sempre testo: un nome che comincia con «=» non diventa una formula.

export type Kind = "text" | "money" | "date" | "number";
export type Column<T> = { title: string; kind?: Kind; width?: number; sum?: boolean; value: (row: T) => string | number | null | undefined };

const MONEY = '#,##0.00 "€"';
const DATE = "dd/mm/yyyy";
/** Excel non ha fusi orari: la data va a mezzanotte UTC, altrimenti slitterebbe di un giorno. */
export const excelDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);
// Excel rifiuta i caratteri di controllo e i testi oltre 32.767 caratteri
// eslint-disable-next-line no-control-regex
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, 32000);

export async function excelFile<T>({ name, agency, columns, rows, totalLabel, lang }: { name: string; agency: string; columns: Column<T>[]; rows: T[]; totalLabel: string; lang: Lang }): Promise<Buffer> {
  const book = new ExcelJS.Workbook();
  book.creator = agency || "Grand Route";
  book.created = new Date();
  const sheet = book.addWorksheet(name, {
    views: [{ state: "frozen", ySplit: 1, xSplit: 1 }],
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: "1:1" },
    headerFooter: { oddFooter: lang === "en" ? "&LGrand Route&RPage &P of &N" : "&LGrand Route&RPagina &P di &N" },
  });
  sheet.columns = columns.map((c) => ({
    width: c.width ?? (c.kind === "money" ? 16 : c.kind === "date" ? 14 : c.kind === "number" ? 10 : 26),
    style: { numFmt: c.kind === "money" ? MONEY : c.kind === "date" ? DATE : c.kind === "number" ? "0" : "@", alignment: { vertical: "top", wrapText: !c.kind || c.kind === "text" } },
  }));

  const head = sheet.getRow(1);
  columns.forEach((c, i) => {
    const cell = head.getCell(i + 1);
    cell.value = c.title;
    cell.numFmt = "General";
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF233C5E" } };
    cell.alignment = { vertical: "middle", wrapText: true, horizontal: c.kind === "money" || c.kind === "number" ? "right" : "left" };
  });
  head.height = 30;

  for (const row of rows) {
    sheet.addRow(columns.map((c) => {
      const v = c.value(row);
      if (v === null || v === undefined || v === "") return null;
      if (c.kind === "date") return excelDate(String(v));
      return c.kind === "money" || c.kind === "number" ? Number(v) : clean(String(v));
    }));
  }

  const last = rows.length + 1;
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: last, column: columns.length } };
  if (rows.length && columns.some((c) => c.sum)) {
    // una riga vuota in mezzo tiene i totali fuori dai filtri; 109 = somma solo le righe visibili
    const total = sheet.getRow(last + 2);
    columns.forEach((c, i) => {
      const cell = total.getCell(i + 1);
      if (i === 0) {
        cell.value = totalLabel;
        cell.numFmt = "General";
      } else if (c.sum) {
        const letter = sheet.getColumn(i + 1).letter;
        const result = Math.round(rows.reduce((s, r) => s + Number(c.value(r) ?? 0), 0) * 100) / 100;
        cell.value = { formula: `SUBTOTAL(109,${letter}2:${letter}${last})`, result };
      }
      cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF233C5E" } };
      cell.border = { top: { style: "thin", color: { argb: "FFC58F2D" } } };
    });
  }
  return Buffer.from(await book.xlsx.writeBuffer());
}
