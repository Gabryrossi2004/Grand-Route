import sharp from "sharp";
import { safeFetch } from "@/lib/safeFetch";
import { getCachedUser } from "@/lib/supabase/server";
import { previewPhoto } from "@/lib/webAsk";
import { isSigned } from "@/lib/webFinds";

// La foto di un posto trovato da Zefiro: quella che il sito del posto indica per le anteprime dei link, come fanno WhatsApp e
// Outlook. Piccola, solo per chi sta scegliendo: non si salva e non va ai clienti (i diritti restano di chi l'ha pubblicata).
export const maxDuration = 20;
const none = (status = 404) => new Response(null, { status, headers: { "Cache-Control": "private, max-age=3600" } });

export async function GET(request: Request) {
  if (!(await getCachedUser())) return none(401);
  const params = new URL(request.url).searchParams;
  const page = params.get("u") ?? "";
  if (!isSigned("photo", page, params.get("s") ?? "")) return none(403);
  try {
    const html = await safeFetch(page, { accept: /^text\/html|^application\/xhtml/, max: 600_000, cut: true });
    const photo = html && previewPhoto(html.body.toString("utf8"), html.url);
    const image = photo && (await safeFetch(photo, { accept: /^image\/(?:jpe?g|png|webp|avif)/, max: 8_000_000 }));
    if (!image) return none();
    const small = await sharp(image.body, { limitInputPixels: 60_000_000 }).rotate().resize(640, 400, { fit: "cover" }).webp({ quality: 72 }).toBuffer();
    return new Response(new Uint8Array(small), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=604800" } });
  } catch {
    return none(); // sito lento o immagine rovinata: resta il disegnino
  }
}
