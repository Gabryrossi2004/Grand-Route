// Le risposte del mestiere (solo server, in italiano, senza AI): il testo scritto da noi più quello che dicono le schede dei paesi.
// Alcune si compongono qui: leggere una richiesta, tre idee, dove mandarli, confronto tra mete, weekend, posti più tranquilli, glossario.
// Regole: docs/ZEFIRO-MESTIERE.md. Prove: scripts/check-trade.ts.
import { GLOSSARY, TRADE_ANSWERS, type ComposedId, type FactId, type TradePage } from "@/data/tradeAnswers";
import { ARTICLES, ENGLISH, INSIDE, METE, NO_ARTICLE, QUIETER, type Meta, type Theme } from "@/data/tradePlaces";
import { librarySheet } from "@/lib/countrySheetLibrary";
import { MONTHS_LONG } from "@/lib/countrySheetShared";
import { countryAnswer, findPlace } from "@/lib/mappamondoAnswer";
import { analyzeRequest } from "@/lib/requestAnalysis";
import { norm } from "@/lib/zefiroCommand";
import { withSafetyWarning } from "@/lib/zefiroLocal";
import type { TradeId } from "@/lib/zefiroTrade";
import type { ListRow } from "@/lib/zefiroTypes";

export type TradeReply = { text: string; more?: string; copy?: string; rows?: ListRow[] };

const PAGE: Record<TradePage, ListRow> = {
  nuovo: { label: "Apri Nuovo viaggio", href: "/dashboard/trips/new" },
  preventivi: { label: "Apri i Preventivi", href: "/dashboard/preventivi" },
  rapidi: { label: "Apri il Preventivo rapido", href: "/dashboard/preventivi/rapidi" },
  home: { label: "Apri la Home", href: "/dashboard" },
  viaggi: { label: "Apri i Viaggi", href: "/dashboard/trips" },
  clienti: { label: "Apri i Clienti", href: "/dashboard/clients" },
};

// ——— Il posto nominato ———
const itNames = new Intl.DisplayNames(["it"], { type: "region" });
const enNames = new Intl.DisplayNames(["en-GB"], { type: "region" });
const countryName = (code: string) => itNames.of(code) ?? code;
const SMALL = new Set(["di", "del", "della", "e", "de", "da", "la", "el"]);
type Place = { code: string; area?: string; key: string; name: string; isCountry: boolean };

