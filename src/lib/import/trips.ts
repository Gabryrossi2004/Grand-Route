import type { ActivityType } from "@/lib/types";
import { isBullet, type DocumentText } from "@/lib/import/documents";
import { fixCaps } from "@/lib/import/clients";
import { isoIfReal, MONTHS, norm, parseDate, type DateOrder, type Table } from "@/lib/import/table";
import { toNotes } from "@/lib/import/notes";
import { GAZETTEER } from "@/data/placesGazetteer";

// Viaggi da file di altri programmi, SENZA AI: programmi giorno per giorno (Word, PDF, testo), elenchi (Excel, CSV)
// e calendari (.ics). Solo regole: il testo resta quello dell'agenzia e ciò che non si riconosce finisce nelle note.

export type ImportActivity = {
  type: ActivityType;
  title: string;
  time: string | null;
  location: string | null;
  description: string | null;
  details: Record<string, string>;
};
export type ImportDay = { title: string | null; html: string | null; activities: ImportActivity[] };
export type TripWarning = "noStart" | "yearGuess" | "datesDiffer" | "missingDays" | "dateRow" | "utc" | "longTrip";
export type ImportTrip = {
  title: string;
  destination: string | null;
  start: string | null;
  end: string | null;
  client: string | null;
  email: string | null;
  price: number | null;
  notes: string | null;
  includes: string | null;
  excludes: string | null;
  mode: "days" | "activities";
  days: ImportDay[];
  warnings: TripWarning[];
};

export type Lang = "it" | "en";
export const MAX_TRIP_DAYS = 90;
export const MAX_TRIPS = 1000;

