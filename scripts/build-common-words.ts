// Le parole comuni che possono comparire nelle frasi anonime di Zefiro (docs/ZEFIRO-IMPARA.md): npx tsx scripts/build-common-words.ts
// Vengono dai testi del sito, già nostri: parole scritte quasi sempre in minuscolo. I nomi propri hanno la maiuscola e restano fuori.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NAMES } from "../src/lib/zefiroLearn";
import { norm } from "../src/lib/zefiroCommand";

const files: string[] = [];
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.texts\.ts$|sections\.(it|en)\.tsx$|helpGuideText\.ts$/.test(name) || (/countrySheets|countryGuides/.test(path) && /\.(json|ts)$/.test(name) && !/photos/.test(name))) files.push(path);
  }
};
walk("src");
const small = new Map<string, number>();
const big = new Map<string, number>();
for (const file of files) {
  for (const [, before, word] of readFileSync(file, "utf8").matchAll(/(.{0,2})(?<![\p{L}\d_$.])(\p{L}{2,20})(?![\p{L}\d_(:=])/gu)) {
    const key = norm(word);
    if (!/^[a-z]+$/.test(key)) continue;
    if (word === word.toLowerCase()) small.set(key, (small.get(key) ?? 0) + 1);
    else if (/[\p{L},] $/u.test(before)) big.set(key, (big.get(key) ?? 0) + 1); // maiuscola a metà frase
  }
}
// parole d'ufficio che nei testi del sito mancano
const EXTRA = "roba robe saldare saldato saldati arretrato arretrati sospeso sospesi mancano manca manda sistemare sistemato ritardo ritardi pendenti soldi conto debitori gente persone faccende lavori lavoro scoperti urgenti urgente stuff things money owes pending urgent".split(" ");
const kept = [...new Set([...EXTRA, ...[...small].filter(([w, n]) => n >= 3 && (big.get(w) ?? 0) <= n * 0.1 && !NAMES.has(w)).map(([w]) => w)])].sort();
writeFileSync("src/data/commonWords.json", JSON.stringify(kept.join(" ")) + "\n");
console.log(`${files.length} file, ${kept.length} parole`);
