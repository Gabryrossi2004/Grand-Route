// «i 5 migliori hotel 5 stelle a Sukumvit», «cerca su internet il traghetto per Capri»: domande sul mondo, non sull'agenzia
// (richiesta di Gabriele, 30/12/2026). Qui solo regole, senza rete e senza AI: la ricerca è in webSearchAi.ts.
import { bookingHotelPageOrNull, officialSiteOrNull } from "./hotelNote";

/** «score»: il voto già scritto («Booking 8,9 · Tripadvisor 4,5»). «page»: pagina che parla proprio di questo, da cui prendere la foto. */
export type WebItem = { name: string; area: string; why: string; score: string; site: string | null; booking: string | null; page: string | null };
export type WebSource = { title: string; url: string };
/** «what»: cosa è cambiato, solo in una risposta ricontrollata. «place»: sempre «Città, Paese» in italiano, come nell'archivio degli hotel. «on»: giorno della ricerca, AAAA-MM-GG. */
export type WebFound = { on: string; hotels: boolean; place: string; answer: string; items: WebItem[]; sources: WebSource[]; what?: string };
/** Quello che arriva allo schermo: «photo» è un indirizzo firmato del nostro sito. */
/** La versione nuova proposta dopo un ricontrollo: quella approvata resta finché l'agente non sceglie. */
export type WebNews = { what: string; answer: string; names: string[]; sources: WebSource[] };
/** «stale»: ha più di 30 giorni; «due»: ed è ora di ricontrollarla. «approved»: giorno in cui l'agenzia l'ha approvata; «lasting»: nella memoria comune senza scadenza. */
export type WebShown = Omit<WebFound, "items"> & { approved?: string; lasting?: boolean; stale?: boolean; due?: boolean; news?: WebNews; items: (Omit<WebItem, "page"> & { photo: string | null })[]; kept: { name: string; area: string; why: string; score: string; booking: string | null }[]; free: boolean };

/** Una risposta approvata dall'agenzia, nell'Archivio di Zefiro (0123). */
export type WebKept = { key: string; lang: string; q: string; on: string; checked: string; edited: boolean; answer: string; names: string[] };

/** Una domanda già fatta, nella cronologia di chi l'ha scritta. «on»: giorno della ricerca. */
export type WebAsked = { key: string; q: string; on: string };

export const MAX_ASK = 300;
export const MAX_ITEMS = 10;
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const NET = "(?:su internet|in internet|via internet|sul web|online|in rete|su google|con google|on the internet|on the web|on google)";
const LOOK = "(?:cercami|cerca|cercare|trovami|trova|guarda|controlla|verifica|fai una ricerca|fammi una ricerca|search|look up|look|find|google|googla)";
const POLITE = /^(?:(?:zefiro|per favore|please|puoi|potresti|mi|vorrei|can you|could you)[\s,]+)*/;
const EXPLICIT = new RegExp(`^(?:${LOOK})\\s+(?:.*\\s)?${NET}(?=[\\s:,]|$)|^(?:google|googla)\\s+\\S|^${NET}[\\s:,]+${LOOK}\\s`);

