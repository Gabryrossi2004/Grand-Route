import { crop, flatten, rotate, scaleBy, skewOf, soften, type Gray } from "./gray";
import { findMrz, score, type Mrz } from "./mrz";
import { datesIn, plain, readPage, withAccents, type Comune, type Line, type PageData } from "./page";

// Dalla foto ai dati: si raddrizza, si cercano le righe «<<<», si rileggono da vicino e poi si legge il resto della pagina.
// Tutto sul computer di chi la carica: la foto non va da nessuna parte e non serve l'AI.

export type Ocr = (image: Gray, lang: "mrz" | "text") => Promise<Line[]>;

export type IdData = {
  passport: boolean;
  fullName: string;
  number: string;
  nationality: string;
  birth: string | null;
  sex: "M" | "F" | null;
  expiry: string | null;
  issued: string | null;
  birthPlace: string | null;
  fiscalCode: string | null;
  address: string | null;
  /** Cosa è confermato dalle cifre di controllo del documento. */
  sure: { number: boolean; birth: boolean; expiry: boolean };
};

const BIG = 1800;
const joined = (lines: Line[]) => lines.map((l) => l.map((w) => w.text).join(""));

type Found = { mrz: Mrz; image: Gray; rows: string[]; box: { x0: number; y0: number; x1: number; y1: number } };

async function look(image: Gray, ocr: Ocr, today: Date): Promise<Found | null> {
  const lines = await ocr(flatten(image), "mrz");
  const hit = findMrz(joined(lines), today);
  if (!hit) return null;
  const words = hit.used.flatMap((i) => lines[i]);
  return { mrz: hit.mrz, image, rows: joined(lines), box: { x0: Math.min(...words.map((w) => w.x0)), y0: Math.min(...words.map((w) => w.y0)), x1: Math.max(...words.map((w) => w.x1)), y1: Math.max(...words.map((w) => w.y1)) } };
}

/** Le letture ravvicinate si mettono insieme: vince quella con più controlli superati, i nomi quelli letti più spesso. */
function merge(all: Mrz[]): Mrz {
  const best = [...all].sort((a, b) => score(b) - score(a))[0];
  const most = (pick: (m: Mrz) => string) => {
    const n = new Map<string, number>();
    for (const m of all) if (pick(m)) n.set(pick(m), (n.get(pick(m)) ?? 0) + (m.ok.all ? 1.1 : 1));
    return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  };
  const good = (k: "number" | "birth" | "expiry") => (k === "number" && all.find((m) => m.ok.number && !m.repaired)) || (all.find((m) => m.ok[k]) ?? best);
  const ok = { number: good("number").ok.number, birth: good("birth").ok.birth, expiry: good("expiry").ok.expiry };
  return {
    ...best, number: good("number").number, birth: good("birth").birth, expiry: good("expiry").expiry, ok: { ...ok, all: ok.number && ok.birth && ok.expiry },
    surname: most((m) => m.surname), names: most((m) => m.names), nationality: most((m) => m.nationality), sex: (most((m) => m.sex ?? "") || null) as Mrz["sex"],
  };
}

const small = (photo: Gray) => soften(scaleBy(photo, Math.min(1, BIG / Math.max(photo.w, photo.h))));
/** I quattro versi da provare, il più probabile per primo: dove le righe orizzontali sono più nette. */
function turnsOf(base: Gray): number[] {
  const flat = skewOf(base);
  const side = skewOf(rotate(base, 90));
  const a = [flat.deg, flat.deg + 180];
  const b = [90 + side.deg, 270 + side.deg];
  return flat.score >= side.score ? [...a, ...b] : [...b, ...a];
}
/** Gli accenti trovati nella pagina valgono più del nome senza; `before` = il nome già letto da un'altra facciata. */
function nameOf(mrz: Mrz, seen: string[], before = ""): string {
  // i nomi stranieri restano come nelle righe «<<<» (e sui biglietti): é ed è si confondono troppo facilmente
  const words = mrz.nationality === "ITA" ? seen : [];
  const now = `${withAccents(mrz.names, words)} ${withAccents(mrz.surname, words)}`.trim();
  return before && plain(now) === now.toUpperCase() ? before : now;
}

