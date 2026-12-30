import { AlignmentType, BorderStyle, ExternalHyperlink, HeadingLevel, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TabStopType, TextRun, WidthType, type FileChild, type ParagraphChild } from "docx";
import { activityTypes, detailFieldLabel, labelIn, visibleDetailEntries } from "@/lib/activityTypes";
import { activityLabel, detailLabel, localeFor, translate, type Lang, type TKey, type Vars } from "@/lib/i18n";
import { formatEuro, getDisplayPrice } from "@/lib/price";
import type { Activity, Trip, TripDay } from "@/lib/types";
import { htmlBlocks } from "./html";
import { BLUE, BROWN, GOLD, GREY, heading, image, LINK, NO_BORDERS, small, TEXT_MM, TEXT_WIDTH, textLines, TITLE_FONT, wordFile, type Picture, type WordHead } from "./parts";

// L'itinerario in Word: quello che vede il cliente (src/components/TripItineraryView.tsx), niente di interno.

export type WordActivity = Activity & { photos: { picture: Picture; credit: string | null }[] };
export type WordDay = TripDay & { activities: WordActivity[] };

const PER_ROW = 4;

/** I collegamenti scritti nei dettagli restano cliccabili. */
const withLinks = (text: string): ParagraphChild[] =>
  text.split(/(https?:\/\/[^\s<>"]+)/).filter(Boolean).map((part) =>
    /^https?:\/\//.test(part)
      ? new ExternalHyperlink({ link: part, children: [new TextRun({ text: part, size: 18, color: LINK, underline: {} })] })
      : new TextRun({ text: part, size: 18, color: GREY }));

function photoRows(photos: WordActivity["photos"], lang: Lang): FileChild[] {
  if (!photos.length) return [];
  const width = Math.floor(TEXT_WIDTH / PER_ROW);
  const rows = Array.from({ length: Math.ceil(photos.length / PER_ROW) }, (_, r) => photos.slice(r * PER_ROW, (r + 1) * PER_ROW));
  const credits = [...new Set(photos.map((p) => p.credit?.trim()).filter(Boolean))].join(" · ");
  return [
    new Table({
      width: { size: width * PER_ROW, type: WidthType.DXA },
      columnWidths: Array(PER_ROW).fill(width),
      layout: TableLayoutType.FIXED,
      rows: rows.map((row) => new TableRow({
        cantSplit: true,
        children: Array.from({ length: PER_ROW }, (_, i) => new TableCell({
          width: { size: width, type: WidthType.DXA },
          borders: NO_BORDERS,
          margins: { top: 40, bottom: 40, left: 0, right: 80 },
          children: [new Paragraph({ children: row[i] ? [image(row[i].picture, TEXT_MM / PER_ROW - 2, TEXT_MM / PER_ROW - 2)] : [] })],
        })),
      })),
    }),
    new Paragraph({ spacing: { after: 60 }, children: credits ? [new TextRun({ text: `${lang === "en" ? "Photos" : "Foto"}: ${credits}`, size: 12, color: GREY })] : [] }),
  ];
}

const note = (strong: string, text: string, fill: string, color: string) =>
  new Paragraph({
    shading: { type: ShadingType.CLEAR, fill, color: "auto" },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color, space: 6 } },
    indent: { left: 120 },
    spacing: { before: 120, after: 200 },
    children: [new TextRun({ text: `${strong} `, bold: true }), new TextRun({ text })],
  });

