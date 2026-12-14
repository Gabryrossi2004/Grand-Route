import { needsCredit, thumbOf } from "@/lib/photoSrc";

// Foto per le attività dell'itinerario. Archivi di foto libere:
//   * Unsplash (se c'è la chiave UNSPLASH_ACCESS_KEY): le foto di viaggio più belle; chiede il nome del fotografo
//     (lo mostriamo minuscolo nella foto ingrandita), il collegamento diretto alle sue foto e di segnalare quelle usate;
//   * Pexels (se c'è la chiave PEXELS_API_KEY): foto da catalogo di viaggio, utilizzabili senza citare l'autore;
//   * Wikimedia Commons: prima le «Quality images» (giudicate di alta qualità dalla comunità), poi le altre foto grandi.
// Da qui escono le CANDIDATE: le 4 da proporre le sceglie Zefiro guardandole (pickBestPhotos in tripToolsAi).

export type FoundPhoto = {
  url: string; // versione grande (Pexels ~1880 px, Wikimedia 1920 px)
  file: string; // identificativo unico: «pexels:<id>» oppure il nome del file su Commons
  credit: string; // vuoto se la licenza non chiede di citare l'autore
  license: string;
  source: string; // pagina della foto
  track?: string; // Unsplash: indirizzo da chiamare quando la foto viene scelta (lo chiedono le loro regole)
  score?: number; // voto di Zefiro (0-10), se l'ha guardata
};

const UA = "GrandRoute/1.0 (https://grandroute.it)";
const MIN_WIDTH = 1920;
const SKIP = /flag|bandiera|\bmap\b|mappa|locator|location map|coat of arms|stemma|emblem|logo|diagram|plan\b|planimetria|\.svg$|\.gif$|\.tiff?$|\.png$/i;
// Persone in primo piano, foto storiche, quadri: non adatte come foto del viaggio di un cliente
const PEOPLE =
  /\b(portraits?|ritratt\w*|selfie|faces?|crowds?|folla|wedding|bride|nude|nudity|politicians?|presidents?|soldiers?|engravings?|incisioni|paintings?|dipint\w*|drawings?|lithographs?|postcards?|cartolin\w*|historical|vintage|\d{4}s\b|19[0-6]\d)\b/i;
// Soggetti non da cartolina (anche le specie di animali e piante che portano il nome di un luogo)
const DULL =
  /\b(specimen|species|taxon\w*|lepidoptera|moths?|butterfl\w+|insects?|beetles?|spiders?|crabs?|fish|birds?|herbarium|holotype|macro|coin|stamp|manuscript|plaque|inscription|signage|ticket|receipt|screenshot|x-?ray|microscop\w*|construction|demolition|accident|flood|damage)\b/i;

async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": UA, "Api-User-Agent": UA, ...headers },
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

// ── Unsplash ────────────────────────────────────────────────────────────

export const hasUnsplash = () => Boolean(process.env.UNSPLASH_ACCESS_KEY);

type UnsplashPhoto = {
  id: string;
  width: number;
  height: number;
  premium?: boolean;
  plus?: boolean;
  urls?: { raw?: string };
  user?: { name?: string; links?: { html?: string } };
  links?: { html?: string; download_location?: string };
};

// Unsplash (versione gratuita) concede 50 ricerche all'ora: quando dice «basta» non lo si chiama più fino al giro dopo.
// Le risposte restano in memoria una settimana (cache di Next), quindi le ricerche già fatte non contano.
let unsplashPausedUntil = 0;
// true se in questo giro Unsplash non ha risposto per il limite orario (lo diciamo all'agente)
export const unsplashLimited = () => Date.now() < unsplashPausedUntil;

