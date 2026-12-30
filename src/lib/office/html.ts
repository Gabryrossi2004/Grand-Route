import { ExternalHyperlink, Paragraph, TextRun, type IParagraphOptions, type ParagraphChild } from "docx";
import { parseDocument } from "htmlparser2";
import { sanitizeHtml } from "@/lib/sanitize";
import { toSafeHtml } from "@/lib/richText";
import { grid, LINK } from "./parts";

// Dal testo formattato dell'editor (grassetto, corsivo, elenchi, collegamenti, tabelle) ai paragrafi di Word.
// Passa dalla stessa pulizia delle pagine del cliente: i tag ammessi sono quelli di src/lib/sanitize.ts.

type Node = { type: string; name?: string; data?: string; attribs?: Record<string, string>; children?: Node[] };
type Style = { bold?: boolean; italics?: boolean; link?: string };
export type Block = Paragraph | ReturnType<typeof grid>;

/** Un collegamento che ha senso in un documento: mai indirizzi interni o strani. */
const goodLink = (href: string | undefined) => (href && /^(https?:\/\/|mailto:)/i.test(href) ? href : undefined);

function run(text: string, s: Style): ParagraphChild {
  const link = goodLink(s.link);
  const child = new TextRun({ text, bold: s.bold, italics: s.italics, ...(link ? { color: LINK, underline: {} } : {}) });
  return link ? new ExternalHyperlink({ link, children: [child] }) : child;
}

const BLOCKS = new Set(["p", "ul", "ol", "li", "table"]);

export function htmlBlocks(raw: string | null | undefined, base: Partial<IParagraphOptions> = {}): Block[] {
  if (!raw?.trim()) return [];
  const root = parseDocument(sanitizeHtml(toSafeHtml(raw))) as unknown as Node;
  const out: Block[] = [];
  let lists = 0;
  let line: ParagraphChild[] = [];
  let filled = false; // la riga ha almeno una parola: niente paragrafi vuoti

  const flush = (extra: Partial<IParagraphOptions> = {}) => {
    if (filled) out.push(new Paragraph({ spacing: { after: 80 }, ...base, ...extra, children: line }));
    line = [];
    filled = false;
  };
  const inline = (node: Node, s: Style, extra: Partial<IParagraphOptions>) => {
    if (node.type === "text") {
      const text = (node.data ?? "").replace(/[ \t\r\n]+/g, " ");
      const shown = filled ? text : text.trimStart();
      if (!shown) return;
      line.push(run(shown, s));
      filled = true;
      return;
    }
    if (node.name === "br") {
      if (filled) line.push(new TextRun({ break: 1 }));
      return;
    }
    if (node.name && BLOCKS.has(node.name)) return block(node, s, extra);
    const next = { ...s, ...(node.name === "strong" ? { bold: true } : {}), ...(node.name === "em" ? { italics: true } : {}), ...(node.name === "a" ? { link: node.attribs?.href } : {}) };
    for (const child of node.children ?? []) inline(child, next, extra);
  };
  const list = (node: Node, s: Style, level: number) => {
    const instance = ++lists; // ogni elenco numerato riparte da 1
    const extra: Partial<IParagraphOptions> = node.name === "ol" ? { numbering: { reference: "numeri", level, instance } } : { numbering: { reference: "punti", level } };
    for (const item of node.children ?? []) {
      if (item.name !== "li") continue;
      for (const child of item.children ?? []) {
        if (child.name === "ul" || child.name === "ol") {
          flush({ ...extra, spacing: { after: 40 } });
          list(child, s, Math.min(level + 1, 3));
        } else if (child.name === "p") {
          for (const c of child.children ?? []) inline(c, s, extra);
          flush({ ...extra, spacing: { after: 40 } });
        } else inline(child, s, extra);
      }
      flush({ ...extra, spacing: { after: 40 } });
    }
  };
  const table = (node: Node) => {
    const rows: { cells: Paragraph[][]; head: boolean }[] = [];
    const walk = (n: Node) => {
      if (n.name === "tr") {
        const cells = (n.children ?? []).filter((c) => c.name === "td" || c.name === "th");
        const head = cells.length > 0 && cells.every((c) => c.name === "th");
        rows.push({
          head,
          cells: cells.map((c) => {
            const saved = out.length;
            for (const child of c.children ?? []) inline(child, head ? { bold: true } : {}, {});
            flush();
            return out.splice(saved).filter((b): b is Paragraph => b instanceof Paragraph);
          }),
        });
      } else for (const child of n.children ?? []) walk(child);
    };
    walk(node);
    const columns = Math.max(0, ...rows.map((r) => r.cells.length));
    if (columns) out.push(grid(rows, columns), new Paragraph({ spacing: { after: 60 }, children: [] }));
  };
  const block = (node: Node, s: Style, extra: Partial<IParagraphOptions>) => {
    flush(extra);
    if (node.name === "ul" || node.name === "ol") list(node, s, 0);
    else if (node.name === "table") table(node);
    else {
      for (const child of node.children ?? []) inline(child, s, extra);
      flush(extra);
    }
  };

  for (const child of root.children ?? []) inline(child, {}, {});
  flush();
  return out;
}
