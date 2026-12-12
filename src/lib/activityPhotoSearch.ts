import { needsCredit } from "@/lib/photoSrc";

// Foto per le attività dell'itinerario: immagini libere di Wikimedia Commons, grandi e orizzontali, con autore e
// licenza (le licenze Creative Commons chiedono di citare l'autore). Prima si cercano le «Quality images» e le
// «Featured pictures» di Commons (foto giudicate di alta qualità dalla comunità), poi le altre foto grandi.

export type FoundPhoto = {
  url: string; // versione da 1920 px (upload.wikimedia.org)
  file: string; // nome del file su Commons, senza «File:»
  credit: string;
  license: string;
  source: string; // pagina del file su Commons
};


const UA = "GrandRoute/1.0 (https://grandroute.it)";
const MIN_WIDTH = 1920;
const SKIP = /flag|bandiera|\bmap\b|mappa|locator|location[_ ]map|coat[_ ]of[_ ]arms|stemma|emblem|logo|diagram|plan\b|planimetria|\.svg$|\.gif$|\.tiff?$|\.png$/i;
// Persone in primo piano (ritratti, folle): non adatte come foto del viaggio di un cliente
const PEOPLE =
  /\b(portraits?|ritratt\w*|selfie|faces?|crowds?|folla|wedding|bride|nude|nudity|politicians?|presidents?|soldiers?|engravings?|incisioni|paintings?|dipint\w*|drawings?|lithographs?|postcards?|cartolin\w*|historical|vintage|\d{4}s\b|19[0-6]\d)\b/i;
// Soggetti non da cartolina
const DULL = /\b(specimen|insect|macro|coin|stamp|manuscript|plaque|inscription|signage|sign\b|ticket|receipt|screenshot|menu|x-?ray|microscop\w*|construction|demolition|accident|flood|damage|ruined car)\b/i;

async function getJson(url: string): Promise<unknown | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, "Api-User-Agent": UA },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 * 60 * 24 * 7 },
    });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

type Page = {
  title: string;
  index?: number;
  categories?: { title: string }[];
  imageinfo?: { thumburl?: string; descriptionurl?: string; width?: number; height?: number; mime?: string; extmetadata?: Record<string, { value?: string }> }[];
};

// Una ricerca su Commons; restituisce le foto adatte nell'ordine di pertinenza
async function search(query: string, qualityOnly: boolean): Promise<FoundPhoto[]> {
  const q = `${query} filemime:image/jpeg filew:>${MIN_WIDTH - 1}${qualityOnly ? ' incategory:"Quality_images"' : ""}`;
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6" +
    `&gsrlimit=${qualityOnly ? 20 : 30}&gsrsearch=${encodeURIComponent(q)}` +
    "&prop=imageinfo%7Ccategories&cllimit=max&clshow=!hidden" +
    "&iiprop=url%7Csize%7Cmime%7Cextmetadata&iiurlwidth=1920&iiextmetadatafilter=LicenseShortName%7CArtist%7CImageDescription";
  const data = (await getJson(url)) as { query?: { pages?: Record<string, Page> } } | null;
  const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  const out: FoundPhoto[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl || info.mime !== "image/jpeg") continue;
    const file = page.title.replace(/^File:/, "");
    if (SKIP.test(file.replace(/_/g, " "))) continue;
    // grandi e orizzontali (come una foto da catalogo), niente panorami troppo stretti
    if (!info.width || !info.height || info.width < MIN_WIDTH) continue;
    const ratio = info.width / info.height;
    if (ratio < 1.25 || ratio > 2.1) continue;
    const meta = info.extmetadata ?? {};
    const license = stripHtml(meta.LicenseShortName?.value ?? "");
    if (!license || /fair use|non-free|copyrighted/i.test(license)) continue;
    const words = `${file.replace(/_/g, " ")} ${(page.categories ?? []).map((c) => c.title).join(" ")} ${stripHtml(meta.ImageDescription?.value ?? "").slice(0, 300)}`;
    if (PEOPLE.test(words) || DULL.test(words)) continue;
    out.push({
      url: info.thumburl.replace(/\?.*$/, ""),
      file,
      credit: !needsCredit(license) ? "" : stripHtml(meta.Artist?.value ?? "Autore sconosciuto")
        .replace(/^No machine-readable author provided\.\s*(.+?)\s+assumed.*$/i, "$1")
        .slice(0, 120),
      license: license.slice(0, 60),
      source: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
    });
  }
  return out;
}

// Tutte le foto adatte per una ricerca: prima quelle di qualità riconosciuta, poi le altre. Con memoria per giro,
// così la stessa città cercata per più attività costa una sola richiesta.
export function photoFinder() {
  const memo = new Map<string, Promise<FoundPhoto[]>>();
  return function find(query: string): Promise<FoundPhoto[]> {
    const key = query.trim().toLowerCase();
    if (!key) return Promise.resolve([]);
    if (!memo.has(key)) {
      memo.set(
        key,
        (async () => {
          const best = await search(query, true);
          if (best.length >= 8) return best;
          const more = await search(query, false);
          const seen = new Set(best.map((p) => p.file));
          return [...best, ...more.filter((p) => !seen.has(p.file))];
        })(),
      );
    }
    return memo.get(key)!;
  };
}

// 4 foto per un'attività: dalle ricerche più precise a quelle più generali (la città), evitando le foto già usate
// in altre attività dello stesso viaggio finché ce ne sono di nuove.
export async function fourPhotos(queries: string[], find: (q: string) => Promise<FoundPhoto[]>, used: Set<string>, wanted = 4): Promise<FoundPhoto[]> {
  const picked: FoundPhoto[] = [];
  const reused: FoundPhoto[] = [];
  for (const q of queries) {
    if (picked.length >= wanted) break;
    for (const photo of await find(q)) {
      if (picked.length >= wanted) break;
      if (picked.some((p) => p.file === photo.file)) continue;
      if (used.has(photo.file)) {
        if (!reused.some((p) => p.file === photo.file)) reused.push(photo);
        continue;
      }
      picked.push(photo);
    }
  }
  // se non bastano le foto nuove, si ripetono quelle già usate altrove (meglio 4 foto che meno)
  for (const photo of reused) {
    if (picked.length >= wanted) break;
    picked.push(photo);
  }
  for (const p of picked) used.add(p.file);
  return picked;
}
