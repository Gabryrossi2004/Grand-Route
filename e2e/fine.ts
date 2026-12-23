import { readFileSync } from "node:fs";

// A fine prove: nessuna lettura o scrittura dei dati deve essere finita in errore, anche se la pagina non lo ha mostrato
// (è così che si scopre, per esempio, una colonna che nel database non c'è), e il sito non deve aver registrato errori.
type Failed = { status: number; method: string; url: string; text: string };

// Errori che le prove provocano apposta
const EXPECTED: RegExp[] = [
  // cercare un viaggio o un cliente di un'altra agenzia: il database risponde «non c'è» (accesso.spec.ts)
  /^406 GET \/rest\/v1\/(trips|clients)\?.*"PGRST116"/s,
];

export default async function fine() {
  const failed = (await (await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/__errors`)).json()) as Failed[];
  const lines = failed.map((f) => `${f.status} ${f.method} ${f.url}\n      ${f.text}`).filter((l) => !EXPECTED.some((r) => r.test(l)));
  const site = readFileSync(`${process.env.E2E_DIR}/site.log`, "utf8").split("\n").filter((l) => /⨯|Error:/.test(l));
  const all = [...new Set([...lines, ...site])];
  if (all.length) throw new Error(`Errori nascosti durante le prove (${all.length}):\n  - ${all.slice(0, 30).join("\n  - ")}`);
}
