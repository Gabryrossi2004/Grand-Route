"use client";

import type { InitOptions } from "tesseract.js";
import { fromRgba, type Gray } from "./gray";
import { readDocument, type IdData, type Ocr } from "./read";
import type { Comune, Line } from "./page";

// Il lettore dentro il browser: programma e dizionari stanno in public/ocr (niente siti esterni, niente AI)
// e la foto resta nella memoria di questa pagina. Si scarica tutto solo la prima volta che serve (circa 5 MB).

/** `format`: il browser non apre la foto; `pages`: PDF protetto o rovinato; `start`: il lettore non parte (rete assente). */
export class ReadProblem extends Error {
  constructor(public why: "format" | "pages" | "start") {
    super(why);
  }
}

const SIDE = 2600; // più grande di così non aiuta a leggere
const PAGES = 3;

function gray(canvas: HTMLCanvasElement): Gray {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new ReadProblem("format");
  return fromRgba(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
}

function blank(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (ctx) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

async function fromPhoto(file: File): Promise<Gray[]> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ReadProblem("format");
  }
  const k = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = blank(bitmap.width * k, bitmap.height * k);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return [gray(canvas)];
}

/** Una scansione in PDF: le prime pagine diventano immagini. */
async function fromPdf(file: File): Promise<Gray[]> {
  try {
    const { getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const out: Gray[] = [];
    for (let n = 1; n <= Math.min(PAGES, pdf.numPages); n++) {
      const page = await pdf.getPage(n);
      const one = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: SIDE / Math.max(one.width, one.height) });
      const canvas = blank(viewport.width, viewport.height);
      const canvasContext = canvas.getContext("2d");
      if (!canvasContext) throw new ReadProblem("pages");
      await page.render({ canvas, canvasContext, viewport }).promise;
      out.push(gray(canvas));
    }
    await pdf.loadingTask.destroy();
    return out;
  } catch (error) {
    throw error instanceof ReadProblem ? error : new ReadProblem("pages");
  }
}

const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

function toCanvas(g: Gray): HTMLCanvasElement {
  const canvas = blank(g.w, g.h);
  const ctx = canvas.getContext("2d");
  const image = new ImageData(g.w, g.h);
  for (let i = 0, k = 0; i < g.d.length; i++, k += 4) {
    image.data[k] = image.data[k + 1] = image.data[k + 2] = g.d[i];
    image.data[k + 3] = 255;
  }
  ctx?.putImageData(image, 0, 0);
  return canvas;
}

async function startOcr() {
  const { createWorker, PSM } = await import("tesseract.js");
  const options = { workerPath: "/ocr/worker.min.js", corePath: "/ocr/tesseract-core-simd-lstm.wasm.js", langPath: `${location.origin}/ocr`, workerBlobURL: false, gzip: true };
  const workers = await Promise.all(
    ["mrz", "ita"].map(async (lang) => {
      // il dizionario italiano cerca un file di parole che non c'è: si toglie dalla configurazione (i tipi non la elencano)
      const config = { user_words_suffix: "" } as Partial<InitOptions>;
      const worker = await createWorker(lang, 1, options, config);
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
      return worker;
    }),
  );
  const ocr: Ocr = async (image, lang) => {
    const { data } = await workers[lang === "mrz" ? 0 : 1].recognize(toCanvas(image), {}, { blocks: true, text: false });
    return (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.map((l): Line => l.words.map((w) => ({ text: w.text, ...w.bbox })))));
  };
  return { ocr, stop: () => void Promise.all(workers.map((w) => w.terminate())).catch(() => {}) };
}

/** Legge un documento da una o più foto (fronte e retro) o da un PDF. `null` = nessuna riga «<<<» leggibile. */
export async function readFiles(files: File[]): Promise<IdData | null> {
  const photos: Gray[] = [];
  for (const file of files.slice(0, 4)) photos.push(...(isPdf(file) ? await fromPdf(file) : await fromPhoto(file)));
  let engine: Awaited<ReturnType<typeof startOcr>>;
  try {
    engine = await startOcr();
  } catch {
    throw new ReadProblem("start");
  }
  try {
    const comuni = async () => {
      const res = await fetch("/ocr/comuni.json");
      return res.ok ? ((await res.json()) as Comune[]) : [];
    };
    return await readDocument(photos, engine.ocr, comuni);
  } finally {
    engine.stop();
  }
}