export async function tripWord({ trip, days, cover, head, terms, lang }: { trip: Trip; days: WordDay[]; cover: Picture | null; head: WordHead; terms: string | null; lang: Lang }): Promise<Buffer> {
  const locale = localeFor(lang);
  const t = (key: TKey, vars?: Vars) => translate(lang, key, vars);
  const daysMode = trip.itinerary_mode === "days";
  const date = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale, { timeZone: "UTC" });
  const dayLabel = (day: TripDay, index: number) => {
    if (!day.day_date) return t("trip.day", { n: index + 1 });
    const s = new Date(`${day.day_date.slice(0, 10)}T00:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const range = trip.start_date && trip.end_date ? `${date(trip.start_date)} – ${date(trip.end_date)}` : null;
  const out: FileChild[] = [];

  out.push(new Paragraph({ children: [new TextRun({ text: [t("trip.sheetKind"), range].filter(Boolean).join(" · "), size: 18, color: BROWN })] }));
  out.push(new Paragraph({ heading: HeadingLevel.TITLE, spacing: { before: 40, after: 60 }, children: [new TextRun({ text: trip.title, font: TITLE_FONT, bold: true, size: 46, color: BLUE })] }));
  if (trip.destination?.trim() && trip.destination.trim() !== trip.title.trim()) out.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: trip.destination, color: GREY })] }));
  if (cover) out.push(new Paragraph({ spacing: { before: 80, after: 160 }, children: [image(cover, TEXT_MM, 60)] }));

  if (trip.itinerary_stage === "preliminare") out.push(note(t("trip.preliminaryTitle"), t("trip.preliminaryText"), "FEF6E0", GOLD));
  else if (days.length && head.name) out.push(note(t("trip.verifiedTitle", { agency: head.name }), t("trip.verifiedText"), "EAF6EF", "2F855A"));

  if (!days.length) out.push(new Paragraph({ children: [new TextRun({ text: t("trip.soon"), color: GREY })] }));
  else {
    out.push(heading(t("trip.summary"), 160));
    days.forEach((day, index) => {
      out.push(new Paragraph({ keepNext: !daysMode && day.activities.length > 0, spacing: { before: 100, after: 20 }, children: [new TextRun({ text: dayLabel(day, index), bold: true }), ...(day.title ? [new TextRun({ text: ` — ${day.title}` })] : [])] }));
      if (daysMode) return;
      for (const a of day.activities) {
        out.push(new Paragraph({ spacing: { after: 0 }, tabStops: [{ type: TabStopType.LEFT, position: 700 }], indent: { left: 700, hanging: 700 }, children: [new TextRun({ text: `${a.start_time?.slice(0, 5) ?? ""}\t`, color: GREY }), new TextRun({ text: a.title })] }));
      }
      if (!day.activities.length) out.push(new Paragraph({ children: [new TextRun({ text: t("trip.freeDay"), color: GREY })] }));
    });
  }

  days.forEach((day, index) => {
    // titoli veri di Word: si salta da un giorno all'altro dal riquadro di spostamento
    out.push(new Paragraph({
      heading: HeadingLevel.HEADING_1,
      keepNext: true,
      spacing: { before: 380, after: 120 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: GOLD, space: 3 } },
      children: [new TextRun({ text: dayLabel(day, index), font: TITLE_FONT, bold: true, size: 28, color: BLUE }), ...(day.title ? [new TextRun({ text: ` — ${day.title}`, font: TITLE_FONT, size: 28, color: BLUE })] : [])],
    }));
    const shown = daysMode ? day.activities.filter((a) => a.description) : day.activities;
    if (!shown.length) out.push(new Paragraph({ children: [new TextRun({ text: t("trip.noActivities"), color: GREY })] }));
    for (const a of shown) {
      if (daysMode) {
        out.push(...htmlBlocks(a.description));
        continue;
      }
      const meta = activityTypes[a.activity_type];
      const color = /^#[0-9a-f]{6}$/i.test(meta?.color ?? "") ? meta.color.slice(1).toUpperCase() : BLUE;
      out.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        keepNext: true,
        spacing: { before: 200, after: 20 },
        children: [...(a.start_time ? [new TextRun({ text: `${a.start_time.slice(0, 5)}  `, bold: true, size: 23, color })] : []), new TextRun({ text: a.title, bold: true, size: 23, color: "1D2B40" })],
      }));
      const under = [activityLabel(lang, a.activity_type, meta?.label ?? a.activity_type), a.location?.trim()].filter(Boolean) as string[];
      const details = visibleDetailEntries(a.details).filter(([, value]) => String(value ?? "").trim());
      out.push(new Paragraph({ keepNext: Boolean(a.description), spacing: { after: 60 }, children: [new TextRun({ text: under[0], bold: true, size: 18, color }), ...(under[1] ? [new TextRun({ text: ` · ${under[1]}`, size: 18, color: GREY })] : [])] }));
      out.push(...htmlBlocks(a.description));
      if (details.length) {
        out.push(new Paragraph({
          spacing: { after: 80 },
          children: details.flatMap(([key, value], i) => [
            new TextRun({ text: `${i ? "   " : ""}${detailLabel(lang, a.activity_type, key, detailFieldLabel(a.activity_type, key))}: `, bold: true, size: 18, color: GREY }),
            ...withLinks(labelIn(String(value), lang)),
          ]),
        }));
      }
      out.push(...photoRows(a.photos, lang));
    }
  });

  const price = getDisplayPrice(trip);
  if (price) {
    out.push(heading(t("trip.price"), 420));
    const row = (label: string, value: number, strong: boolean) =>
      new Paragraph({ spacing: { after: 40 }, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH }], children: [new TextRun({ text: `${label}\t${formatEuro(value, locale)}`, bold: strong, ...(strong ? { color: BLUE, size: 26 } : {}) })] });
    if (price.breakdown) out.push(row(t("trip.priceNet"), price.breakdown.net, false), row(t("trip.priceService"), price.breakdown.commission, false));
    out.push(row(t("trip.total"), price.total, true));
  }

  if (trip.show_rate_block && (trip.rate_includes || trip.rate_excludes || terms)) {
    out.push(heading(t("trip.rateTitle"), 420));
    const bullets = (label: string, text: string | null) => {
      if (!text) return;
      out.push(small(label));
      for (const line of text.split("\n").filter((l) => l.trim())) out.push(new Paragraph({ numbering: { reference: "punti", level: 0 }, spacing: { after: 20 }, children: [new TextRun({ text: line.trim() })] }));
    };
    bullets(t("trip.rateIncludes"), trip.rate_includes);
    bullets(t("trip.rateExcludes"), trip.rate_excludes);
    if (terms) out.push(small(t("trip.terms")), new Paragraph({ alignment: AlignmentType.LEFT, children: textLines(terms, { size: 18, color: GREY }) }));
  }

  return wordFile({ title: trip.title, head, lang, children: out });
}