function placeIn(text: string): Place | null {
  const hit = findPlace(text);
  if (!hit) return null;
  const country = countryName(hit.code);
  const key = (hit.key ?? "").replace(/'/g, " ").trim() || norm(country);
  if (norm(country) === key) return { code: hit.code, key, name: country, isCountry: true };
  // il nome come l'ha scritto lui, con le maiuscole a posto
  const typed = text.replace(/[^\p{L}\d'’ -]+/gu, " ").split(/\s+/);
  const n = key.split(" ").length;
  const at = typed.findIndex((_, i) => norm(typed.slice(i, i + n).join(" ")) === key);
  const raw = at >= 0 ? typed.slice(at, at + n) : key.split(" ");
  const name = raw.map((w, i) => (i > 0 && SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" ").replace(/^Citta\b/, "Città");
  if (/^isol\w+ grec/.test(key)) return { code: "GR", key: "isole greche", name: "isole greche", isCountry: false };
  return { code: hit.code, area: hit.area, key, name, isCountry: false };
}

const VOWEL = /^[aeiouàèéìòù]/i;
/** «la Thailandia», «l'Egitto», «gli Stati Uniti», «Lisbona». */
export function withArticle(p: { code: string; key: string; name: string; isCountry: boolean }): string {
  const join = (article: string) => (article.endsWith("'") ? `${article}${p.name}` : `${article} ${p.name}`);
  const known = ARTICLES[p.key];
  if (known) return join(known);
  if (!p.isCountry || NO_ARTICLE.has(p.code)) return p.name;
  if (["US", "AE"].includes(p.code)) return join("gli");
  if (["NL"].includes(p.code)) return join("i");
  if (["MV", "SC", "PH", "BS", "KM", "KY", "CK", "MH", "SB", "FJ", "VG", "VI", "FO", "FK", "TC", "GM"].includes(p.code)) return p.code === "GM" ? join("il") : join("le");
  if (VOWEL.test(p.name)) return join("l'");
  if (/^(repubblica|nuova|papua|costa|corea|polinesia|bosnia|sierra|guinea|macedonia|guyana|cechia)/i.test(p.name) || (p.name.endsWith("a") && !["KE", "LK", "BW", "RW"].includes(p.code))) return join("la");
  if (/^(s[^aeiou]|z|x|y|gn|ps)/i.test(p.name)) return join("lo");
  return join("il");
}
const CONTRACT: Record<string, Record<string, string>> = {
  su: { la: "sulla ", il: "sul ", lo: "sullo ", gli: "sugli ", i: "sui ", le: "sulle ", "l'": "sull'" },
  a: { la: "alla ", il: "al ", lo: "allo ", gli: "agli ", i: "ai ", le: "alle ", "l'": "all'" },
  di: { la: "della ", il: "del ", lo: "dello ", gli: "degli ", i: "dei ", le: "delle ", "l'": "dell'" },
};
function fillPlace(copy: string, place: Place | null): string {
  const it = place ? withArticle(place) : "[meta]";
  const en = place ? (ENGLISH[place.key] ?? (place.isCountry ? (enNames.of(place.code) ?? place.name) : place.name)) : "[destination]";
  const m = place && it !== place.name ? it.match(/^(l'|\S+)\s?(.*)$/) : null;
  return copy
    .replace(/\b(su|a|di) \{p\}/g, (_, prep: string) => (m ? `${CONTRACT[prep][m[1]]}${m[2]}` : `${prep} ${it}`))
    .replace(/\{p\}/g, it)
    .replace(/\{pen\}/g, en);
}

// ——— Quello che dicono le nostre schede ———
const FACTS: Record<FactId, [title: string, ask: (p: string) => string]> = {
  clima: ["Clima", (p) => `clima ${p}`],
  sicurezza: ["Sicurezza", (p) => `sicurezza ${p}`],
  valigia: ["In valigia", (p) => `valigia ${p}`],
  usanze: ["Usanze", (p) => `usanze ${p}`],
  divieti: ["Dogana e divieti", (p) => `divieti ${p}`],
  acqua: ["Acqua", (p) => `acqua del rubinetto ${p}`],
  salute: ["Salute", (p) => `vaccini ${p}`],
  emergenze: ["Numeri di emergenza", (p) => `emergenze ${p}`],
  moneta: ["Moneta", (p) => `moneta ${p}`],
  mance: ["Mance", (p) => `mance ${p}`],
  prese: ["Prese elettriche", (p) => `prese ${p}`],
  frasi: ["Frasi utili", (p) => `frasi utili ${p}`],
  prenotare: ["Da prenotare prima", (p) => `cosa prenotare prima ${p}`],
  cucina: ["A tavola", (p) => `cucina ${p}`],
  vedere: ["Da vedere", (p) => `cosa vedere ${p}`],
  trasporti: ["Muoversi", (p) => `trasporti ${p}`],
  bambini: ["Con i bambini", (p) => `bambini ${p}`],
  orari: ["Orari", (p) => `orari dei negozi ${p}`],
  documenti: ["Documenti (cittadini italiani)", (p) => `documenti ${p}`],
  errori: ["Da sapere", (p) => `errori da evitare ${p}`],
  acquisti: ["Acquisti", (p) => `souvenir ${p}`],
};
const UPDATE = /^[\s\S]*Situazione a dicembre 2026:[^\n]*\n\n/;

function fact(id: FactId, place: Place, short: boolean): string | null {
  const [title, ask] = FACTS[id];
  const found = countryAnswer(ask(place.name), "it") ?? (place.isCountry ? null : countryAnswer(ask(countryName(place.code)), "it"));
  if (!found) return null;
  const country = countryName(place.code);
  // l'avviso di sicurezza, se serve, si mette una volta sola in cima alla risposta
  let body = id === "sicurezza" ? found : found.replace(UPDATE, "");
  body = body.replace(new RegExp(`^${country} — [^\\n]*:\\n`), "").replace(new RegExp(`^${country}: `), "").replace(/^(?:Da non perdere|Da assaggiare):\n/, "").trim();
  if (short) {
    const lines = body.split("\n");
    if (lines.length > 4 && lines.filter((l) => l.startsWith("•")).length > 3) body = lines.slice(0, 4).join("\n");
  }
  const where = place.isCountry || norm(body).includes(place.key) ? "" : ` (${country})`;
  return `${title}${where}:${body.includes("\n") ? "\n" : " "}${body}`;
}

const facts = (ids: FactId[] | undefined, place: Place | null, short: boolean) => (place && ids ? ids.map((id) => fact(id, place, short)).filter((f): f is string => !!f) : []);
const bullets = (text: string) => text.split("\n").map((l) => `• ${l}`).join("\n");

// ——— Quando: il mese nominato ———
export function monthIn(said: string): number | null {
  const at = MONTHS_LONG.findIndex((m) => new RegExp(`\\b${norm(m)}\\b`).test(said));
  if (at >= 0) return at;
  const feast: [RegExp, number][] = [[/\bferragosto\b/, 7], [/\b(?:natale|capodanno|immacolata|8 dicembre)\b/, 11], [/\bepifania\b/, 0], [/\b(?:pasqua|pasquetta|25 aprile)\b/, 3], [/\b(?:1 maggio|primo maggio)\b/, 4], [/\b2 giugno\b/, 5], [/\b(?:ognissanti|ponte dei morti|1 novembre)\b/, 10], [/\bsan valentino\b/, 1]];
  return feast.find(([re]) => re.test(said))?.[1] ?? null;
}
const LEVEL: Record<string, string> = { O: "periodo ottimo", B: "periodo buono", D: "periodo così così", X: "periodo sconsigliato" };
const areaOf = (code: string, start: string) => librarySheet(code)?.content.areas?.find((a) => a.name.startsWith(start)) ?? null;
const RANK: Record<string, number> = { O: 0, B: 1, D: 2, X: 3 };

/** Com'è quel mese in un paese o in una zona: «periodo ottimo quasi ovunque», «ottimo a …, sconsigliato a …». */
function monthVerdict(place: Place, month: number): string | null {
  const areas = librarySheet(place.code)?.content.areas ?? [];
  const own = areas.find((a) => a.name === place.area) ?? (place.isCountry ? null : areas.find((a) => norm(a.name).includes(place.key)));
  if (own) return `${LEVEL[own.seasons[month]]}. ${own.seasonNote}`;
  if (!areas.length) return null;
  const by = (l: string) => areas.filter((a) => a.seasons[month] === l).map((a) => a.name.split(" (")[0]);
  const levels = new Set(areas.map((a) => a.seasons[month]));
  if (levels.size === 1) return `${LEVEL[[...levels][0]]} in tutte le zone.`;
  return (["O", "B", "D", "X"] as const).filter((l) => by(l).length).map((l) => `${LEVEL[l]}: ${by(l).join(", ")}`).join("; ") + ".";
}

// ——— Dove li mando: dalle mete scelte da noi, con il periodo letto dalle schede ———
const THEMES: [Theme, RegExp][] = [
  ["mare", /\b(?:mare|spiagg\w*|isol[ae]|bagni|al caldo|fa caldo|al sole|c e il sole)\b/], ["terme", /\b(?:term[ei]|spa|benessere)\b/], ["shopping", /\bshopping\b/], ["animali", /\b(?:animal\w*|zoo|safari)\b/], ["architettura", /\b(?:architettura|palazzi|castelli)\b/],
  ["musei", /\b(?:muse[oi]|arte|mostr[ae])\b/], ["cibo", /\b(?:cibo|cucina|mangiare|gastronomi\w*)\b/], ["vino", /\b(?:vino|cantine)\b/], ["mercati", /\bmercat\w*\b/], ["neve", /\b(?:neve|sci|sciare|mercatini)\b/], ["montagna", /\bmontagna\b/],
  ["cammino", /\b(?:trekking|cammin\w*|sentieri)\b/], ["natura", /\bnatura\b/], ["romantico", /\b(?:romantic\w*|luna di miele|san valentino)\b/], ["citta", /\bcitta\b/],
];
const YOUNG = /\b(?:bambin\w*|bimb\w*|neonat\w*|figli piccoli)\b/;
const HAUL: Record<Meta["h"], string> = { b: "viaggio breve", m: "medio raggio", l: "lungo raggio" };

// «al fresco» d'estate: solo dove è fresco davvero
const COOL = new Set(["NO", "IS", "GB", "IE", "FI", "SE", "DK", "EE", "LV", "LT", "CH", "AT", "SI"]);
const FRESH = /\b(?:al fresco|fa fresco|senza caldo)\b/;
const howMany = (n: number) => (n === 1 ? "una proposta" : n === 2 ? "due proposte" : "tre proposte");

function choose(said: string, options: { short?: boolean; cheap?: boolean }): { m: Meta; season: string | null; note: string }[] {
  const month = monthIn(said);
  const themes = THEMES.filter(([, re]) => re.test(said)).map(([t]) => t);
  const kids = YOUNG.test(said);
  const fresh = FRESH.test(said);
  const near = options.short || /\b(?:non ha mai volato lontano|voli brevi|no voli lunghi|poche ore)\b/.test(said);
  const list = METE.map((m) => {
    const area = areaOf(m.c, m.a);
    const season = area && month !== null ? area.seasons[month] : null;
    const hit = themes.filter((t) => m.t.includes(t)).length;
    const score = (season ? RANK[season] * 3 : 0) + (themes.length ? (themes.length - hit) * 4 : 0) + (kids && !m.t.includes("bimbi") ? 2 : 0) + (near && m.h !== "b" ? (m.h === "l" ? 20 : options.short ? 9 : 3) : m.h === "b" ? 0 : 0.5) + (options.cheap ? (m.cheap ? 0 : 3) + (m.h === "l" ? 6 : 0) : 0);
    return { m, season, note: area?.seasonNote ?? "", hit, score };
  })
    .filter((x) => (!x.season || x.season === "O" || x.season === "B") && (!themes.length || x.hit > 0) && (!fresh || COOL.has(x.m.c)))
    .sort((a, b) => a.score - b.score);
  // tre proposte diverse tra loro: mai due dello stesso paese; quando la distanza è libera, al massimo due dello stesso raggio
  const out: typeof list = [];
  for (const x of list) {
    if (out.some((o) => o.m.c === x.m.c) || (!near && !options.cheap && out.filter((o) => o.m.h === x.m.h).length >= 2)) continue;
    out.push(x);
    if (out.length === 3) break;
  }
  return out;
}

const inMonth = (month: number | null) => (month === null ? "" : ` ${/^[ao]/.test(MONTHS_LONG[month]) ? "ad" : "a"} ${MONTHS_LONG[month]}`);
const lineOf = (x: ReturnType<typeof choose>[number], haul: boolean) => `• ${x.m.n}${haul ? ` (${HAUL[x.m.h]}${x.season ? `, ${LEVEL[x.season]}` : ""})` : x.season ? ` (${LEVEL[x.season]})` : ""}: ${x.m.why}.`;
const notesOf = (list: ReturnType<typeof choose>) => list.filter((x) => x.note).map((x) => `${x.m.n}: ${x.note}`).join("\n");

// ——— Leggere una richiesta ———
const NEAR = new Set("AL AD AT BE BA BG CZ CY HR DK EE FI FR DE GR HU IS IE IT LV LT LU MT MC ME NL MK NO PL PT RO SM RS SK SI ES SE CH GB TN MA EG TR JO".split(" "));
const WISHES: [RegExp, string][] = [
  [/\b(?:sveglie all alba|sveglie presto|dormire fino a tardi)\b/, "Niente sveglie all'alba: scegli voli ed escursioni dalle 9 in poi. Se una cosa si fa solo presto, dillo prima e lascia che scelgano."],
  [/\b(?:glutine|celiac\w*|allergi\w*|intolleran\w*)\b/, "Alimentazione: scrivila a hotel, compagnia aerea ed escursioni, uno per uno, e fatti rispondere per iscritto."],
  [/\bpaura di volare\b/, "Paura di volare: volo diretto, posto vicino alle ali e il minor numero possibile di voli interni."],
  [/\b(?:niente|no|senza) auto\b/, "Niente auto: poche basi collegate da treni, e transfer o autista per i posti scomodi."],
  [/\b(?:una sola base|una base sola)\b/, "Una sola base: scegli una città ben collegata e fai gite in giornata, al massimo una ogni due giorni."],
  [/\b(?:tour di gruppo|gruppi grandi)\b/, "Niente gruppi grandi: guida privata per mezza giornata, oppure visite fino a 10-12 persone."],
  [/\b(?:camminate brevi|cammina poco|poco a piedi)\b/, "Camminate brevi: hotel centrale, taxi già previsti e soste con una panchina."],
  [/\bvoli notturni\b/, "Niente voli notturni: per il lungo raggio a volte è difficile. Verifica gli orari prima di promettere."],
  [/\britmo lento\b/, "Ritmo lento: una cosa importante al giorno e un pomeriggio libero ogni tre."],
  [/\bvoli lunghi\b/, "Voli lunghi esclusi: se la meta è lontana dillo subito e proponi un'alternativa più vicina con la stessa atmosfera."],
  [/\b(?:budget (?:balla|da tenere|basso|max|massimo)|\d+ al giorno)\b/, "Budget: fatti dire una cifra e se è a persona o totale, con o senza voli. Senza, ogni proposta è un tentativo."],
  [/\b(?:cambia idea)\b/, "Cambia spesso idea: tariffe modificabili e due sole proposte alla volta."],
  [/\b(?:bambin\w*|bimb\w*)\b/, "Con i bambini: età precise alla data del viaggio, camera family confermata, trasferimenti sotto le due ore."],
  [/\b(?:pensionat\w*|anzian\w*)\b/, "Chiedi quanto camminano e se fanno le scale: decide hotel e ritmo."],
];

const NUMBER: Record<string, number> = { due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 };
function daysIn(said: string): number | null {
  const m = said.match(/\b(\d{1,2}|due|tre|quattro|cinque|sei|sette|otto|nove|dieci) (giorni|notti|settimane)\b/);
  if (m) {
    const n = NUMBER[m[1]] ?? Number(m[1]);
    return m[2] === "settimane" ? n * 7 : m[2] === "notti" ? n + 1 : n;
  }
  return /\buna settimana\b/.test(said) ? 7 : null;
}

const KIDS = /\b(un|una|due|tre|quattro|\d) (?:(?:bambin|bimb|ragazzin)[aeio]|figli[aeo]?)\b/;
/** «4» → «4 persone», e i bambini che la lettura della richiesta non ha contato. */
function people(read: string | null | undefined, said: string): string | null {
  const text = read?.replace(/^2 \(coppia\)$/, "una coppia").replace(/^(\d+)$/, "$1 persone");
  const kids = said.match(KIDS);
  return text && kids && !/bambin/.test(text) && /adult|coppia/.test(text) ? `${text} e ${kids[0]}` : text || null;
}

function request(said: string, text: string, place: Place | null, today: string): TradeReply {
  const a = analyzeRequest(text, { today, lang: "it" });
  const month = monthIn(said);
  const days = daysIn(said);
  const far = !!place && !NEAR.has(place.code);
  const read = [place?.name, days ? `${days} giorni` : null, month !== null ? MONTHS_LONG[month] : a.period, people(a.travellers.text, said)].filter(Boolean);
  const out: string[] = [read.length ? `Fin qui so questo: ${read.join(", ")}.` : "Per ora so troppo poco per una bozza seria."];

  const sheet = place ? librarySheet(place.code)?.content : null;
  if (place && days && far && days <= 5) out.push(`${days} giorni per una meta così lontana sono pochi: due se ne vanno in volo. Chiedi se possono arrivare a 8, oppure proponi una meta vicina.`);
  if (place && month !== null) {
    const verdict = monthVerdict(place, month);
    if (verdict) out.push(`${place.name}${inMonth(month)}: ${verdict}`);
  }
  const itineraries = [...(sheet?.itineraries ?? [])].sort((x, y) => (days ? Math.abs(x.days - days) - Math.abs(y.days - days) : 0));
  // «Barcellona» non è «Madrid e città d'arte»: la base deve passare dal posto chiesto
  const base = itineraries.find((i) => !place || place.isCountry || ` ${norm(`${i.title} ${i.route}`)} `.includes(` ${place.key} `));
  const others = itineraries.filter((i) => i !== base).slice(0, 3);
  if (base) out.push(days && base.days > days + 2
    ? `Come base c'è «${base.title}», ma dura ${base.days} giorni: prendine solo l'inizio e resta su una o due tappe.`
    : `Come base puoi partire da «${base.title}» (${base.days} giorni): ${base.route}.`);

  const ask = [
    ...(month === null ? [days ? "Quando, anche solo il mese?" : "Quando, anche solo il mese, e quanti giorni?"] : days === null ? ["Quanti giorni, viaggio compreso?"] : ["Le date sono fisse o si può spostare di qualche giorno?"]),
    ...(a.travellers.text || /\b(?:coppia|famiglia|amic\w*|fratelli|mamma|gruppo|adulti|cliente)\b/.test(said) ? [] : ["Quanti sono, e l'età di eventuali bambini?"]),
    ...(a.budget || /\d+ (?:totali|al giorno|euro)\b/.test(said) ? [] : ["Budget indicativo: a persona o totale, con o senza voli?"]),
    "Da quale aeroporto partono?",
    "Una cosa che vogliono assolutamente e una che non sopportano?",
  ].slice(0, 3);
  out.push(`Prima di scrivere chiederei solo:\n${ask.map((q) => `• ${q}`).join("\n")}`);

  const wishes = WISHES.filter(([re]) => re.test(said)).map(([, w]) => w);
  const more = [
    wishes.length ? bullets(wishes.join("\n")) : null,
    others.length ? `${base ? "Altri itinerari" : `Per ${withArticle({ ...place!, key: norm(countryName(place!.code)), name: countryName(place!.code), isCountry: true })}, itinerari`} già pronti in Libreria:\n${others.map((i) => `• ${i.title} (${i.days} giorni): ${i.route}`).join("\n")}` : null,
    ...facts(["prenotare", "documenti"], place, false),
    "Quando hai le risposte, incolla tutto in «Parti da una richiesta»: controllo date, notti e festività.",
  ].filter(Boolean).join("\n\n");
  return { text: out.join("\n\n"), more, rows: [PAGE.nuovo] };
}

// ——— Confronto tra due mete ———
const cut = (s: string) => s.replace(/^(?:meglio|zefiro|tra|fra|scegliere|scelgo|consigli) /, "").trim();
function compare(text: string, said: string): TradeReply | null {
  const m = text.match(/\b(?:tra|fra)\s(.{2,40}?)\se\s(.{2,40}?)(?=\s(?:per|a|ad|in|con|pro|cosa|quale)\s|[?,.!]|$)/i) ?? text.match(/^(.{2,40}?)\s(?:o|oppure)\s(.{2,40}?)(?=\s(?:per|a|ad|in|con|pro|cosa|quale)\s|[?,.!]|$)/i);
  const a = m && placeIn(cut(m[1]));
  const b = m && placeIn(cut(m[2]));
  if (!a || !b || a.key === b.key) return null;
  const month = monthIn(said);
  const inner = a.code === b.code && (a.isCountry ? b : b.isCountry ? a : INSIDE[a.key] === b.key ? a : INSIDE[b.key] === a.key ? b : null);
  if (inner) {
    const outer = inner === a ? b : a;
    const verdict = month !== null ? monthVerdict(inner, month) ?? monthVerdict(outer, month) : null;
    return {
      text: [
        `${inner.name} è dentro ${withArticle(outer)}: la scelta vera è fermarsi solo lì oppure fare un giro.`,
        `Solo ${inner.name}: ritmo calmo, una valigia sola, si vive il posto. Il contro: si vede una faccia sola e qualche giorno può sembrare uguale all'altro. Va bene fino a 3-4 giorni.`,
        `${outer.name} in giro: più varietà e più ricordi diversi. Il contro: spostamenti, più prenotazioni, più stanchezza. Ha senso da 7 giorni in su.`,
        ...(verdict ? [`${outer.name}${inMonth(month)}: ${verdict}`] : []),
        "La domanda che decide: quanti giorni hanno davvero?",
      ].join("\n\n"),
      more: [bullets(`La via di mezzo piace quasi sempre: base a ${inner.name} e una o due gite in giornata.\nIn gruppo una base sola evita metà delle discussioni.\nSe cambiano idea spesso, tieni libera la seconda parte con tariffe modificabili.`), ...facts(["vedere", "trasporti"], outer, false)].join("\n\n"),
    };
  }
  const side = (p: Place) => {
    const sheet = librarySheet(p.code)?.content;
    const verdict = month !== null ? monthVerdict(p, month) : null;
    const see = (p.area ? sheet?.areas?.find((x) => x.name === p.area)?.highlights : null) ?? sheet?.places.slice(0, 3).map((x) => x.name).join(", ");
    return `${p.name}${verdict ? `\n${month !== null ? `${MONTHS_LONG[month].charAt(0).toUpperCase()}${MONTHS_LONG[month].slice(1)}: ` : ""}${verdict}` : sheet ? `\nPeriodo migliore: ${sheet.facts.bestPeriod}.` : ""}${see ? `\nPerché andarci: ${see}` : ""}${NEAR.has(p.code) ? "" : "\nIl contro: il volo è lungo, sotto gli 8 giorni pesa."}`;
  };
  return {
    text: [side(a), side(b), a.code === b.code ? "Sono nello stesso paese: con una settimana o più si possono mettere insieme." : "Se sono indecisi chiedi una cosa sola: cosa vogliono raccontare al ritorno?"].join("\n\n"),
    more: [a, b].flatMap((p) => facts(["trasporti", "errori"], p, true).map((f) => `${p.name} · ${f}`)).join("\n\n") || undefined,
  };
}

// ——— Le risposte composte ———
function composed(id: ComposedId, said: string, text: string, place: Place | null, today: string): TradeReply | null {
  const month = monthIn(said);
  switch (id) {
    case "glossario": {
      // la parola più lunga che c'è nella domanda: «early check in» prima di «check in»
      const found = GLOSSARY.flatMap(([keys, meaning]) => keys.split("|").map((k) => ({ len: k.length, re: new RegExp(`\\b(?:${k})\\b`), meaning }))).filter((g) => g.re.test(said)).sort((a, b) => b.len - a.len);
      const clean = said.replace(/^.*?\b(?:vuol dire|significa|cos e|cosa e|significato di|si intende per|sigla)\b/, " ");
      const list = [...new Set(found.filter((g) => g.re.test(clean)).map((g) => g.meaning))].slice(0, 4);
      return list.length ? { text: list.join("\n\n") } : null;
    }
    case "richiesta":
      if (!place && said.split(" ").length < 5) return null; // «preventivo Kowalski»: è un nome
      return request(said, text, place, today);
    case "idee": {
      const list = (place && librarySheet(place.code)?.content.itineraries) || [];
      if (!place || !list.length) return null;
      return { text: `Tre strade diverse per ${withArticle(place)}:\n\n${list.slice(0, 3).map((i) => `• ${i.title} (${i.days} giorni): ${i.route}. ${i.description}`).join("\n\n")}\n\nDimmi giorni, periodo e chi parte: scegliamo quella giusta.`, more: facts(["clima", "prenotare", "errori"], place, false).join("\n\n") || undefined, rows: [PAGE.nuovo] };
    }
    case "dove_mando": {
      const list = choose(said, {});
      if (!list.length) return null;
      const warm = /\b(?:mare|caldo|sole)\b/.test(said) && month !== null && [10, 11, 0, 1, 2].includes(month);
      return {
        text: [`Ecco ${howMany(list.length)}${month !== null ? ` che${inMonth(month)} ${list.length === 1 ? "ha" : "hanno"} senso` : ""}:`, list.map((x) => lineOf(x, true)).join("\n"), warm ? "Attenzione: d'inverno il mare davvero caldo vuol dire volo lungo. Vicino a casa c'è il clima mite, non sempre il bagno." : null, "Per scegliere mi serve una cosa: quanti giorni hanno, e quanto volo reggono?"].filter(Boolean).join("\n\n"),
        more: [notesOf(list), bullets("Proponine due al cliente, non tre: decide prima.\nControlla i voli dalla sua città: scrivimi «voli da … a …».\nDocumenti e avvisi della Farnesina vanno verificati prima di mandare la proposta.")].filter(Boolean).join("\n\n"),
        rows: [PAGE.nuovo],
      };
    }
    case "meta_economica": {
      const list = choose(said, { cheap: true });
      if (!list.length) return null;
      return {
        text: [`Dove un budget contenuto rende di più${inMonth(month)}:`, list.map((x) => lineOf(x, true)).join("\n"), "Non chiamarla «versione economica»: metti una cosa bella vera (una cena, una guida, una camera con vista) e risparmia sul resto.", "Prima domanda da fare: la cifra è per tutti o a testa? E quanti giorni?"].join("\n\n"),
        more: [bullets("Meno giorni fatti bene battono una settimana al risparmio.\nPartire di martedì o mercoledì spesso cambia il totale più dell'hotel.\nHotel semplice ma centrale: si risparmia su taxi e tempo.\nColazione inclusa, pranzo al mercato, una cena importante.\nSui ponti i voli salgono: guarda anche il giorno prima o dopo.\nI prezzi vanno verificati al momento: qui non ne invento."), notesOf(list)].filter(Boolean).join("\n\n"),
        rows: [PAGE.rapidi],
      };
    }
    case "weekend": {
      const list = choose(said, { short: true });
      if (!list.length) return null;
      return {
        text: [`${list.length === 3 ? "Tre idee" : list.length === 2 ? "Due idee" : "Un'idea"} per un weekend lungo${inMonth(month)}:`, list.map((x) => lineOf(x, false)).join("\n"), "Conta le ore porta a porta, non il solo volo: sopra le 5 il weekend si accorcia di mezza giornata."].join("\n\n"),
        more: [bullets("Un hotel solo, centrale, prenotato per tutte le notti.\nArrivo entro il primo pomeriggio e rientro dopo le 17, se gli orari lo permettono.\nDue cose prenotate in tutto, il resto a piedi.\nVoli diretti dalla sua città: verifica gli orari del periodo, cambiano con la stagione.\nCon chi non ha mai volato lontano: volo diretto e transfer già pronto all'arrivo."), notesOf(list)].filter(Boolean).join("\n\n"),
      };
    }
    case "senza_folla": {
      const by = (key: string) => QUIETER.find(([keys]) => keys.split("|").includes(key))?.[1];
      const list = place && (by(place.key) ?? by(norm(countryName(place.code))));
      if (!list) {
        const folla = TRADE_ANSWERS.folla;
        return { text: [folla.s, ...facts(folla.c, place, true)].join("\n\n"), more: [bullets(folla.m), ...facts(folla.cm, place, false)].join("\n\n") };
      }
      return {
        text: `Per chi vorrebbe ${withArticle(place)} ma senza folla, guarderei:\n${list.map(([n, why]) => `• ${n}: ${why}.`).join("\n")}\n\nOppure stessa meta, altri orari: dormire in centro, uscire presto, evitare fine settimana e alta stagione.`,
        more: [bullets("Chiedi cosa li attira della meta famosa: è quello che l'alternativa deve avere.\nPresentala come una scelta tua, non come un ripiego: «io ci manderei degli amici».\nServizi e collegamenti sono di solito più semplici: verificali prima di proporre.\nSe hanno una sola occasione nella vita, meglio il posto famoso fatto bene."), ...facts(["clima"], place, true)].join("\n\n"),
      };
    }
    case "confronto_mete":
      return compare(text, said);
  }
}

const NEEDS_PLACE = "Dimmi il paese e aggiungo quello che c'è nelle nostre schede.";
/** Senza la scheda del paese queste non dicono niente: meglio la strada di sempre. */
const ONLY_FACTS = new Set<TradeId>(["passaporto", "documenti_paese", "stagione", "menu"]);

/** La risposta, o null se qui non c'è niente di utile da dire: allora la barra fa come ha sempre fatto. «text»: già passata da spoken(). */
export function tradeAnswer(id: TradeId, text: string, today: string): TradeReply | null {
  const said = norm(text);
  const place = placeIn(text);
  const warn = (reply: TradeReply | null) => (reply && place ? { ...reply, text: withSafetyWarning(reply.text, [place.code], "it", text) } : reply);
  if (!(id in TRADE_ANSWERS)) return warn(composed(id as ComposedId, said, text, place, today));
  const answer = TRADE_ANSWERS[id as keyof typeof TRADE_ANSWERS];
  const now = facts(answer.c, place, true);
  if (ONLY_FACTS.has(id) && place && !now.length) return null;
  const later = facts(answer.cm, place, false);
  return warn({
    text: [answer.s, ...now, ...(answer.c && !place ? [NEEDS_PLACE] : [])].join("\n\n"),
    more: [bullets(answer.m), ...later].join("\n\n"),
    ...(answer.copy ? { copy: fillPlace(answer.copy, place) } : {}),
    ...(answer.go ? { rows: answer.go.map((p) => PAGE[p]) } : {}),
  });
}
