// Guida pratica dei paesi: brevi consigli per argomento (valigia, usanze, divieti, acqua, emergenze...), in italiano e
// in inglese. Testi scritti da noi: fonti, metodo e punti verificati sono in docs/GUIDA-PAESI.md. Controlli: npx tsx scripts/check-practical.ts
import gruppo1 from "./gruppo-1.json";
import gruppo2 from "./gruppo-2.json";
import gruppo3 from "./gruppo-3.json";
import gruppo4 from "./gruppo-4.json";
import gruppo5 from "./gruppo-5.json";
import gruppo6 from "./gruppo-6.json";
import gruppo7 from "./gruppo-7.json";
import gruppo8 from "./gruppo-8.json";
import gruppo9 from "./gruppo-9.json";
import gruppo10 from "./gruppo-10.json";
import avvisi from "./avvisi.json"; // avvisi dei paesi dei gruppi 1-9

// «avviso»: paese sconsigliato, tutto o in gran parte. «zone»: sconsigliate solo alcune zone. Mai tutti e due
export const PRACTICAL_TOPICS = [
  "avviso", "zone", "valigia", "usanze", "divieti", "acqua", "salute", "sicurezza", "emergenze", "internet",
  "mance", "acquisti", "orari", "bambini", "frasi", "prenotare", "errori",
] as const;
export type PracticalTopic = (typeof PRACTICAL_TOPICS)[number];
export type PracticalText = { it: string; en: string };
export type PracticalSheet = Partial<Record<PracticalTopic, PracticalText>>;

const FILES = [gruppo1, gruppo2, gruppo3, gruppo4, gruppo5, gruppo6, gruppo7, gruppo8, gruppo9, gruppo10] as unknown as Record<string, PracticalSheet>[];
export const PRACTICAL = Object.assign({}, ...FILES) as Record<string, PracticalSheet>;
for (const [code, warning] of Object.entries(avvisi as Record<string, PracticalSheet>)) PRACTICAL[code] = { ...warning, ...PRACTICAL[code] };

export function practicalText(code: string, topic: PracticalTopic, lang: "it" | "en" = "it"): string | null {
  return PRACTICAL[code]?.[topic]?.[lang] ?? null;
}

// Per la scheda paese: solo gli argomenti presenti, nell'ordine di lettura
export type PracticalRow = { topic: PracticalTopic; text: string };
export function practicalRows(code: string, lang: "it" | "en" = "it"): PracticalRow[] {
  return PRACTICAL_TOPICS.flatMap((topic) => {
    const text = practicalText(code, topic, lang);
    return text ? [{ topic, text }] : [];
  });
}
