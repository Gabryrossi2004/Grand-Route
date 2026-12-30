import sharp from "sharp";
import { BALLOON_PATH } from "@/components/print/Balloon";
import type { Letterhead } from "@/lib/letterhead";
import type { LogoShape } from "@/lib/logoShape";
import { isExternalPhoto, thumbOf } from "@/lib/photoSrc";
import type { Picture, WordHead } from "./parts";

// Le foto dentro i documenti Word: scaricate dal nostro archivio o dagli archivi già usati dal sito, rimpicciolite e in JPEG.
// Una foto che non arriva non blocca il documento.

const UA = "GrandRoute/1.0 (https://grandroute.it)";
const MAX_SOURCE = 15 * 1024 * 1024;

/** Solo gli indirizzi che il sito mostra già (next.config.ts, images): il server non apre altri indirizzi per conto di nessuno. */
export function allowedPicture(raw: string, storage = process.env.NEXT_PUBLIC_SUPABASE_URL): boolean {
  if (isExternalPhoto(raw)) return true;
  try {
    const url = new URL(raw);
    return Boolean(storage) && url.origin === new URL(storage!).origin && url.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

async function download(url: string): Promise<Buffer | null> {
  if (!allowedPicture(url)) return null;
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "error", signal: AbortSignal.timeout(7000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_SOURCE) return null;
    const data = Buffer.from(await res.arrayBuffer());
    return data.length > MAX_SOURCE ? null : data;
  } catch {
    return null;
  }
}

const open = (data: Buffer) => sharp(data, { limitInputPixels: 60_000_000 }).rotate();

/** Una foto ritagliata nella misura chiesta. */
export async function photo(url: string, width: number, height: number): Promise<Picture | null> {
  const data = await download(isExternalPhoto(url) ? thumbOf(url, width > 600 ? 1280 : 500) : url);
  if (!data) return null;
  try {
    const out = await open(data).resize(width, height, { fit: "cover" }).flatten({ background: "#ffffff" }).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
    return { data: out, type: "jpg", width, height };
  } catch {
    return null;
  }
}

export async function shapedLogo(data: Buffer, shape: LogoShape): Promise<Picture | null> {
  try {
    const round = shape === "tondo";
    const { data: base, info } = await open(data).resize(round ? 320 : 900, 320, { fit: round ? "cover" : "inside" }).ensureAlpha().png().toBuffer({ resolveWithObject: true });
    const radius = round ? 160 : shape === "smussato" ? Math.round(info.height * 0.17) : 0;
    const mask = Buffer.from(`<svg width="${info.width}" height="${info.height}"><rect width="${info.width}" height="${info.height}" rx="${radius}" ry="${radius}"/></svg>`);
    const out = radius ? await sharp(base).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer() : base;
    return { data: out, type: "png", width: info.width, height: info.height };
  } catch {
    return null;
  }
}

async function balloon(): Promise<Picture | null> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="278 148 468 728" width="234" height="364"><path fill="#233c5e" fill-rule="evenodd" d="${BALLOON_PATH}"/></svg>`;
  try {
    return { data: await sharp(Buffer.from(svg)).png().toBuffer(), type: "png", width: 234, height: 364 };
  } catch {
    return null;
  }
}

/** La carta intestata con il logo pronto per Word; senza logo, la mongolfiera. */
export async function wordHead(head: Pick<Letterhead, "name" | "logoUrl" | "logoShape" | "contacts">): Promise<WordHead> {
  const data = head.logoUrl ? await download(head.logoUrl) : null;
  return { name: head.name, contacts: head.contacts, logo: data ? await shapedLogo(data, head.logoShape) : head.logoUrl ? null : await balloon() };
}

/** Le foto delle attività, poche alla volta. Ci si ferma se il documento diventerebbe troppo pesante o l'attesa troppo lunga. */
export async function photosFor<T extends { url: string }>(list: T[], { bytes = 2_800_000, ms = 25_000 } = {}): Promise<Map<T, Picture>> {
  const out = new Map<T, Picture>();
  const end = Date.now() + ms;
  let total = 0, next = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < list.length && total < bytes && Date.now() < end) {
      const item = list[next++];
      const p = await photo(item.url, 420, 420);
      if (!p || total + p.data.length > bytes) continue;
      total += p.data.length;
      out.set(item, p);
    }
  }));
  if (out.size < list.length) console.warn(`[word] foto inserite ${out.size} su ${list.length}`);
  return out;
}
