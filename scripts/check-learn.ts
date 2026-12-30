// Controlli su Zefiro che impara: npx tsx scripts/check-learn.ts
import commonWords from "../src/data/commonWords.json";
import { mailText } from "../src/lib/zefiroMail";
import { anonymous, applyPhrases, habitOf, isMailStyle, isPhrase, learnPhrase, lessonFrom, mailStyleOf, missed } from "../src/lib/zefiroLearn";

let done = 0, bad = 0;
function check(what: string, got: unknown, want: unknown) {
  done++;
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  bad++;
  console.error(`✗ ${what}\n   atteso: ${JSON.stringify(want)}\n   avuto:  ${JSON.stringify(got)}`);
}

for (const [failed, meant, want] of [
  ["roba di Rossi", "viaggio Rossi", ["roba di …", "viaggio …"]],
  ["fammi vedere la cartella di Della Valle", "viaggio Della Valle", null], // «della» è una parola di cornice: il nome resta «valle»
  ["fammi vedere la cartella Kowalski", "viaggio Kowalski", ["fammi vedere la cartella …", "viaggio …"]],
  ["robe da saldare", "pagamenti scaduti", ["robe da saldare", "pagamenti scaduti"]],
  ["show me the stuff for Kowalski", "trip Kowalski", ["show me the stuff for …", "trip …"]],
  // niente regola: manca il nome, c'è un nome, un numero, un indirizzo, un'email da scrivere
  ["viaggio Rosi", "viaggio Rossi", null],
  ["Rossi Mario", "clienti", null],
  ["roba 3491234567", "clienti", null],
  ["roba anna@example.com", "clienti", null],
  ["roba", "invia una mail a a@b.it chiedendo i prezzi", null],
  ["Kowalski", "viaggio Kowalski", null],
  ["clienti", "clienti", null],
] as [string, string, [string, string] | null][]) {
  const got = learnPhrase(failed, meant);
  if (failed.includes("Della Valle")) { check(`«${failed}»: il nome non resta mai`, /valle/.test(JSON.stringify(got)), false); continue; }
  check(`«${failed}» → «${meant}»`, got && [got.when, got.means], want);
}

const known = [{ when: "roba di …", means: "viaggio …" }, { when: "robe da saldare", means: "pagamenti scaduti" }, { when: "… com e messo", means: "pagamenti …" }];
for (const [text, want] of [
  ["Roba di Bianchi", "viaggio bianchi"],
  ["roba della famiglia De Santis", "viaggio famiglia de santis"],
  ["fammi vedere le robe da saldare", "pagamenti scaduti"],
  ["Bianchi com'è messo?", "pagamenti bianchi"],
  ["roba", null],
  ["viaggio Bianchi", null],
  ["invia una mail a a@b.it: roba di Bianchi", null],
] as [string, string | null][]) check(`detto «${text}»`, applyPhrases(text, known), want);

for (const [when, means] of [["roba …", "viaggio"], ["…", "viaggio …"], ["roba di mario", "clienti"], ["roba 12", "clienti"], ["roba", "viaggio kowalski"], ["x".repeat(90), "clienti"], ["", "clienti"], ["roba … e …", "viaggio … …"]]) check(`rifiutata «${when}» → «${means}»`, isPhrase({ when, means }), false);

for (const [text, want] of [
  ["pagamenti scaduti", "query:payments:overdue"],
  ["chi parte questa settimana?", "query:departures:week"],
  ["preventivi da richiamare", "query:quotes:richiamare"],
  ["excel dei clienti", "excel:clienti"],
  ["compleanni di questo mese", "query:birthdays:month"],
  ["servizi da confermare", "query:opsToConfirm"],
  ["clienti", null],
  ["viaggio Rossi", null],
  ["quando parte Rossi", null],
  ["pagamenti Kowalski", null],
  ["passaporti in scadenza entro 6 mesi", null],
] as [string, string | null][]) check(`abitudine «${text}»`, habitOf(text)?.key ?? null, want);

const proposed = mailText({ lang: "it", body: "vorrei sapere quando partite." }, { client: "Mario Rossi", signature: ["Anna Neri"] });
check("email uguale: niente da imparare", mailStyleOf(proposed, proposed), {});
check("saluto e chiusura", mailStyleOf(proposed, "Gentile Mario Rossi,\nvorrei sapere quando partite.\n\nGrazie e cordiali saluti,\nAnna Neri"), { hello: "Gentile …", bye: "Grazie e cordiali saluti" });
check("un nome non si salva", mailStyleOf(proposed, "Mario,\nciao Rossi\n\nA presto Mario\nAnna"), {});
check("solo parole dell'elenco", [isMailStyle("hello", "Gentile …"), isMailStyle("hello", "Gentile Mario"), isMailStyle("bye", "Cordiali saluti"), isMailStyle("bye", "Saluti da Mario"), isMailStyle("hello", "Mario")], [true, false, true, false, false]);
check("riscritta con lo stile", mailText({ lang: "it", body: "x." }, { client: "Mario Rossi", signature: ["Anna"], style: { hello: "Gentile …", bye: "Cordiali saluti" } }), "Gentile Mario Rossi,\nx.\n\nCordiali saluti\nAnna");
check("«Gentile» senza un nome non resta solo", mailText({ lang: "it", body: "x." }, { signature: [], style: { hello: "Gentile …" } }), "Buongiorno,\nx.\n\nUn cordiale saluto");
check("non capite", [missed({ kind: "none", reason: "noMatch" }), missed({ kind: "none", reason: "error" }), missed({ kind: "answer", text: "x", ai: true }), missed({ kind: "answer", text: "x" }), missed({ kind: "choices", items: [], approx: true })], ["yes", null, "ai", null, "yes"]);

const common = new Set(commonWords.split(" "));
for (const [text, want] of [
  ["fammi vedere le robe da saldare di Kowalski del 2027", "fammi vedere le robe da saldare di … del …"],
  ["robe da saldare", "robe da saldare"],
  ["la pratica dei Costa e Leone", "la pratica dei … e …"],
  ["chiama Zhao Wei 349 1234567", "chiama …"],
  ["dimmi se anna.neri@example.com ha pagato", "dimmi se … ha pagato"],
  ["passaporto di Kowalski AA1234567", "passaporto di …"],
  ["Kowalski", null],
  ["Kowalski Zhao", null],
  ["invia una mail a a@b.it chiedendo i cataloghi", null],
] as [string, string | null][]) check(`anonima «${text}»`, anonymous(text, common), want);
check("anonima: i nomi di clienti e fornitori, anche se sono parole comuni", anonymous("la pratica della famiglia pesca", common, new Set(["pesca"])), "la pratica della famiglia …");
check("lezione: senza nome serve un comando preciso", [lessonFrom({ text: "robe da saldare", ai: false }, "pagamenti scaduti")?.means, lessonFrom({ text: "robe da saldare", ai: true }, "pagamenti scaduti"), lessonFrom({ text: "robe da saldare", ai: false }, "come si crea un viaggio?")], ["pagamenti scaduti", null, null]);

console.log(bad ? `${bad} controlli falliti su ${done}` : `Zefiro impara: ${done} controlli superati.`);
process.exit(bad ? 1 : 0);