/** Chiede apertamente di cercare su internet? Restituisce cosa cercare, senza «cerca su internet». */
export function explicitWebAsk(text: string): string | null {
  const said = text.replace(/\s+/g, " ").trim().slice(0, MAX_ASK);
  const start = POLITE.exec(plain(said))?.[0].length ?? 0;
  const rest = said.slice(start); // togliere gli accenti così non cambia la lunghezza: «è» resta una lettera
  if (!EXPLICIT.test(plain(rest))) return null;
  const what = rest
    .replace(new RegExp(NET, "i"), " ")
    .replace(new RegExp(`^\\s*(?:${LOOK})(?=[\\s:,])`, "i"), " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:,]+|[\s?!.]+$/g, "");
  return what.length >= 3 ? what : null;
}

const DROP = new Set(
  ("a al allo alla ai agli alle all il lo la le i gli l un una uno di del dello della dei degli delle d dal dalla in nel nella nei nelle su sul sulla sui per con e ed o che chi cosa quale quali qual sono ci c mi me ne " +
    "the of to for in on at and or with an are is there me my some any what which " +
    "zefiro cerca cercami cercare trova trovami dimmi dammi mostrami elenca elencami consigliami consiglia consigli suggerisci suggeriscimi proponi proponimi vorrei voglio puoi potresti favore please search find show give tell recommend suggest list " +
    "migliori migliore meglio top best piu belli bei bel belle buoni bravi good great lista elenco classifica dove vicino zona near around " +
    "come posso possiamo puo si devo how do does can could should i you we").split(" "),
);
const GO = "arriva arrivo arrivi arrivano arriviamo andare andarci va vado vai andiamo raggiungere raggiungo raggiunge raggiungiamo get go reach arrive";
const SAME: Record<string, string> = {
  ...Object.fromEntries(GO.split(" ").map((w) => [w, "arrivare"])),
   alberghi: "hotel", albergo: "hotel", hotels: "hotel", ristorante: "ristoranti", restaurant: "ristoranti", restaurants: "ristoranti", star: "stelle", stars: "stelle", stella: "stelle", lussuosi: "lusso", luxury: "lusso" };

/** Quanti ne vuole: «i 5 migliori» → 5. Le stelle non contano. */
export function howMany(text: string): number | null {
  const m = /\b(\d{1,2})\s+(?!stell|star|giorn|day|nott|night|or[ae]\b|hour|person|people|ann|year|euro|€|km|minut|settiman|week)/.exec(plain(text));
  const n = m ? Number(m[1]) : 0;
  return n >= 1 ? Math.min(n, MAX_ITEMS) : null;
}

/** La stessa domanda scritta in modi diversi: «5 migliori hotel 5 stelle a Sukumvit» = «hotel a 5 stelle Sukumvit». Si salva solo la sua impronta. */
export function askKey(text: string, lang: string): string {
  const count = howMany(text) ?? 5;
  const bag = plain(text)
    // «3 giorni» e «5 giorni» sono domande diverse
    .replace(/(\d+)\s*(giorn|day|nott|night|or[ae]\b|hour|settiman|week|mes[ei]\b|month|person|people|bambin|child|ann[oi]\b|year|euro|km|minut)\w*/g, "$1$2")
    .replace(/(\d)\s*(?:stell\w+|stars?|\*+)/g, "$1stelle")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !DROP.has(w) && !/^\d{1,2}$/.test(w))
    .map((w) => SAME[w] ?? w);
  // da dove si parte: «da Napoli a Capri» non è «da Capri a Napoli»
  const bare = plain(text).replace(/[^a-z0-9]+/g, " ");
  const start = /\b(?:a|ad|al|alla|per|to) [a-z0-9]/.test(bare) ? /\b(?:da|dal|dalla|dall|from) ([a-z0-9]{2,})/.exec(bare)?.[1] : undefined;
  return [lang, count, ...[...new Set(bag)].sort(), ...(start && !DROP.has(start) && !/(?:are|ere|ire)$/.test(start) ? [`da:${start}`] : [])].join(" ");
}