export async function readRows(photo: Gray, ocr: Ocr, comuni: () => Promise<Comune[]>, today = new Date()): Promise<{ data: IdData; mrz: Mrz } | null> {
  const base = small(photo);
  let found: Found | null = null;
  for (const deg of turnsOf(base)) {
    const hit = await look(rotate(base, deg), ocr, today);
    if (hit && score(hit.mrz) > score(found?.mrz ?? null)) found = hit;
    if (found && score(found.mrz) >= 3) break;
  }
  if (!found) return null;

  // da vicino: solo le righe «<<<», raddrizzate per conto loro e in due grandezze
  const { image, box } = found;
  const h = box.y1 - box.y0;
  const strip = crop(image, box.x0 - h * 0.6, box.y0 - h * 0.5, box.x1 + h * 0.6, box.y1 + h * 0.5);
  const straight = rotate(strip, skewOf(strip, 4).deg);
  const reads = [found.mrz];
  for (const width of [1500, 1150]) {
    const hit = findMrz(joined(await ocr(flatten(scaleBy(straight, width / straight.w), 40), "mrz")), today);
    if (hit) reads.push(hit.mrz);
  }
  const mrz = merge(reads);
  if (score(mrz) < 2) return null;

  // il resto della pagina: sopra le righe, largo quanto loro
  const wide = box.x1 - box.x0;
  const page = crop(image, box.x0 - wide * 0.06, box.y0 - wide * 0.68, box.x1 + wide * 0.06, box.y0 - h * 0.1);
  let more: PageData = { issued: null, birthPlace: null, fiscalCode: null, address: null, names: [] };
  try {
    const towns = await comuni();
    // la seconda lettura, con altra grandezza e altro contrasto, solo se manca qualcosa
    for (const [width, radius, white] of [[2000, 30, 0.88], [1500, 40, 0.75]]) {
      const now = readPage(await ocr(flatten(scaleBy(page, width / page.w), radius, white), "text"), mrz, towns, today, found.rows);
      more = { issued: more.issued ?? now.issued, birthPlace: more.birthPlace ?? now.birthPlace, fiscalCode: more.fiscalCode ?? now.fiscalCode, address: more.address ?? now.address, names: [...more.names, ...now.names] };
      if (more.birthPlace && (more.issued || !mrz.passport)) break;
    }
  } catch {
    // senza la pagina restano comunque i dati delle righe
  }
  const data: IdData = {
    passport: mrz.passport, fullName: nameOf(mrz, more.names), number: mrz.number, nationality: mrz.nationality,
    birth: mrz.birth, sex: mrz.sex, expiry: mrz.expiry, issued: more.issued, birthPlace: more.birthPlace, fiscalCode: more.fiscalCode, address: more.address,
    sure: { number: mrz.ok.number, birth: mrz.ok.birth, expiry: mrz.ok.expiry },
  };
  return { data, mrz };
}

/** L'altra facciata (il fronte della carta d'identità): niente righe «<<<», vale solo se ci si ritrova la stessa persona. */
async function readFront(photo: Gray, ocr: Ocr, mrz: Mrz, towns: Comune[], today: Date): Promise<PageData | null> {
  const base = small(photo);
  for (const deg of turnsOf(base)) {
    const turned = rotate(base, deg);
    const lines = await ocr(flatten(scaleBy(turned, 2000 / turned.w), 30, 0.88), "text");
    const all = lines.map((l) => l.map((w) => w.text).join(" ")).join("\n");
    const squeezed = plain(all).replace(/[^A-Z0-9]/g, "");
    if ((mrz.birth && datesIn(all).includes(mrz.birth)) || squeezed.includes(mrz.number)) return readPage(lines, mrz, towns, today);
  }
  return null;
}

/** Una o più foto dello stesso documento (fronte e retro). `null` = nessuna foto ha le righe «<<<» leggibili. */
export async function readDocument(photos: Gray[], ocr: Ocr, comuni: () => Promise<Comune[]>, today = new Date()): Promise<IdData | null> {
  let main: { data: IdData; mrz: Mrz; at: number } | null = null;
  for (let at = 0; at < photos.length && !main; at++) {
    const hit = await readRows(photos[at], ocr, comuni, today);
    if (hit) main = { ...hit, at };
  }
  if (!main) return null;
  const { data, mrz } = main;
  for (let at = 0; at < photos.length; at++) {
    if (at === main.at || (data.issued && data.birthPlace)) continue;
    const more = await readFront(photos[at], ocr, mrz, await comuni(), today).catch(() => null);
    if (!more) continue;
    data.issued ??= more.issued;
    data.birthPlace ??= more.birthPlace;
    data.fiscalCode ??= more.fiscalCode;
    data.address ??= more.address;
    data.fullName = nameOf(mrz, more.names, data.fullName);
  }
  return data;
}