// null = Unsplash non ha risposto (limite, errore): il risultato non va ricordato
async function searchUnsplash(query: string): Promise<FoundPhoto[] | null> {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key || unsplashLimited()) return null;
  let data: { results?: UnsplashPhoto[] } | null = null;
  try {
    const response = await fetch(
      `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=30&content_filter=high`,
      { headers: { Authorization: `Client-ID ${key}`, "Accept-Version": "v1" }, signal: AbortSignal.timeout(8000), cache: "no-store" },
    );
    if (response.status === 403 || response.status === 429) {
      console.warn("[searchUnsplash] limite orario raggiunto");
      unsplashPausedUntil = Date.now() + 10 * 60 * 1000;
      return null;
    }
    if (!response.ok) return null;
    data = (await response.json()) as { results?: UnsplashPhoto[] };
    // ultime ricerche dell'ora: ci si ferma prima di farsi bloccare
    if (response.headers.get("x-ratelimit-remaining") === "0") unsplashPausedUntil = Date.now() + 10 * 60 * 1000;
  } catch {
    return null;
  }
  return (data?.results ?? [])
    // niente foto Unsplash+ (a pagamento, su plus.unsplash.com)
    .filter((p) => !p.premium && !p.plus && p.urls?.raw?.startsWith("https://images.unsplash.com/"))
    .filter((p) => p.width >= MIN_WIDTH && p.width / p.height >= 1.25)
    .map((p) => ({
      url: `${p.urls!.raw}&w=1920&q=80&fm=jpg&fit=max`,
      file: `unsplash:${p.id}`,
      credit: `${(p.user?.name ?? "").slice(0, 80)} · Unsplash`,
      license: "Unsplash",
      // il link del credito va al profilo del fotografo (regola di Unsplash)
      source: `${p.user?.links?.html?.startsWith("https://unsplash.com/") ? p.user.links.html : p.links?.html?.startsWith("https://unsplash.com/") ? p.links.html : `https://unsplash.com/photos/${p.id}`}?utm_source=grand_route&utm_medium=referral`,
      track: p.links?.download_location?.startsWith("https://api.unsplash.com/photos/") ? p.links.download_location : undefined,
    }));
}

// Segnala a Unsplash le foto scelte (regola delle loro API); se non risponde, pazienza
export async function trackUnsplash(urls: string[]) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) return;
  await Promise.all(
    urls
      .filter((u) => u.startsWith("https://api.unsplash.com/photos/"))
      .map((u) => fetch(u, { headers: { Authorization: `Client-ID ${key}` }, signal: AbortSignal.timeout(5000) }).catch(() => null)),
  );
}

// ── Pexels ──────────────────────────────────────────────────────────────

export const hasPexels = () => Boolean(process.env.PEXELS_API_KEY);

type PexelsPhoto = { id: number; width: number; height: number; url: string; photographer?: string; alt?: string; src?: { large2x?: string } };

async function searchPexels(query: string): Promise<FoundPhoto[]> {
  const key = process.env.PEXELS_API_KEY;
  if (!key) return [];
  const data = (await getJson(`https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&orientation=landscape&size=large&per_page=15`, {
    Authorization: key,
  })) as { photos?: PexelsPhoto[] } | null;
  return (data?.photos ?? [])
    .filter((p) => p.src?.large2x && p.width >= MIN_WIDTH && p.width / p.height >= 1.25)
    .map((p) => ({
      // senza misura Pexels darebbe l'originale (anche 6000 px): 1920 px compressi bastano
      url: `${p.src!.large2x!.replace(/\?.*$/, "")}?auto=compress&cs=tinysrgb&w=1920`,
      file: `pexels:${p.id}`,
      credit: "",
      license: "Pexels",
      source: p.url,
    }));
}

// ── Wikimedia Commons ───────────────────────────────────────────────────

type Page = {
  title: string;
  index?: number;
  categories?: { title: string }[];
  imageinfo?: { thumburl?: string; descriptionurl?: string; width?: number; height?: number; mime?: string; extmetadata?: Record<string, { value?: string }> }[];
};