/** Un errore di battitura: una lettera cambiata, tolta o aggiunta («bech» e «beach»). */
function typo(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1 || /\d/.test(a + b)) return false;
  let i = 0;
  while (a[i] && a[i] === b[i]) i++;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y;
}
/** Domande quasi uguali: una parola in più o scritta male. Mai la stessa risposta da sola («Bari» e «Bali»): si propone e sceglie l'agente. */
export function nearAsk(one: string, two: string): boolean {
  const [a, b] = [one.split(" "), two.split(" ")];
  if (a[0] !== b[0]) return false; // lingua
  const left = b.slice(2);
  const alone: string[] = [];
  let same = 0;
  for (const w of a.slice(2)) {
    const at = left.indexOf(w);
    if (at < 0) alone.push(w);
    else {
      left.splice(at, 1);
      same++;
    }
  }
  const place = (w: string) => w.replace(/^da:/, "");
  const more = alone.filter((w) => {
    const at = left.findIndex((v) => typo(place(w), place(v)));
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
  return same >= 2 && more.length + left.length <= 1;
}

// ——— Indirizzi: valgono solo quelli davvero comparsi nei risultati, perché il modello a volte li ricostruisce a memoria ———
export function urlKey(raw: string | null | undefined): string | null {
  try {
    const u = new URL((raw ?? "").trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return `${u.hostname.toLowerCase().replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return null;
  }
}
const COMMON = new Set("hotel hotels resort suites suite boutique grand royal the and ristorante restaurant museo museum tour bar cafe casa villa beach spa inn club by della delle dello degli".split(" "));
/** La pagina parla proprio di questo? Una parola distintiva del nome deve stare nel titolo o nell'indirizzo. */
export function isAbout(name: string, url: string, title: string, place: string): boolean {
  const where = new Set(plain(place).split(/[^a-z0-9]+/));
  const list = plain(name).split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const own = list.filter((w) => !COMMON.has(w) && !where.has(w));
  const text = plain(`${title} ${url}`);
  const wanted = own.length ? own : list;
  // «The 10 best hotels in…»: è una classifica, la foto sarebbe quella di un altro
  if (/\b(?:best|top|migliori)\b/.test(plain(title)) || /(?:best|top-?\d|migliori)/.test(plain(url))) return false;
  return wanted.length > 0 && wanted.every((w) => text.includes(w));
}

export type RawItem = { name: string; area?: string | null; why?: string | null; url?: string | null; booking_url?: string | null; booking_score?: number | null; tripadvisor_score?: number | null };
const squash = (s: string | null | undefined, max: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const score = (n: number, lang: string) => n.toLocaleString(lang === "en" ? "en-GB" : "it-IT", { maximumFractionDigits: 1 });

/** Dal modello allo schermo: via le strutture sotto soglia (Booking 8, Tripadvisor 4: decisione del 17/12) e gli indirizzi non visti. */
export function checkItems(raw: RawItem[], opts: { hotels: boolean; place: string; seen: Map<string, WebSource>; max: number; lang: string }): WebItem[] {
  const names = new Set<string>();
  return raw.flatMap((r): WebItem[] => {
    const name = squash(r.name, 160);
    const id = plain(name).replace(/[^a-z0-9]/g, "");
    if (!id || names.has(id)) return [];
    const bk = r.booking_score != null && r.booking_score <= 10 ? r.booking_score : null;
    const ta = r.tripadvisor_score != null && r.tripadvisor_score <= 5 ? r.tripadvisor_score : null;
    if (opts.hotels && (bk === null || bk < 8 || (ta !== null && ta < 4))) return [];
    names.add(id);
    const area = squash(r.area, 200);
    const hit = opts.seen.get(urlKey(r.url) ?? "");
    const bookingHit = opts.seen.get(urlKey(r.booking_url) ?? "");
    const booking = bookingHit ? bookingHotelPageOrNull(bookingHit.url) : null;
    const page = hit && isAbout(name, hit.url, hit.title, `${area} ${opts.place}`) ? hit.url : null;
    const site = opts.hotels ? officialSiteOrNull(hit?.url, name, `${area} ${opts.place}`) : page;
    return [{
      name, area, why: squash(r.why, 400), booking, site, page: site ?? page ?? booking,
      score: [bk !== null ? `Booking ${score(bk, opts.lang)}` : "", ta !== null ? `Tripadvisor ${score(ta, opts.lang)}` : ""].filter(Boolean).join(" · "),
    }];
  }).slice(0, opts.max);
}

/** «Cerca su Google»: gratis, e quando non c'è un sito sicuro è meglio di un indirizzo sbagliato. */
export const googleHref = (what: string) => `https://www.google.com/search?q=${encodeURIComponent(what)}`;

/** Gli hotel che l'agenzia ha già scelto in quel posto: la città o la zona è nominata nella domanda. */
export function inQuestion(question: string, places: string[]): boolean {
  const said = ` ${plain(question).replace(/[^a-z0-9]+/g, " ")} `;
  return places.some((p) => {
    const first = plain(p.split(/[,(–-]/)[0]).replace(/[^a-z0-9]+/g, " ").trim();
    return first.length >= 3 && said.includes(` ${first} `);
  });
}
export const wantsHotels = (question: string) => /\b(?:hotel|hotels|albergh?[oi]|resort|b&b|bed and breakfast|dove dormire|dove alloggiare|where to stay|ryokan|riad|agriturism\w|villaggi\w?)\b/.test(plain(question));

// ——— La foto di una pagina: quella che il sito stesso indica per le anteprime dei link (og:image) ———
const attr = (tag: string, name: string) => new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, "i").exec(tag)?.slice(1).find((x) => x !== undefined) ?? "";
export function previewPhoto(html: string, base: string): string | null {
  const found = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]{0,2000}>/gi)) {
    const key = (attr(tag, "property") || attr(tag, "name")).toLowerCase();
    if (/^(?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)$/.test(key) && !found.has(key)) found.set(key, attr(tag, "content"));
  }
  for (const key of ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"]) {
    const value = found.get(key)?.replace(/&amp;/g, "&").trim();
    if (!value) continue;
    try {
      const url = new URL(value, base);
      if (url.protocol === "http:") url.protocol = "https:";
      if (url.protocol === "https:" && !/logo|favicon|\.svg$/i.test(url.pathname)) return url.toString();
    } catch {} // indirizzo scritto male: si prova il prossimo
  }
  return null;
}
