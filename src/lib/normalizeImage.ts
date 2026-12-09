import { EXTENSION_FOR_MIME, sniffMime } from "@/lib/imageSniff";

const isHeic = (file: File) => /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);

// Conversione HEIC → JPG nel browser (la libreria si scarica solo quando serve)
async function heicToJpeg(file: File): Promise<File> {
  const { default: heic2any } = await import("heic2any");
  const out = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
  const blob = Array.isArray(out) ? out[0] : out;
  return new File([blob], withExtension(file.name, "jpg"), { type: "image/jpeg" });
}

function withExtension(name: string, extension: string) {
  const base = name.replace(/\.[^./\\]+$/, "");
  return `${base || "immagine"}.${extension}`;
}

// Prepara un'immagine scelta dall'utente prima dell'invio:
// - se il contenuto è un formato consentito ma l'estensione/tipo dichiarato è
//   sbagliato (es. un WebP chiamato ".jpg"), corregge nome e tipo;
// - se il formato è uno che il sito non accetta ma il browser sa leggere
//   (es. AVIF, BMP), lo converte in PNG;
// - negli altri casi (PDF, Excel, testo...) lascia il file com'è.
export async function normalizeImageFile(file: File): Promise<File> {
  const looksLikeImage = file.type.startsWith("image/") || /\.(jpe?g|png|gif|webp|avif|heic|heif|bmp|tiff?)$/i.test(file.name);
  if (!looksLikeImage) return file;

  try {
    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    const real = sniffMime(head);
    if (real && real !== "application/pdf") {
      if (real === file.type) return file;
      return new File([file], withExtension(file.name, EXTENSION_FOR_MIME[real]), { type: real });
    }
    if (real === "application/pdf") return file;

    // Formato non consentito: se il browser lo sa decodificare, lo riscrive in PNG.
    // Le foto HEIC dell'iPhone, che Chrome e Firefox non sanno leggere, si convertono in JPG.
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch (error) {
      if (!isHeic(file)) throw error;
      return await heicToJpeg(file);
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    // le foto (HEIC) in JPG: in PNG una foto del telefono peserebbe decine di MB
    const asJpeg = isHeic(file);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, asJpeg ? "image/jpeg" : "image/png", asJpeg ? 0.9 : undefined));
    if (!blob) return file;
    return new File([blob], withExtension(file.name, asJpeg ? "jpg" : "png"), { type: asJpeg ? "image/jpeg" : "image/png" });
  } catch {
    return file;
  }
}
