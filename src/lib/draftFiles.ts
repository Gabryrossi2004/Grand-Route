import JSZip from "jszip";
import { detectFileMime } from "@/lib/fileValidation";
import { parseExcelToText } from "@/lib/itineraryFileParsing";
import type { DraftImage } from "@/lib/itineraryAi";

// File allegati alla bozza di un itinerario (Zefiro): più file insieme, in tutti i formati che un'agenzia usa davvero.
// - foto (JPG, PNG, WebP, GIF; le foto dell'iPhone in HEIC le converte già il browser) e PDF: le legge Zefiro direttamente
// - Word (.docx), Excel (.xlsx), CSV, testo (.txt/.md): diventano testo
// Il formato si riconosce dal contenuto vero del file, non dal nome (le foto di WhatsApp hanno spesso il nome sbagliato).
// Gli errori sono in italiano: chi chiama li passa a serverErr().

export const MAX_DRAFT_FILES = 8;
const MAX_VISUAL_BYTES = 9 * 1024 * 1024; // foto e PDF, una per una
const MAX_TEXT_BYTES = 5 * 1024 * 1024;

export type DraftFilesResult = { text: string; images: DraftImage[] } | { error: string };

// Testo di un documento Word .docx (è un archivio zip con il testo in word/document.xml)
async function docxToText(buffer: Buffer): Promise<string> {
  const zip = await JSZip.loadAsync(buffer);
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) throw new Error("docx senza testo");
  return xml
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function draftFilesFrom(formData: FormData, field: string): File[] {
  return formData.getAll(field).filter((f): f is File => f instanceof File && f.size > 0);
}

export async function readDraftFiles(files: File[], startText = ""): Promise<DraftFilesResult> {
  let text = startText;
  const images: DraftImage[] = [];
  if (files.length > MAX_DRAFT_FILES) return { error: `Puoi allegare al massimo ${MAX_DRAFT_FILES} file alla volta.` };

  for (const file of files) {
    const name = file.name.toLowerCase();
    const sniffed = await detectFileMime(file);

    // Foto e PDF: li legge Zefiro così come sono
    if (sniffed) {
      if (file.size > MAX_VISUAL_BYTES) return { error: `«${file.name}» è troppo grande (massimo 9 MB).` };
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      images.push({ base64, mediaType: sniffed });
      continue;
    }

    if (/\.(heic|heif)$/.test(name) || file.type === "image/heic" || file.type === "image/heif") {
      return { error: `«${file.name}» è una foto HEIC dell'iPhone che questo browser non riesce a convertire: aprila e salvala come JPG, oppure caricala dal telefono o da Safari.` };
    }
    if (file.type.startsWith("image/")) return { error: `«${file.name}» è in un formato di immagine non supportato: usa JPG, PNG, WebP o GIF.` };
    if (file.size > MAX_TEXT_BYTES) return { error: `«${file.name}» è troppo grande (massimo 5 MB).` };

    const buffer = Buffer.from(await file.arrayBuffer());
    let part: string;
    try {
      if (name.endsWith(".docx")) part = await docxToText(buffer);
      else if (name.endsWith(".xlsx")) part = await parseExcelToText(buffer);
      else if (/\.(csv|txt|md|text)$/.test(name) || file.type.startsWith("text/")) part = buffer.toString("utf-8");
      else if (name.endsWith(".doc")) return { error: `«${file.name}» è un Word vecchio (.doc): salvalo come .docx o PDF e riprova.` };
      else if (name.endsWith(".xls")) return { error: `«${file.name}» è un Excel vecchio (.xls): salvalo come .xlsx e riprova.` };
      else if (/\.(pages|numbers|key|odt|ods|rtf)$/.test(name)) return { error: `«${file.name}»: esportalo come PDF (o Word/Excel) e riprova.` };
      else return { error: `«${file.name}»: formato non supportato. Puoi allegare foto, PDF, Word (.docx), Excel (.xlsx), CSV o testo.` };
    } catch {
      return { error: `Non riesco a leggere «${file.name}»: controlla che il file non sia danneggiato.` };
    }
    if (part.trim()) text = [text, files.length > 1 ? `— ${file.name} —\n${part.trim()}` : part.trim()].filter(Boolean).join("\n\n");
  }
  return { text, images };
}