const DAY_MS = 86_400_000;
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
const cut = (v: string, n: number) => (v.length > n ? `${v.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : v);
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ── Luoghi: nomi dei paesi (dal browser) e mete più richieste ────────────────

type Place = { key: string; it: string; en: string; code?: string };
let countries: Place[] | null = null;
// codici che non sono paesi, oppure di paesi che non esistono più (il Vietnam sarebbe comparso due volte)
const NOT_COUNTRIES = new Set("EU EZ UN XA XB ZZ QO AN BU CS DD DY FX HV NH RH SU TP VD YD YU ZR NT CT JT MI NQ PC PU PZ WK FQ UK AC CP CQ DG EA IC TA".split(" "));
function countryNames() {
  if (countries) return countries;
  const it = new Intl.DisplayNames(["it"], { type: "region" });
  const en = new Intl.DisplayNames(["en"], { type: "region" });
  countries = [];
  for (let a = 65; a <= 90; a++)
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      if (NOT_COUNTRIES.has(code)) continue;
      const [i, e] = [it.of(code) ?? code, en.of(code) ?? code];
      if (i === code) continue;
      for (const k of new Set([norm(i), norm(e)])) if (k.length > 3) countries.push({ key: k, it: i, en: e, code });
    }
  countries.push({ key: "usa", it: "Stati Uniti", en: "United States", code: "US" }, { key: "dubai", it: "Dubai", en: "Dubai", code: "AE" });
  return countries;
}

function placesIn(text: string, list: Place[]): Place[] {
  const t = ` ${norm(text)} `;
  return (
    list
      .map((c) => ({ c, at: t.indexOf(` ${c.key} `) }))
      .filter((h) => h.at >= 0)
      // «Guinea» dentro «Guinea Equatoriale»: vale il nome più lungo
      .filter((h, _, all) => !all.some((o) => o !== h && o.c.key.length > h.c.key.length && o.at <= h.at && o.at + o.c.key.length >= h.at + h.c.key.length))
      .sort((a, b) => a.at - b.at)
      .map((h) => h.c)
  );
}

/** Codici dei paesi scritti per nome in una destinazione. */
export const countriesIn = (text: string) => [...new Set(placesIn(text, countryNames()).flatMap((p) => (p.code ? [p.code] : [])))];

/** Paesi (prima) o località nominate in un testo breve, nell'ordine in cui compaiono. */
export function guessDestination(text: string, lang: Lang): string | null {
  const found = placesIn(text, countryNames());
  const names = found.length ? found : placesIn(text, GAZETTEER.flatMap((p) => p.aliases.map((a) => ({ key: norm(a), it: p.it, en: p.en }))));
  return [...new Set(names.map((p) => p[lang]))].slice(0, 4).join(", ") || null;
}

// ── Date dentro un testo ────────────────────────────────────────────────────

const MONTH = `(?:${Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|")})`;
const WEEKDAYS: [RegExp, number][] = [
  [/^(?:dom|domenica|sun|sunday)$/, 0],
  [/^(?:lun|lunedi|mon|monday)$/, 1],
  [/^(?:mar|martedi|tue|tues|tuesday)$/, 2],
  [/^(?:mer|merc|mercoledi|wed|wednesday)$/, 3],
  [/^(?:gio|giov|giovedi|thu|thur|thurs|thursday)$/, 4],
  [/^(?:ven|venerdi|fri|friday)$/, 5],
  [/^(?:sab|sabato|sat|saturday)$/, 6],
];
const WEEKDAY = "(?:luned[iì]'?|marted[iì]'?|mercoled[iì]'?|gioved[iì]'?|venerd[iì]'?|sabato|domenica|monday|tuesday|wednesday|thursday|friday|saturday|sunday|lun|mar|merc?|giov?|ven|sab|dom|mon|tues?|wed|thur?s?|fri|sat|sun)\\.?";
const DATE = `(?:\\d{4}-\\d{2}-\\d{2}|\\d{1,2}[/.]\\d{1,2}(?:[/.]\\d{4}|[/.]\\d{2})?|\\d{1,2}(?:st|nd|rd|th|°|º)?\\s+(?:of\\s+|di\\s+)?${MONTH}\\b\\.?(?:,?\\s+(?:del\\s+)?\\d{4})?|${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?)`;

type LooseDate = { y: number | null; m: number; d: number; weekday: number | null };

function looseDate(raw: string, weekday: string | undefined, order: DateOrder): LooseDate | null {
  const s = raw.trim().toLowerCase();
  const wd = weekday ? (WEEKDAYS.find(([re]) => re.test(norm(weekday)))?.[1] ?? null) : null;
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]), weekday: wd };
  m = s.match(/^(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?$/);
  let out: LooseDate | null = null;
  if (m) {
    let [d, mo] = [Number(m[1]), Number(m[2])];
    if ((order === "mdy" && d <= 12) || (mo > 12 && d <= 12)) [d, mo] = [mo, d];
    out = { y: m[3] ? Number(m[3].length === 2 ? `20${m[3]}` : m[3]) : null, m: mo, d, weekday: wd };
  } else if ((m = s.match(new RegExp(`^(\\d{1,2})\\D*?(${MONTH})\\b\\D*(\\d{4})?$`)))) out = { y: m[3] ? Number(m[3]) : null, m: MONTHS[m[2]], d: Number(m[1]), weekday: wd };
  else if ((m = s.match(new RegExp(`^(${MONTH})\\.?\\s+(\\d{1,2})\\D*(\\d{4})?$`)))) out = { y: m[3] ? Number(m[3]) : null, m: MONTHS[m[1]], d: Number(m[2]), weekday: wd };
  return out && isoIfReal(out.y ?? 2028, out.m, out.d) ? out : null;
}

/** Senza anno: si ricava dal giorno della settimana, altrimenti dal documento, altrimenti la prossima data utile (da controllare). */
function withYear(date: LooseDate, docYear: number | null, today: string): { iso: string; sure: boolean } | null {
  const make = (y: number) => isoIfReal(y, date.m, date.d);
  if (date.y) {
    const iso = make(date.y);
    return iso ? { iso, sure: true } : null;
  }
  const now = Number(today.slice(0, 4));
  if (docYear) {
    const iso = make(docYear);
    if (iso && (date.weekday === null || new Date(iso).getUTCDay() === date.weekday)) return { iso, sure: true };
  }
  if (date.weekday !== null)
    for (const y of [now, now + 1, now - 1, now + 2, now - 2]) {
      const iso = make(y);
      if (iso && new Date(iso).getUTCDay() === date.weekday) return { iso, sure: true };
    }
  let iso = make(now);
  if (!iso || iso < addDays(today, -30)) iso = make(now + 1) ?? iso;
  return iso ? { iso, sure: false } : null;
}

// ── Programma giorno per giorno ─────────────────────────────────────────────

const ORDINALS: Record<string, number> = {};
["primo first uno one", "secondo second due two", "terzo third tre three", "quarto fourth quattro four", "quinto fifth cinque five", "sesto sixth sei six", "settimo seventh sette seven", "ottavo eighth otto eight", "nono ninth nove nine", "decimo tenth dieci ten", "undicesimo eleventh undici eleven", "dodicesimo twelfth dodici twelve"].forEach((w, i) =>
  w.split(" ").forEach((x) => (ORDINALS[x] = i + 1)),
);
const ORD = `(?:${Object.keys(ORDINALS).join("|")})`;
const SEP = "[\\s:.,;|/•·–—-]*";
// «Giorno 1», «Day 3-4», «GIORNI 5/6», «Giorno uno»
const DAY_FIRST = new RegExp(`^(?:•\\s*)?(?:giorn[oi]|giornata|days?|gg?\\.)\\s*(?:n\\.?\\s*)?[:.]?\\s*(?:(\\d{1,2})(?![\\d/.]*\\d)|(${ORD})\\b)\\s*(?:°|º|ª)?(?:\\s*(?:-|–|—|/|&|\\be\\b|\\band\\b|\\bal?\\b|\\bto\\b)\\s*(?:(?:giorno|day)\\s*)?(\\d{1,2})(?:°|º)?(?![\\d:.]*\\d|\\s*${MONTH}\\b))?(.*)$`, "i");
// «1° giorno», «3°/4° giorno», «1st day», «Primo giorno», «2 giorno»
const NUMBER_FIRST = new RegExp(`^(?:•\\s*)?(?:(\\d{1,2})\\s*(°|º|ª|\\^|'|st|nd|rd|th)?|(${ORD}))\\s*(?:(?:-|–|/|&|\\be\\b|\\band\\b|\\bal\\b)\\s*(\\d{1,2})\\s*(?:°|º|ª|\\^|st|nd|rd|th)?\\s*)?(giorno|giornata|day)\\b(.*)$`, "i");
const DATE_HEAD = new RegExp(`^(?:•\\s*)?(?:(${WEEKDAY}),?\\s+)?(${DATE})(?![\\d/])(.*)$`, "i");

type Heading = { line: number; n: number; to: number; rest: string; date: LooseDate | null };

function takeDate(rest: string, order: DateOrder): { rest: string; date: LooseDate | null } {
  const m = rest.match(new RegExp(`(?:(${WEEKDAY}),?\\s+)?(?<![\\d/.])(${DATE})(?![\\d/])`, "i"));
  if (m && m.index !== undefined && m.index < 40) {
    const date = looseDate(m[2], m[1], order);
    if (date) return { rest: `${rest.slice(0, m.index).replace(/[\s(,:|–—-]+$/, "")} ${rest.slice(m.index + m[0].length).replace(/^[\s),:|–—-]+/, "")}`, date };
  }
  return { rest: rest.replace(new RegExp(`^${SEP}${WEEKDAY}(?=[\\s:,|–—-]|$)`, "i"), ""), date: null };
}
const trimSep = (s: string) => s.replace(new RegExp(`^${SEP}`), "").replace(/[\s:|,;–—-]+$/, "").trim();

function dayHeadings(lines: string[], order: DateOrder): Heading[] {
  const numbered: Heading[] = [];
  lines.forEach((l, line) => {
    let n = 0;
    let to = 0;
    let rest = "";
    const a = l.match(DAY_FIRST);
    if (a && !(a[1] && new RegExp(`^\\s*(?:°|º)?\\s*${MONTH}\\b`, "i").test(a[4]))) {
      n = a[1] ? Number(a[1]) : ORDINALS[a[2].toLowerCase()];
      to = a[3] ? Number(a[3]) : n;
      rest = a[4];
    } else {
      const b = l.match(NUMBER_FIRST);
      // «3 day tour» non è il terzo giorno; «1 giorno a Roma» nemmeno, se non è un titolo
      if (!b || (!b[2] && !b[3] && (b[5].toLowerCase() === "day" || /^\s+[a-zà-ÿ]/.test(b[6])))) return;
      n = b[1] ? Number(b[1]) : ORDINALS[b[3].toLowerCase()];
      to = b[4] ? Number(b[4]) : n;
      rest = b[6];
      if (b[3] && /^\s+[a-zà-ÿ]/.test(rest)) return; // «Primo giorno di viaggio in pullman…» dentro una frase
    }
    if (n < 1 || n > MAX_TRIP_DAYS) return;
    if (to < n || to - n > 20) to = n;
    numbered.push({ line, n, to, ...takeDate(rest, order) });
  });
  if (numbered.length > 0) {
    // sommario all'inizio e poi il programma: la numerazione riparte, si tiene la parte con più testo
    const runs: Heading[][] = [[]];
    for (const h of numbered) {
      const last = runs[runs.length - 1].at(-1);
      if (last && h.n < last.n) runs.push([]);
      runs[runs.length - 1].push(h);
    }
    if (runs.length === 1) return runs[0];
    const size = (r: Heading[], i: number) => {
      const end = runs[i + 1]?.[0].line ?? lines.length;
      return lines.slice(r[0].line, end).join("").length + r.length * 40;
    };
    return runs.map((r, i) => ({ r, s: size(r, i) })).sort((x, y) => y.s - x.s)[0].r;
  }

  // nessun «Giorno N»: titoli con la data, in ordine
  const dated: Heading[] = [];
  lines.forEach((l, line) => {
    if (l.length > 160) return;
    const m = l.match(DATE_HEAD);
    if (!m) return;
    // «12 aprile - 20 aprile 2027» e «12/04 al 20/04» sono il periodo del viaggio, non un giorno
    if (new RegExp(`^\\s*(?:-|–|—|al|to|/|e|and|until|fino al)\\s*(?:${WEEKDAY}\\s+)?(?:${DATE}|\\d{1,2}\\b(?!:))`, "i").test(m[3])) return;
    const date = looseDate(m[2], m[1], order);
    if (date) dated.push({ line, n: 0, to: 0, rest: m[3], date });
  });
  const out: Heading[] = [];
  let first: string | null = null;
  for (const h of dated) {
    const iso = isoIfReal(h.date!.y ?? 2027, h.date!.m, h.date!.d);
    if (!iso) continue;
    first ??= iso;
    let n = daysBetween(first, iso) + 1;
    if (n < 1 && !h.date!.y) n = daysBetween(first, addDays(iso, 365)) + 1; // a cavallo di capodanno
    const last = out.at(-1);
    if (n < 1 || n > MAX_TRIP_DAYS || (last && n < last.n)) continue;
    // stessa data su più righe («12/04 volo», «12/04 hotel»): stesso giorno
    out.push({ ...h, n, to: n });
  }
  return new Set(out.map((h) => h.n)).size >= 2 ? out : [];
}

const TIME = /^(?:•\s*)?(?:(?:ore|h\.?|alle|at)\s*)?(\d{1,2})[:.](\d{2})(?!\d|[/.]\d)(?:\s*(?:-|–|—|\/|alle)\s*\d{1,2}[:.]\d{2})?/i;

/** Paragrafi ed elenchi, con gli orari in grassetto. Il testo non cambia. */
export function linesToHtml(lines: string[]): string {
  let html = "";
  let list = false;
  for (const raw of lines) {
    if (!raw) continue;
    const bullet = isBullet(raw);
    if (bullet !== list) html += bullet ? "<ul>" : "</ul>";
    list = bullet;
    const text = bullet ? raw.slice(2) : raw;
    const m = text.match(TIME);
    const hour = m && Number(m[1]) < 24 && Number(m[2]) < 60 ? m[0] : "";
    const inner = hour ? `<strong>${esc(hour)}</strong>${esc(text.slice(hour.length))}` : esc(text);
    html += bullet ? `<li>${inner}</li>` : `<p>${inner}</p>`;
  }
  return html + (list ? "</ul>" : "");
}

const INCLUDES = /^(?:•\s*)?(?:(?:la\s+|le\s+|il\s+)?(?:quot[ae]|prezzo|tariffa|pacchetto|viaggio)\s+(?:\w+\s+){0,3}(?:comprend\w+|includ\w+)|(?:servizi\s+)?(?:inclus[oi]|compres[oi])(?:\s+nella quota)?|cosa (?:è|e'|e) (?:incluso|compreso)|(?:the\s+)?(?:price|package|rate|tour|cost)\s+includes?|(?:what'?s\s+)?included|inclusions?|services included)\s*:?/i;
const EXCLUDES = /^(?:•\s*)?(?:(?:la\s+|le\s+|il\s+)?(?:quot[ae]|prezzo|tariffa|pacchetto|viaggio)\s+(?:\w+\s+){0,3}non\s+(?:comprend\w+|includ\w+)|(?:servizi\s+)?(?:non (?:inclus[oi]|compres[oi])|esclus[oi]|esclusioni)|cosa non (?:è|e'|e) (?:incluso|compreso)|(?:the\s+)?(?:price|package|rate|tour|cost)\s+(?:does not|doesn'?t|excludes?)(?:\s+include)?|(?:what'?s\s+)?not included|exclusions?|excluded)\s*:?/i;
const SECTION = /^(?:informazioni|info utili|condizioni|termini|note\b|nota bene|n\.?b\.?\b|importante|documenti|penali|annullament|assicurazion|supplement|quotazione|quot[ae]\b|prezz[oi]\b|tariff|costo\b|operativo|piano voli|voli previsti|hotel (?:previsti|selezionati)|sistemazioni previste|partenze|contatti|organizzazione tecnica|useful information|terms|conditions|cancell|insurance|price|cost\b|flights?:|accommodation list|contacts?\b|important|please note|payment|pagament|acconto|saldo)/i;
// una riga di sezione è corta: «Quota per persona: 2.500 €» sì, una frase del programma no
const isSection = (l: string) => l.length <= 110 && !isBullet(l) && SECTION.test(l);
const heading = (re: RegExp, l: string) => {
  const m = l.match(re);
  if (!m) return null;
  const after = l.slice(m[0].length).trim();
  // «Compreso il trasferimento…» è una frase; il titolo finisce lì oppure ha i due punti
  return after === "" || m[0].endsWith(":") || /^(?:quot|la quot|le quot|il prezz|the price|il pacch)/i.test(m[0]) ? after.replace(/^[:\s]+/, "") : null;
};

/** Toglie dal testo fuori dal programma «La quota comprende / non comprende», che hanno il loro posto nel viaggio. */
function takeRates(lines: string[]): { includes: string[]; excludes: string[]; others: string[] } {
  const out = { includes: [] as string[], excludes: [] as string[], others: [] as string[] };
  let into: keyof typeof out = "others";
  for (const l of lines) {
    const no = heading(EXCLUDES, l);
    const yes = no === null ? heading(INCLUDES, l) : null;
    if (no !== null || yes !== null) {
      into = no !== null ? "excludes" : "includes";
      const same = no ?? yes;
      if (same) out[into].push(...same.split(/;\s+/));
      continue;
    }
    if (into !== "others" && isSection(l)) into = "others";
    out[into].push(into === "others" ? l : l.replace(/^•\s*/, "").replace(/;$/, ""));
  }
  return out;
}

const CLIENT = /^(?:client[ei]|passegger[oi]|viaggiator[ei]|intestatario|preparato per|programma per|prepared for|client(?: name)?|travell?ers?|passengers?|guests?|for)\s*:\s*(.+)$/i;
const BORING = /^(?:preventivo|programma(?: di viaggio)?|itinerario(?: di viaggio)?|proposta(?: di viaggio)?|itinerary|travel (?:plan|itinerary|proposal)|quotation|quote|offerta|spett|gent|egr|dear|ciao|buongiorno|client|passegg|viaggiator|prepar|data\b|date\b|dal\b|from\b|periodo|partenza|departure|tel\b|email|www|http|p\.?\s*iva|via\b|n[°.]|rif\b|ref\b)/i;

const fileTitle = (name: string) =>
  name
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[_]+/g, " ")
    .replace(/\s*\((?:\d+|copia|copy)\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

/** Titolo del giorno e, se il titolo contiene anche il testo, il resto. */
function splitTitle(rest: string): { title: string; body: string } {
  const t = trimSep(rest);
  if (t.length <= 110) return { title: t.replace(/\.$/, ""), body: "" };
  const m = t.slice(0, 121).match(/^(.{3,}?[^\s.]{2,})(?:[.!?](?=\s+[A-ZÀ-Ý0-9])|\s+[–—-]\s+|:\s)/);
  if (m) return { title: m[1].trim(), body: t.slice(m[0].length).trim() };
  return { title: cut(t, 80), body: t };
}

export function parseProgramme(doc: DocumentText, fileName: string, opts: { today: string; lang: Lang; order?: DateOrder }): ImportTrip | null {
  const order = opts.order ?? "dmy";
  const lines = doc.lines.map((l) => l.trim()).filter(Boolean);
  const heads = dayHeadings(lines, order);
  if (heads.length === 0) return null;
  const warnings = new Set<TripWarning>();

  const intro = lines.slice(0, heads[0].line);
  let trailer: string[] = [];
  const total = Math.max(...heads.map((h) => h.to));
  const days: { title: string | null; lines: string[] }[] = Array.from({ length: total }, () => ({ title: null, lines: [] }));
  const present = new Set<number>();
  heads.forEach((h, i) => {
    const last = i === heads.length - 1;
    let body = lines.slice(h.line + 1, heads[i + 1]?.line ?? lines.length);
    if (last) {
      const end = body.findIndex((l) => heading(INCLUDES, l) !== null || heading(EXCLUDES, l) !== null || isSection(l));
      if (end >= 0) {
        trailer = body.slice(end);
        body = body.slice(0, end);
      }
    }
    const split = splitTitle(h.rest);
    let { title } = split;
    if (split.body) body = [split.body, ...body];
    // «GIORNO 1» da solo: il titolo è la riga dopo, se è corta
    if (!title && body[0] && body[0].length <= 90 && !isBullet(body[0]) && !/[.;:!?]$/.test(body[0]) && !TIME.test(body[0])) {
      const next = takeDate(body[0], order);
      if (next.date && !h.date) h.date = next.date;
      title = trimSep(next.date ? next.rest : body[0]);
      body = body.slice(1);
    }
    const day = days[h.n - 1];
    title = fixCaps(title);
    if (!day.title) day.title = title || null;
    else if (title && title !== day.title) body = [title, ...body];
    day.lines.push(...body);
    // «Giorni 3-5»: il testo va sul primo, gli altri portano lo stesso titolo
    for (let n = h.n; n <= h.to; n++) {
      present.add(n);
      if (n > h.n && !days[n - 1].title) days[n - 1].title = title || null;
    }
  });
  if (present.size < total) warnings.add("missingDays");

  // date: dai titoli dei giorni, altrimenti dal periodo scritto all'inizio
  const text = lines.join("\n");
  const years = [...text.matchAll(/\b(20[1-4]\d)\b/g)].map((m) => Number(m[1]));
  const introYear = intro.join(" ").match(/\b(20[1-4]\d)\b/);
  const docYear = introYear ? Number(introYear[1]) : (years[0] ?? null);
  let start: string | null = null;
  const dated = heads.filter((h) => h.date);
  if (dated.length > 0) {
    const y = withYear(dated[0].date!, docYear, opts.today);
    if (y) {
      start = addDays(y.iso, 1 - dated[0].n);
      if (!y.sure) warnings.add("yearGuess");
      const wrong = dated.some((h) => {
        const iso = addDays(start!, h.n - 1);
        return Number(iso.slice(5, 7)) !== h.date!.m || Number(iso.slice(8, 10)) !== h.date!.d;
      });
      if (wrong) warnings.add("datesDiffer");
    }
  } else {
    // «dal 12 al 20 aprile 2027», «12-20 aprile», «12/04/2027 - 20/04/2027», «Partenza: 12 aprile»
    const top = [...intro.slice(0, 60), doc.title ?? "", fileTitle(fileName)].join("\n").replace(new RegExp(`\\b(\\d{1,2})\\s*(-|–|—|al|to)\\s*(\\d{1,2}\\s+${MONTH}\\b)`, "gi"), (_, a: string, _s, b: string) => `${a} ${b.replace(/^\d+\s+/, "")} al ${b}`);
    const range = top.match(new RegExp(`(?:(${WEEKDAY})\\s+)?(?<![\\d/.])(${DATE})\\s*(?:-|–|—|al|to|a|until|fino al)\\s*(?:${WEEKDAY}\\s+)?(${DATE})(?![\\d/])`, "i"));
    const single = top.match(new RegExp(`(?:partenza|dal|from|departure|departing|inizio|start)\\D{0,20}?(?:(${WEEKDAY})\\s+)?(${DATE})(?![\\d/])`, "i"));
    const hit = range ?? single;
    const from = hit ? looseDate(hit[2], hit[1], order) : null;
    const to = range ? looseDate(range[3], undefined, order) : null;
    if (from) {
      const y = withYear({ ...from, y: from.y ?? (to?.y ? (from.m > to.m ? to.y - 1 : to.y) : null) }, docYear, opts.today);
      if (y) {
        start = y.iso;
        if (!y.sure) warnings.add("yearGuess");
        const last = addDays(start, total - 1);
        if (to && (Number(last.slice(5, 7)) !== to.m || Number(last.slice(8, 10)) !== to.d)) warnings.add("datesDiffer");
      }
    }
  }
  if (!start) warnings.add("noStart");

  let client: string | null = null;
  for (const l of [...intro, ...trailer]) {
    const m = l.match(CLIENT);
    if (m && /[a-zà-ÿ]{2}/i.test(m[1]) && m[1].length <= 80) {
      client = fixCaps(m[1].replace(/^(?:sig\.?(?:ra|ri|na|re)?\.?|dott\.?(?:ssa)?|mr\.?s?|ms)\s+/gi, "").replace(/[,;]\s*(?:\d.*)?$/, "").trim());
      break;
    }
  }

  const usable = (l: string) => l.length >= 4 && l.length <= 110 && /[a-zà-ÿ]{3}/i.test(l) && !BORING.test(l) && !/@|www\.|https?:/i.test(l) && !isBullet(l);
  const raw = doc.title && usable(doc.title) ? doc.title : (intro.find(usable) ?? fileTitle(fileName));
  const title = cut(fixCaps(trimSep(raw)) || fileTitle(fileName), 150);
  const rates = takeRates([...intro.filter((l) => l !== raw && !CLIENT.test(l)), ...trailer]);
  return {
    title,
    destination: guessDestination(title, opts.lang) ?? guessDestination(fileTitle(fileName), opts.lang) ?? guessDestination(intro.slice(0, 12).join(" "), opts.lang),
    start,
    end: start ? addDays(start, total - 1) : null,
    client,
    email: null,
    price: null,
    notes: toNotes(rates.others, fileName, opts.lang),
    includes: rates.includes.join("\n") || null,
    excludes: rates.excludes.join("\n") || null,
    mode: "days",
    days: days.map((d) => ({ title: d.title ? cut(d.title, 160) : null, html: linesToHtml(d.lines) || null, activities: [] })),
    warnings: [...warnings],
  };
}

// ── Tipo di servizio ────────────────────────────────────────────────────────

const TYPES: [ActivityType, RegExp][] = [
  ["crociera", /\b(crocier\w*|cruise\w*)\b/],
  ["traghetto", /\b(traghett\w*|aliscaf\w*|ferry|ferries|hydrofoil)\b/],
  ["treno", /\b(tren[oi]|trains?|rail|ferroviar\w*|frecciarossa|italo|eurostar|shinkansen|tgv|ave)\b/],
  ["transfer", /\b(transfer\w*|trasferiment\w*|autonoleggio|noleggio|rent a car|car rental|car hire|auto|car|driver|autista|taxi|bus|pullman|coach|ncc|ground)\b/],
  ["volo", /\b(vol[oi]|flights?|aere[oai]|biglietteria|airline|air|fly)\b/],
  ["alloggio", /\b(hotels?|alberg\w*|allogg\w*|sistemazion\w*|pernottament\w*|soggiorn\w*|resort|b b|bed and breakfast|appartament\w*|apartment|agriturism\w*|lodge|riad|ryokan|villa|lodging|accommodations?|check in hotel|stay)\b/],
  ["ristorante", /\b(ristorant\w*|restaurants?|cen[ae]|pranz[oi]|dinner|lunch|brunch|degustazion\w*|dining|meals?)\b/],
  ["info", /\b(info|informazion\w*|note?|nota|promemoria|reminder|assicurazion\w*|insurance|vist[oi]|visa)\b/],
  ["attivita", /\b(attivit\w*|escursion\w*|visit\w*|tour|guida|guide|museo|museum|bigliett\w*|tickets?|esperienz\w*|activit\w*|excursions?|experience|spettacol\w*|show|concert\w*)\b/],
];
export function guessType(type: string, title = ""): ActivityType {
  for (const text of [norm(type), norm(title)]) if (text) for (const [t, re] of TYPES) if (re.test(text)) return t;
  return "attivita";
}

const CONFIRM: Partial<Record<ActivityType, string>> = { volo: "pnr", alloggio: "numero_conferma", transfer: "pnr", treno: "pnr", traghetto: "pnr" };
const SUPPLIER: Partial<Record<ActivityType, string>> = { volo: "compagnia", treno: "compagnia", traghetto: "compagnia", crociera: "compagnia" };

export function toTime(raw: string): string | null {
  const m = raw.trim().match(/^(?:\d{4}-\d{2}-\d{2}[ T])?(?:ore\s*)?(\d{1,2})(?:[:.h](\d{2}))?(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/i);
  if (!m || (!m[2] && !m[3])) return null;
  let h = Number(m[1]);
  if (m[3]) h = (h % 12) + (/^p/i.test(m[3]) ? 12 : 0);
  return h < 24 && Number(m[2] ?? 0) < 60 ? `${String(h).padStart(2, "0")}:${m[2] ?? "00"}` : null;
}

/** «3.500,00 €», «1,234.50», «€ 2500» */
export function toAmount(raw: string): number | null {
  let s = raw.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(s) || s.startsWith("-")) return null;
  const dec = s.match(/[.,](\d{1,2})$/);
  s = dec ? `${s.slice(0, -dec[0].length).replace(/[.,]/g, "")}.${dec[1]}` : s.replace(/[.,]/g, "");
  const n = Number(s);
  return Number.isFinite(n) && n > 0 && n < 10_000_000 ? Math.round(n * 100) / 100 : null;
}

// ── Elenchi (Excel, CSV) ────────────────────────────────────────────────────

export const TRIP_FIELDS = [
  "code", "title", "destination", "start", "end", "client", "client_first", "client_last", "email", "price", "notes",
  "s_day", "s_date", "s_time", "s_type", "s_title", "s_location", "s_end", "s_supplier", "s_confirm", "s_notes",
] as const;
export type TripField = (typeof TRIP_FIELDS)[number];
export type TripTarget = TripField | "extra" | "ignore";
export const TRIP_DATE_FIELDS: TripField[] = ["start", "end", "s_date", "s_end"];

/** Intestazione → campo. «Servizio» = una riga per ogni volo, hotel, visita del viaggio. */
export function guessTripField(header: string): TripTarget {
  const h = norm(header);
  if (!h) return "ignore";
  const has = (re: RegExp) => re.test(h);
  if (has(/\b(consenso|privacy|creazione|creat\w*|inseriment\w*|modific\w*|updated|modified|prenotazione del|data (prenotazione|pratica|preventivo|conferma)|booking date|booked on|nascita|birth\w*|emissione|scadenza|due date)\b/)) return "ignore";
  if (has(/^(giorno|gg|day|n giorno|day number|giorno n|numero giorno)$/)) return "s_day";
  if (has(/\b(e mail|email|mail)\b/)) return has(/\b(agen\w*|fornitore|supplier|vendor)\b/) ? "ignore" : "email";
  const date = has(/\b(data|date|dal|al|inizio|fine|start|end|from|to|il)\b/);
  const service = has(/\b(servizi\w*|service|attivita|activity|hotel|volo|flight|check|item|segment\w*)\b/);
  if (has(/\b(check out|checkout|fine servizio|service end|data fine servizio)\b/)) return "s_end";
  if (has(/\b(check in|checkin|inizio servizio|service (start|date)|data (del )?servizio|data attivita|activity date|item date|data inizio servizio)\b/)) return "s_date";
  if (has(/^(ora|orario|ore|time|start time|ora inizio|ora partenza|hour)\b/)) return "s_time";
  if (has(/\b(rientro|ritorno|return|data fine|fine viaggio|end date|date to|travel end|trip end|arrivo rientro|data al|al)\b/) && !has(/\b(ora|aeroporto|airport|volo|flight)\b/) && !service) return "end";
  if (has(/\b(partenza|departure|data inizio|inizio viaggio|start date|date from|travel start|trip start|travel date|data viaggio|dal)\b/) && !has(/\b(ora|aeroporto|airport|volo|flight|citta|luogo|da)\b/) && !service) return "start";
  if (h === "data" || h === "date" || h === "il") return "s_date";
  if (has(/^(tipo|tipologia|tipo servizio|tipo (di )?servizio|tipologia servizio|categoria|category|type|service type|item type|activity type|categoria servizio)$/)) return "s_type";
  if (has(/\b(fornitore|supplier|vendor|provider|compagnia|operator)\b/) && !has(/\b(codice|id|telefono|phone)\b/)) return has(/\btour operator\b/) ? "extra" : "s_supplier";
  if (has(/\b(conferma|confirmation|pnr|locator|record locator|codice prenotazione|booking (ref|reference|number|code))\b/)) return "s_confirm";
  if (has(/\b(note servizio|note del servizio|service notes?|item notes?)\b/)) return "s_notes";
  if (has(/^(servizio|servizi|attivita|programma|descrizione servizio|descrizione del servizio|service|service name|service description|activity|item|item name|hotel|struttura|nome servizio)$/)) return "s_title";
  if (has(/^(luogo|localita|citta|tappa|location|city|place|luogo servizio|localita servizio)$/)) return "s_location";
  if (has(/\b(pratica|dossier|fascicolo|file number|trip id|booking id|itinerary id|codice viaggio|numero viaggio|n viaggio|trip code|trip number|id viaggio)\b/)) return "code";
  if (has(/\b(destinazion[ei]|meta|paese|nazione|destinations?|country|itinerario|itinerary)\b/) && !has(/\bname|nome|titolo|title\b/)) return "destination";
  if (has(/\b(agente|agent|advisor|consulente|operatore|commission\w*|provvigion\w*|netto|net|costo|cost|margine|markup|profit|mark up)\b/)) return "ignore";
  if (has(/\b(cognome|last name|surname)\b/)) return "client_last";
  if (has(/^(nome|first name|nome cliente|nome intestatario)$/)) return h === "nome" || h === "first name" ? "client_first" : "client";
  if (has(/\b(cliente|clienti|intestatario|nominativo|capogruppo|contraente|passeggero|client|clients|client name|customer|traveler|traveller|lead (guest|passenger|traveler)|primary (contact|traveler|client)|contact)\b/) && !has(/\b(id|codice|telefono|phone|tel|numero|n|indirizzo|address)\b/)) return "client";
  if (has(/^(titolo|viaggio|nome viaggio|titolo viaggio|nome del viaggio|oggetto|trip|trip name|trip title|itinerary name|itinerary title|title|name|pacchetto|tour|evento|event name)$/)) return "title";
  if (has(/\b(importo|prezzo|totale|valore|quota|price|total|amount|selling|vendita|sales?)\b/) && !has(/\b(pax|persone|passeggeri|notti|acconto|saldo|pagato|paid|deposit|due|balance|tax\w*|tasse)\b/)) return "price";
  if (has(/^(note|nota|notes|annotazioni|osservazioni|commenti|comments|description|descrizione)$/)) return "notes";
  if (has(/^(stato|status|stage|pax|n pax|numero pax|persone|numero persone|passeggeri|notti|nights|travel(l)?ers|adulti|bambini|adults|children|acconto|saldo|telefono|phone|cellulare)$/)) return "extra";
  return date && !service && has(/\bviaggio|trip\b/) ? "start" : "ignore";
}
export const isTripHeader = (h: string) => guessTripField(h) !== "ignore";

export function guessTripColumns(table: Table): TripTarget[] {
  const out = table.headers.map(guessTripField);
  // senza «Cognome», la colonna «Nome» accanto alle date è di solito il nome del viaggio
  if (!out.includes("client_last")) out.forEach((t, i) => t === "client_first" && (out[i] = out.includes("client") ? (out.includes("title") ? "ignore" : "title") : "client"));
  if (out.includes("client_last") && out.includes("client_first")) out.forEach((t, i) => t === "client" && (out[i] = "ignore"));
  const services = out.some((t) => t === "s_title" || t === "s_type");
  const trip = out.some((t) => ["code", "title", "destination", "client", "client_last"].includes(t));
  // elenco di viaggi con la sola «Data»: è la partenza; «Località» è la destinazione
  if (!services && trip) {
    out.forEach((t, i) => {
      if (t === "s_date") out[i] = out.includes("start") ? "ignore" : "start";
      if (t === "s_location") out[i] = out.includes("destination") ? "extra" : "destination";
      if (t === "s_supplier" || t === "s_confirm" || t === "s_notes") out[i] = "extra";
    });
  }
  // un solo viaggio, giorno per giorno: «Descrizione» è il programma, «Dal/Partenza» la data del giorno
  if (!trip) {
    if (!services && out.includes("notes")) out[out.indexOf("notes")] = "s_title";
    out.forEach((t, i) => t === "start" && !out.includes("s_date") && (out[i] = "s_date"));
  }
  return out;
}

/** Serve sapere almeno di che viaggio si tratta, oppure cosa succede in ogni giorno. */
export const tripColumnsOk = (targets: TripTarget[]) => targets.some((t) => ["title", "destination", "client", "client_last", "s_title", "s_type"].includes(t));

type Labels = { code: string; others: string; undated: string; confirm: string; supplier: string; tripOf: string };

export function buildTrips(table: Table, targets: TripTarget[], opts: { order: DateOrder; lang: Lang; fileName: string; labels: Labels }): { trips: ImportTrip[]; skipped: number } {
  const { labels } = opts;
  const cols = (f: TripTarget) => targets.flatMap((t, i) => (t === f ? [i] : []));
  const at = Object.fromEntries(TRIP_FIELDS.map((f) => [f, cols(f)])) as Record<TripField, number[]>;
  const extra = cols("extra");
  const services = at.s_title.length + at.s_type.length > 0;
  const single = !targets.some((t) => ["code", "title", "destination", "client", "client_last", "client_first"].includes(t));
  type Group = { rows: string[][]; key: string };
  const groups = new Map<string, Group>();
  let skipped = 0;
  let previous: Group | null = null;
  const one = (r: string[], f: TripField) => at[f].map((i) => r[i]).find(Boolean) ?? "";
  const nameOf = (r: string[]) => fixCaps([one(r, "client_first"), one(r, "client_last")].filter(Boolean).join(" ") || one(r, "client"));

  table.rows.forEach((r, i) => {
    const id = [one(r, "title"), one(r, "destination"), nameOf(r)].map(norm);
    const known = id.some(Boolean);
    const code = norm(one(r, "code"));
    let key: string;
    if (single) key = "file";
    else if (code) key = `c:${code}`;
    else if (services && known) key = `s:${id.join("|")}|${one(r, "start")}`;
    else if (known) key = `r:${i}`;
    else if (services && previous) key = previous.key; // celle unite: il viaggio è scritto solo sulla prima riga
    else {
      if (r.some(Boolean)) skipped++;
      return;
    }
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { rows: [], key }));
    g.rows.push(r);
    previous = g;
  });

  const trips: ImportTrip[] = [];
  for (const { rows } of groups.values()) {
    const warnings = new Set<TripWarning>();
    const first = (f: TripField) => rows.map((r) => one(r, f)).find(Boolean) ?? "";
    const date = (raw: string) => {
      const iso = parseDate(raw, opts.order);
      if (!iso && /[1-9]/.test(raw)) warnings.add("dateRow");
      return iso;
    };
    const names = [...new Map(rows.map(nameOf).filter(Boolean).map((n) => [norm(n), n])).values()];
    const destination = first("destination");
    let title = first("title");
    // il «titolo» di un elenco di servizi può ripetere il servizio: qui conta solo se c'è
    if (!title) title = destination || (names[0] ? labels.tripOf.replace("{name}", names[0]) : single ? fileTitle(opts.fileName) : first("code"));
    if (!title) {
      skipped += rows.length;
      continue;
    }
    let start = date(first("start"));
    let end = date(first("end"));

    type Service = { date: string | null; day: number | null; act: ImportActivity };
    const list: Service[] = [];
    // fornitori, note e conferme senza un loro posto: nelle note dell'agenzia, perché la descrizione la legge anche il cliente
    const inside: string[] = [];
    if (services) {
      let lastDate: string | null = null;
      let lastDay: number | null = null;
      for (const r of rows) {
        const [name, kind, where, supplier, confirm] = (["s_title", "s_type", "s_location", "s_supplier", "s_confirm"] as const).map((f) => one(r, f));
        const rawDate = one(r, "s_date");
        const dayNo = one(r, "s_day").match(/\d{1,2}/);
        const when: string | null = rawDate ? date(rawDate) : !dayNo && !one(r, "s_day") ? lastDate : null;
        const day: number | null = dayNo ? Number(dayNo[0]) : !rawDate ? lastDay : null;
        if (rawDate) lastDate = when;
        if (dayNo) lastDay = day;
        if (!name && !kind && !supplier) continue;
        const type = guessType(kind, `${name} ${supplier}`);
        const details: Record<string, string> = {};
        const more: string[] = [];
        if (confirm) {
          if (CONFIRM[type]) details[CONFIRM[type]!] = confirm;
          else more.push(`${labels.confirm}: ${confirm}`);
        }
        const full = name || supplier || kind;
        const short = full.length > 110 ? splitTitle(full) : { title: full, body: "" };
        if (supplier && supplier !== full) {
          if (SUPPLIER[type]) details[SUPPLIER[type]!] = supplier;
          else more.push(`${labels.supplier}: ${supplier}`);
        }
        const until = one(r, "s_end");
        if (until && type === "alloggio") {
          const d = date(until);
          if (d && (!when || d > when)) details.data_check_out = d;
        }
        const time = toTime(one(r, "s_time")) ?? toTime(rawDate.match(/\d{1,2}:\d{2}/)?.[0] ?? "");
        const description = short.body && !short.title.endsWith("…") ? short.body : short.body ? full : "";
        more.push(...at.s_notes.map((i) => r[i]).filter(Boolean));
        if (more.length) inside.push(`${short.title}: ${more.join(" · ")}`);
        list.push({ date: when, day, act: { type, title: cut(short.title, 200), time: time === "00:00" ? null : time, location: where || null, description: description || null, details } });
      }
    }
    const when = list.flatMap((s) => (s.date ? [s.date] : [])).sort();
    if (when.length && (!start || when[0] < start)) start = when[0];
    if (when.length && (!end || when[when.length - 1] > end)) end = when[when.length - 1];
    for (const s of list) if (s.act.details.data_check_out && (!end || s.act.details.data_check_out > end) && at.end.length === 0) end = s.act.details.data_check_out;
    const maxDay = Math.max(0, ...list.map((s) => (s.date ? 0 : (s.day ?? 0))));
    if (start && maxDay && (!end || addDays(start, maxDay - 1) > end)) end = addDays(start, maxDay - 1);
    if (start && end && end < start) {
      warnings.add("dateRow");
      end = null;
    }
    let length = start && end ? daysBetween(start, end) + 1 : maxDay;
    if (length > MAX_TRIP_DAYS) {
      warnings.add("longTrip");
      length = MAX_TRIP_DAYS;
    }
    if (!start) warnings.add("noStart");
    const days: ImportDay[] = Array.from({ length }, () => ({ title: null, html: null, activities: [] }));
    const undated: string[] = [];
    for (const s of list) {
      const n = s.date && start ? daysBetween(start, s.date) : s.day ? s.day - 1 : -1;
      if (days[n]) days[n].activities.push(s.act);
      else undated.push([s.act.title, s.act.location, s.act.description, ...Object.values(s.act.details)].filter(Boolean).join(" · "));
    }
    // in ogni giorno prima gli orari in ordine; chi non ha orario resta dov'era nel file
    for (const d of days) if (d.activities.every((a) => a.time)) d.activities.sort((a, b) => a.time!.localeCompare(b.time!));

    const notes: string[] = [];
    if (first("code")) notes.push(`${labels.code}: ${first("code")}`);
    if (names.length > 1) notes.push(`${labels.others}: ${names.slice(1).join(", ")}`);
    const seen = new Set<string>();
    for (const r of rows) {
      for (const i of at.notes) if (r[i] && !seen.has(r[i])) notes.push(r[i]), seen.add(r[i]);
      for (const i of extra) {
        const v = r[i] && (table.headers[i] ? `${table.headers[i]}: ${r[i]}` : r[i]);
        if (v && !seen.has(v)) notes.push(v), seen.add(v);
      }
    }
    notes.push(...inside, ...undated.map((u) => `${labels.undated}: ${u}`));
    trips.push({
      title: cut(fixCaps(title), 150),
      destination: destination ? cut(fixCaps(destination), 150) : guessDestination(title, opts.lang),
      start,
      end: end ?? null,
      client: names[0] ?? null,
      email: first("email").split(/[;,\s]+/)[0].toLowerCase() || null,
      price: toAmount(first("price")),
      notes: toNotes(notes.flatMap((n) => n.split("\n")), opts.fileName, opts.lang),
      includes: null,
      excludes: null,
      mode: "activities",
      days,
      warnings: [...warnings],
    });
  }
  return { trips, skipped };
}

/** Sposta tutto il viaggio alla nuova partenza (o la imposta, se il file non la diceva). */
export function moveTrip(trip: ImportTrip, start: string | null): ImportTrip {
  const by = start && trip.start ? daysBetween(trip.start, start) : 0;
  const length = Math.max(trip.days.length, trip.start && trip.end ? daysBetween(trip.start, trip.end) + 1 : 0);
  return {
    ...trip,
    start,
    end: start && length > 0 ? addDays(start, length - 1) : null,
    days: by
      ? trip.days.map((d) => ({
          ...d,
          activities: d.activities.map((a) => (a.details.data_check_out ? { ...a, details: { ...a.details, data_check_out: addDays(a.details.data_check_out, by) } } : a)),
        }))
      : trip.days,
    warnings: [...trip.warnings.filter((w) => w !== "noStart" && w !== "yearGuess" && w !== "datesDiffer"), ...(start ? [] : (["noStart"] as const))],
  };
}

// ── Calendari (.ics) ────────────────────────────────────────────────────────

const icsText = (v: string) => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();

type Moment = { date: string; time: string | null; utc: boolean };
function icsMoment(value: string, zone: string | null): Moment | null {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const date = isoIfReal(Number(m[1]), Number(m[2]), Number(m[3]));
  if (!date) return null;
  if (!m[4]) return { date, time: null, utc: false };
  if (!m[7]) return { date, time: `${m[4]}:${m[5]}`, utc: false };
  if (zone)
    try {
      const local = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short", timeStyle: "short" }).format(new Date(`${date}T${m[4]}:${m[5]}:00Z`));
      return { date: local.slice(0, 10), time: local.slice(11, 16), utc: false };
    } catch {
      // fuso sconosciuto
    }
  return { date, time: `${m[4]}:${m[5]}`, utc: true };
}

/** Un calendario = un viaggio. Null se è vuoto; «calendar» se copre troppo tempo per essere un solo viaggio. */
export function parseIcs(text: string, fileName: string, lang: Lang): ImportTrip | "calendar" | null {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
  const warnings = new Set<TripWarning>();
  let zone: string | null = null;
  let name = "";
  type Event = Record<string, string>;
  const events: Event[] = [];
  let cur: Event | null = null;
  let depth = 0;
  for (const l of lines) {
    const m = l.match(/^([A-Z-]+)((?:;(?:"[^"]*"|[^:;])*)*):(.*)$/i);
    if (!m) continue;
    const key = m[1].toUpperCase();
    if (key === "BEGIN" && m[3] === "VEVENT") cur = {};
    else if (key === "END" && m[3] === "VEVENT") {
      if (cur && cur.STATUS !== "CANCELLED") events.push(cur);
      cur = null;
    } else if (key === "BEGIN" && cur) depth++;
    else if (key === "END" && cur) depth--;
    else if (cur && depth === 0) cur[key] ??= m[3];
    else if (key === "X-WR-CALNAME") name = icsText(m[3]);
    else if (key === "X-WR-TIMEZONE") zone = m[3].trim();
  }
  type Item = { from: Moment; to: string; title: string; location: string; description: string };
  const items: Item[] = events.flatMap((e) => {
    const from = icsMoment(e.DTSTART ?? "", zone);
    if (!from) return [];
    if (from.utc) warnings.add("utc");
    const end = icsMoment(e.DTEND ?? "", zone);
    // per gli eventi di un giorno intero la fine è il giorno dopo l'ultimo
    const to = !end ? from.date : from.time ? end.date : end.date > from.date ? addDays(end.date, -1) : from.date;
    return [{ from, to, title: icsText(e.SUMMARY ?? "") || "—", location: icsText(e.LOCATION ?? ""), description: icsText(e.DESCRIPTION ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ") }];
  });
  if (items.length === 0) return null;
  items.sort((a, b) => a.from.date.localeCompare(b.from.date) || (a.from.time ?? "").localeCompare(b.from.time ?? ""));
  const start = items[0].from.date;
  // l'hotel di un calendario finisce la mattina della partenza: quel giorno fa parte del viaggio
  const hotel = (i: Item) => guessType(i.title, i.location) === "alloggio";
  const end = items.reduce((m, i) => [m, i.to, ...(hotel(i) && !i.from.time && i.to > i.from.date ? [addDays(i.to, 1)] : [])].sort().at(-1)!, start);
  if (daysBetween(start, end) >= MAX_TRIP_DAYS) return "calendar";
  // un evento lungo quanto tutto il viaggio ne è il titolo
  const whole = items.find((i) => !i.from.time && i.from.date === start && i.to === end && end > start && items.length > 1 && !hotel(i));
  const title = whole?.title ?? (name || fileTitle(fileName));
  const days: ImportDay[] = Array.from({ length: daysBetween(start, end) + 1 }, () => ({ title: null, html: null, activities: [] }));
  for (const i of items) {
    if (i === whole) continue;
    const type = guessType(i.title, i.location);
    days[daysBetween(start, i.from.date)].activities.push({
      type,
      title: cut(i.title, 200),
      time: i.from.time,
      location: i.location ? cut(i.location, 200) : null,
      description: i.description || null,
      details: type === "alloggio" && i.to > i.from.date ? { data_check_out: i.from.time ? i.to : addDays(i.to, 1) } : {},
    });
  }
  return {
    title: cut(title, 150),
    destination: guessDestination(title, lang) ?? guessDestination(items.map((i) => i.location).join(" "), lang),
    start,
    end,
    client: null,
    email: null,
    price: null,
    notes: whole?.description ? toNotes(whole.description.split("\n"), fileName, lang) : null,
    includes: null,
    excludes: null,
    mode: "activities",
    days,
    warnings: [...warnings],
  };
}