async function searchCommons(query: string, qualityOnly: boolean): Promise<FoundPhoto[]> {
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
      credit: !needsCredit(license)
        ? ""
        : stripHtml(meta.Artist?.value ?? "Autore sconosciuto")
            .replace(/^No machine-readable author provided\.\s*(.+?)\s+assumed.*$/i, "$1")
            .slice(0, 120),
      license: license.slice(0, 60),
      source: info.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(page.title)}`,
    });
  }
  return out;
}

// ── Archivio Grand Route delle foto scelte (tabella photo_library, 0101) ─────

const STOP = new Set(["the", "of", "in", "at", "and", "a", "an", "di", "del", "della", "e", "il", "la", "lo", "le", "i", "gli", "de", "da"]);
// Chiave di un posto: minuscole, senza accenti e punteggiatura, parole in ordine alfabetico
// («Petra, Jordan» e «Jordan Petra» → «jordan petra»)
export function placeKey(query: string): string {
  const words = query
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !STOP.has(w));
  return [...new Set(words)].sort().join(" ").slice(0, 200);
}

export type LibraryPhoto = FoundPhoto & { place: string; chosen: number };
const LIBRARY_URL = /^https:\/\/(images\.unsplash\.com\/|upload\.wikimedia\.org\/wikipedia\/commons\/|images\.pexels\.com\/photos\/)/;

// Le foto dell'archivio per questi posti, dalle più scelte; se la tabella non c'è ancora, nessuna
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function libraryPhotos(supabase: any, places: string[]): Promise<LibraryPhoto[]> {
  const keys = [...new Set(places.filter(Boolean))].slice(0, 120);
  if (keys.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from("photo_library")
      .select("place, file, url, credit, license, source, track, score, chosen_count")
      .in("place", keys)
      .order("chosen_count", { ascending: false })
      .order("score", { ascending: false, nullsFirst: false })
      .limit(600);
    if (error || !Array.isArray(data)) return [];
    return (data as Record<string, unknown>[])
      .filter((r) => typeof r.url === "string" && LIBRARY_URL.test(r.url) && typeof r.file === "string")
      .map((r) => ({
        place: String(r.place),
        url: String(r.url),
        file: String(r.file),
        credit: String(r.credit ?? ""),
        license: String(r.license ?? ""),
        source: String(r.source ?? ""),
        track: typeof r.track === "string" ? r.track : undefined,
        score: typeof r.score === "number" ? r.score : undefined,
        chosen: Number(r.chosen_count) || 1,
      }));
  } catch {
    return [];
  }
}

// Memoria delle ricerche su Unsplash (tabella photo_search_cache, 0100): le ricerche già fatte non consumano
// le 50 ricerche orarie. Se la tabella non c'è ancora, si lavora senza memoria.
export type PhotoCache = {
  get: (query: string) => Promise<FoundPhoto[] | null>;
  set: (query: string, photos: FoundPhoto[]) => Promise<void>;
};

const isUnsplashPhoto = (p: unknown): p is FoundPhoto =>
  Boolean(p && typeof p === "object" && typeof (p as FoundPhoto).url === "string" && (p as FoundPhoto).url.startsWith("https://images.unsplash.com/") && typeof (p as FoundPhoto).file === "string" && (p as FoundPhoto).file.startsWith("unsplash:"));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function supabasePhotoCache(supabase: any, days = 7): PhotoCache {
  return {
    async get(query) {
      try {
        const { data, error } = await supabase
          .from("photo_search_cache")
          .select("results, created_at")
          .eq("query", query)
          .gte("created_at", new Date(Date.now() - days * 86_400_000).toISOString())
          .maybeSingle();
        if (error || !data || !Array.isArray(data.results)) return null;
        return (data.results as unknown[]).filter(isUnsplashPhoto);
      } catch {
        return null;
      }
    },
    async set(query, photos) {
      try {
        await supabase.from("photo_search_cache").upsert({ query, results: photos, created_at: new Date().toISOString() }, { onConflict: "company_id,query" });
      } catch {
        // pazienza: la prossima volta si cerca di nuovo
      }
    },
  };
}

// Tutte le foto adatte per una ricerca: Unsplash e Pexels (se ci sono le chiavi), poi le foto di qualità di Commons, poi le altre.
// Con memoria per giro, così la stessa città cercata per più attività costa una sola richiesta.
export function photoFinder(cache?: PhotoCache) {
  const memo = new Map<string, Promise<FoundPhoto[]>>();
  // Unsplash: prima la memoria (gratis, per ogni ricerca), poi l'archivio vero solo per le ricerche importanti
  async function unsplashFor(query: string, key: string, live: boolean): Promise<FoundPhoto[]> {
    if (!hasUnsplash()) return [];
    const remembered = cache ? await cache.get(key) : null;
    if (remembered) return remembered.filter(isUnsplashPhoto);
    if (!live) return [];
    const found = await searchUnsplash(query);
    if (found === null) return [];
    if (cache) await cache.set(key, found);
    return found;
  }
  // useUnsplash: Unsplash concede poche ricerche all'ora, quindi solo per le ricerche più importanti
  return function find(query: string, useUnsplash = false): Promise<FoundPhoto[]> {
    const key = query.trim().toLowerCase().slice(0, 200);
    if (!key) return Promise.resolve([]);
    const memoKey = `${useUnsplash ? "u" : "c"}|${key}`;
    // se la stessa ricerca è già stata fatta con Unsplash, va bene anche senza
    if (!useUnsplash && memo.has(`u|${key}`)) return memo.get(`u|${key}`)!;
    if (!memo.has(memoKey)) {
      memo.set(
        memoKey,
        (async () => {
          const [unsplash, pexels, best] = await Promise.all([unsplashFor(query, key, useUnsplash), searchPexels(query), searchCommons(query, true)]);
          const list = [...unsplash, ...pexels, ...best];
          if (list.length < 12) list.push(...(await searchCommons(query, false)));
          const seen = new Set<string>();
          return list.filter((p) => !seen.has(p.file) && seen.add(p.file));
        })(),
      );
    }
    return memo.get(memoKey)!;
  };
}

// Le candidate di un'attività: dalle ricerche più precise a quelle più generali (la città), prima quelle non ancora
// usate in altre attività dello stesso viaggio.
export async function candidatePhotos(queries: string[], find: (q: string, useUnsplash?: boolean) => Promise<FoundPhoto[]>, used: Set<string>, wanted = 14): Promise<FoundPhoto[]> {
  const fresh: FoundPhoto[] = [];
  const reused: FoundPhoto[] = [];
  // dalla ricerca più precisa al massimo 10, così restano posti per le foto della città
  for (const [n, q] of queries.entries()) {
    const cap = n === 0 && queries.length > 1 ? 10 : wanted;
    let taken = 0;
    for (const photo of await find(q)) {
      if (fresh.length >= wanted || taken >= cap) break;
      if (fresh.some((p) => p.file === photo.file) || reused.some((p) => p.file === photo.file)) continue;
      if (used.has(photo.file)) reused.push(photo);
      else {
        fresh.push(photo);
        taken++;
      }
    }
    if (fresh.length >= wanted) break;
  }
  return [...fresh, ...reused].slice(0, wanted);
}

// Miniatura da far guardare a Zefiro (500 px: abbastanza per giudicare luce e composizione, costa poco)
export async function thumbForVision(photo: FoundPhoto): Promise<{ data: string; media: "image/jpeg" } | null> {
  try {
    const response = await fetch(thumbOf(photo.url, 500), { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("jpeg") && !type.includes("jpg")) return null;
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length > 400_000) return null;
    return { data: buf.toString("base64"), media: "image/jpeg" };
  } catch {
    return null;
  }
}
