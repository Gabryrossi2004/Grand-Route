// Le domande del mestiere (src/lib/zefiroTrade.ts, src/lib/zefiroTradeAnswer.ts, src/data/trade*.ts). Uso: npx tsx scripts/check-trade.ts
// scripts/trade-phrases.json: «domande» sono le 1000 da cui sono nate le regole; «riscritte» le stesse cose dette in altri modi,
// scritte senza guardare le regole; «delSito» i comandi e i dati dell'agenzia, che non devono finire qui.
import { readFileSync } from "node:fs";
import { GLOSSARY, TRADE_ANSWERS } from "../src/data/tradeAnswers";
import { ARTICLES, INSIDE, METE, QUIETER } from "../src/data/tradePlaces";
import { practicalText } from "../src/data/practical";
import { librarySheet } from "../src/lib/countrySheetLibrary";
import { findPlace } from "../src/lib/mappamondoAnswer";
import { norm, parseCommand } from "../src/lib/zefiroCommand";
import { TRADE_IDS, type TradeId } from "../src/lib/zefiroTrade";
import { tradeAnswer } from "../src/lib/zefiroTradeAnswer";

const TODAY = "2026-12-31";
const phrases = JSON.parse(readFileSync(new URL("./trade-phrases.json", import.meta.url), "utf8")) as { domande: Record<string, string[]>; riscritte: Record<string, string[]>; delSito: string[] };
let done = 0, bad = 0;
const ok = (name: string, good: unknown, got?: unknown) => {
  done++;
  if (good) return;
  bad++;
  console.log(`✗ ${name}${got === undefined ? "" : `\n   avuto: ${JSON.stringify(got)}`}`);
};
const understood = (q: string) => {
  let i = parseCommand(q);
  if (i.kind === "flight") i = i.or;
  return i;
};

// segnaposto rimasti, spazi doppi, «di il», «su la Grecia»…
const UGLY = /\{|\bundefined\b|\bnull\b|\bNaN\b|\S  \S| ,|\b(?:di|a|su|in) (?:il|lo|gli) |\b(?:di|a|su|in) l'|\b(?:di|a|su) (?:la|le) [A-Z]/;
for (const [kind, list] of [["domanda", phrases.domande], ["riscritta", phrases.riscritte]] as const) {
  for (const [id, questions] of Object.entries(list)) {
    for (const q of questions) {
      const got = understood(q);
      if (id === "-") { ok(`${kind} «${q}»: non è del mestiere`, got.kind !== "trade", got); continue; }
      if (got.kind !== "trade" || got.id !== id) { ok(`${kind} «${q}»: atteso ${id}`, false, got.kind === "trade" ? got.id : got.kind); continue; }
      const a = tradeAnswer(got.id, got.question, TODAY);
      if (!a) { ok(`${kind} «${q}»: nessuna risposta`, /estate in montagna/.test(q)); continue; }
      const text = [a.text, a.more, a.copy].filter(Boolean).join("\n");
      ok(`${kind} «${q}»: testo rovinato`, !UGLY.test(text), text.match(new RegExp(`.{0,30}(?:${UGLY.source}).{0,30}`))?.[0]);
    }
  }
}
for (const q of phrases.delSito) ok(`del sito «${q}»`, understood(q).kind !== "trade", understood(q));

// ogni argomento ha una risposta, almeno una domanda e almeno un modo diverso di chiederla
const COMPOSED = new Set<TradeId>(["richiesta", "idee", "dove_mando", "meta_economica", "weekend", "senza_folla", "confronto_mete", "glossario"]);
for (const id of TRADE_IDS) {
  ok(`${id}: c'è la risposta`, COMPOSED.has(id) || id in TRADE_ANSWERS);
  ok(`${id}: c'è una frase di prova`, phrases.domande[id]?.length || phrases.riscritte[id]?.length);
}
// le nostre risposte non parlano dell'AI né promettono al posto dell'agenzia
for (const [id, a] of Object.entries(TRADE_ANSWERS)) ok(`${id}: parole vietate`, !/\b(?:claude|anthropic|intelligenza artificiale|garantit[oa] al 100)\b/i.test(JSON.stringify(a)));

// glossario: ogni parola risponde
for (const [keys] of GLOSSARY) for (const key of keys.split("|")) {
  const got = understood(`cosa vuol dire ${key}`);
  const a = got.kind === "trade" && got.id === "glossario" ? tradeAnswer("glossario", got.question, TODAY) : null;
  ok(`glossario «${key}»`, a, got.kind);
}

// mete: paese con la scheda, zona esistente, niente posti sconsigliati
for (const m of METE) {
  const sheet = librarySheet(m.c)?.content;
  ok(`${m.n}: paese ${m.c}`, sheet);
  ok(`${m.n}: zona «${m.a}»`, sheet?.areas?.some((x) => x.name.startsWith(m.a)));
  ok(`${m.n}: nessun avviso di sicurezza`, !practicalText(m.c, "avviso", "it"));
}
for (const [keys, list] of QUIETER) ok(`${keys}: alternative`, list.length >= 2 && keys.split("|").every((k) => k === norm(k)));
for (const key of [...Object.keys(ARTICLES), ...Object.keys(INSIDE)]) ok(`«${key}» scritto come norm()`, key === norm(key));

// i posti e le parole che gli somigliano
const PLACES: [string, string | undefined][] = [
  ["5 notti a Barcellona a giugno", "ES"], ["weekend a Nizza", "FR"], ["Napoli e Capri in 4 giorni", "IT"], ["Monaco di Baviera a dicembre", "DE"], ["Rodi a settembre", "GR"],
  ["una settimana a Kos", "GR"], ["Nairobi e poi il mare", "KE"], ["tre giorni a Riga", "LV"], ["volo per Malé", "MV"], ["weekend a Porto", "PT"], ["un'isola greca tranquilla", "GR"],
  ["si è fatto male alla schiena", undefined], ["che pubblico oggi", undefined], ["un'isola tranquilla", undefined], ["cosa porto a cena", undefined], ["luna di miele", undefined], ["un calice di vino al sole", undefined], ["la prima riga del preventivo", undefined],
];
for (const [q, code] of PLACES) ok(`posto «${q}»`, findPlace(q)?.code === code, findPlace(q));

// casi letti a mano
const say = (q: string) => { const i = understood(q); return i.kind === "trade" ? tradeAnswer(i.id, i.question, TODAY) : null; };
const barcelona = say("4 persone, 5 notti a Barcellona a giugno, circa 2000 euro");
ok("Barcellona: 4 persone, niente giro di Madrid come base", barcelona?.text.includes("4 persone") && !barcelona.text.includes("Madrid"), barcelona?.text);
const passport = say("passaporto scade tra 4 mesi, può andare in Thailandia?");
ok("passaporto: nessun giudizio", passport && !/\b(?:può partire|non può partire|è valido|non è valido|basta così)\b/i.test(passport.text), passport?.text);
const warm = say("dove li mando a febbraio al caldo?");
ok("febbraio al caldo: niente montagna", /Canarie/.test(warm?.text ?? "") && !/Merano|neve/.test(warm?.text ?? ""), warm?.text);
ok("Kenya o Tanzania: tutte e due", /Kenya[\s\S]+Tanzania/.test(say("Kenya o Tanzania per il safari")?.text ?? ""));

console.log(bad ? `${bad} errori su ${done}` : `Domande del mestiere: ${done} controlli a posto.`);
process.exit(bad ? 1 : 0);
