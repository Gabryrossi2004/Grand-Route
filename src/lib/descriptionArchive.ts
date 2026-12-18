// «Completa le descrizioni» senza AI: prima di chiamare l'AI si cercano descrizioni già scritte
// per la stessa attività — nella Libreria attività dell'agenzia, negli altri viaggi dell'agenzia e
// nella Libreria paesi di Grand Route. Le regole sono prudenti: si riusa una descrizione solo quando
// titolo (e luogo, se c'è) coincidono davvero; nel dubbio l'attività passa all'AI.

import { keywords, normalize } from "@/lib/zefiroLocal";

export type ArchiveSource = "modello" | "agenzia" | "libreria";

export type ArchiveCandidate = {
  title: string;
  location: string | null;
  // null = luogo o esperienza della Libreria paesi (vale solo per visite ed esperienze)
  type: string | null;
  description: string;
  source: ArchiveSource;
};

export type ArchiveQuery = { id: string; type: string; title: string; location: string | null };
export type ArchiveHit = { description: string; source: ArchiveSource };

// Voli e informazioni hanno dettagli che cambiano a ogni viaggio (orari, numeri, documenti): sempre all'AI
const NEVER = new Set(["volo", "info"]);
// Spostamenti e alloggi: solo con stesso nome E stesso luogo
const STRICT = new Set(["alloggio", "transfer", "treno", "traghetto", "crociera"]);
const VISIT = new Set(["attivita", "altro"]);

const MIN_CHARS = 15;
const MAX_CHARS = 1000;

const strip = (html: string | null) =>
  String(html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

// Testo che dipende da un viaggio preciso: date, prezzi, codici di volo o di prenotazione
const TRIP_SPECIFIC = /\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b|\b\d{4}-\d{2}-\d{2}\b|€|\beur(o|os)?\b|\$|\bpnr\b|\bvoucher\b|\bprenotazione n|\bconferma n|\bbooking ref/i;
// codici di volo o di prenotazione in maiuscolo («AZ 784», «LH1234»)
const CODE = /\b[A-Z]{2}\s?\d{3,4}\b/;

export function reusableText(description: string | null): string | null {
  const text = strip(description);
  if (text.length < MIN_CHARS || text.length > MAX_CHARS) return null;
  if (TRIP_SPECIFIC.test(text) || CODE.test(text)) return null;
  return text;
}

function sameType(item: string, cand: string | null): boolean {
  if (cand === null) return VISIT.has(item);
  if (item === cand) return true;
  return VISIT.has(item) && VISIT.has(cand);
}

function sameTitle(a: string, b: string): "exact" | "close" | null {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return null;
  if (na === nb) return "exact";
  // titoli simili: tutte le parole importanti del più corto stanno nel più lungo, e sono almeno 2
  const A = new Set(keywords(a));
  const B = new Set(keywords(b));
  const [small, big] = A.size <= B.size ? [A, B] : [B, A];
  if (small.size < 2) return null;
  for (const w of small) if (!big.has(w)) return null;
  // e il più lungo non aggiunge più di una parola (es. «Visita guidata Colosseo» ~ «Visita guidata al Colosseo»)
  return big.size - small.size <= 1 ? "close" : null;
}

function samePlace(a: string | null, b: string | null): boolean | null {
  const na = normalize(a ?? "");
  const nb = normalize(b ?? "");
  if (!na || !nb) return null; // un luogo manca: non si può dire
  if (na === nb || na.includes(nb) || nb.includes(na)) return true;
  const A = new Set(keywords(na));
  return keywords(nb).some((w) => A.has(w));
}

/** Per ogni attività senza descrizione, la migliore descrizione già scritta (se ce n'è una sicura). */
export function findArchivedDescriptions(items: ArchiveQuery[], candidates: ArchiveCandidate[]): Map<string, ArchiveHit> {
  const usable = candidates
    .map((c) => ({ ...c, text: reusableText(c.description) }))
    .filter((c): c is ArchiveCandidate & { text: string } => c.text !== null);
  const rank: Record<ArchiveSource, number> = { modello: 0, agenzia: 1, libreria: 2 };
  const out = new Map<string, ArchiveHit>();

  for (const item of items) {
    if (NEVER.has(item.type) || normalize(item.title).length < 3) continue;
    const strict = STRICT.has(item.type);
    let best: { score: number; hit: ArchiveHit } | null = null;
    for (const c of usable) {
      if (!sameType(item.type, c.type)) continue;
      const title = sameTitle(item.title, c.title);
      if (!title) continue;
      const place = samePlace(item.location, c.location);
      if (place === false) continue;
      if (strict && (title !== "exact" || place !== true)) continue;
      // la Libreria paesi è già filtrata per paese del viaggio; un'attività dell'agenzia senza luogo
      // vale solo se il titolo è identico
      if (place === null && c.source !== "libreria" && title !== "exact") continue;
      // punteggio: titolo identico, luogo confermato, poi la fonte più vicina all'agenzia
      const score = (title === "exact" ? 0 : 10) + (place === true ? 0 : 5) + rank[c.source];
      if (!best || score < best.score) best = { score, hit: { description: c.text, source: c.source } };
    }
    if (best) out.set(item.id, best.hit);
  }
  return out;
}

/** Luoghi, punti forti ed esperienze della Libreria paesi come possibili descrizioni. */
export function libraryCandidates(sheets: { places?: { name: string; description: string }[]; areas?: { highlights: (string | { name: string; description: string })[] }[]; experiences?: { name: string; description: string }[] }[]): ArchiveCandidate[] {
  const out: ArchiveCandidate[] = [];
  const add = (name: string, description: string) => {
    if (name && description) out.push({ title: name, location: null, type: null, description, source: "libreria" });
  };
  for (const s of sheets) {
    for (const p of s.places ?? []) add(p.name, p.description);
    for (const a of s.areas ?? []) for (const h of a.highlights) if (typeof h !== "string") add(h.name, h.description);
    for (const e of s.experiences ?? []) add(e.name, e.description);
  }
  return out;
}
