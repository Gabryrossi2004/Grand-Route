// Controlli sui conti del preventivo rapido: npx tsx scripts/check-quick-quote.ts
import { localeFor } from "../src/lib/i18n";
import { cents, commission, editLine, lineServices, lineTotals, newLine, parseAmount, quoteTotals, readLines, tripTotals, type QuoteField, type QuoteLine } from "../src/lib/quickQuote";

let failed = 0, done = 0;
const check = (name: string, got: unknown, want: unknown) => {
  done++;
  if (Object.is(got, want) || JSON.stringify(got) === JSON.stringify(want) && !Number.isNaN(got as number)) return;
  failed++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};
const write = (...steps: [QuoteField, number | null][]) => steps.reduce<QuoteLine>((l, [f, v]) => editLine(l, f, v), newLine("a"));
const show = (l: QuoteLine) => [l.net, l.gross, l.pct, commission(l)];

// Due numeri qualunque danno il terzo, in qualunque ordine
check("netto e lordo", show(write(["net", 80], ["gross", 100])), [80, 100, 20, 20]);
check("lordo e netto", show(write(["gross", 100], ["net", 80])), [80, 100, 20, 20]);
check("lordo e percentuale", show(write(["gross", 1000], ["pct", 12])), [880, 1000, 12, 120]);
check("percentuale e lordo", show(write(["pct", 12], ["gross", 1000])), [880, 1000, 12, 120]);
check("netto e percentuale (sul lordo, non sul netto)", show(write(["net", 80], ["pct", 20])), [80, 100, 20, 20]);
check("percentuale e netto", show(write(["pct", 20], ["net", 80])), [80, 100, 20, 20]);

// Correzioni dopo
check("cambia il lordo: il netto resta", show(write(["net", 80], ["gross", 100], ["gross", 160])), [80, 160, 50, 80]);
check("cambia la percentuale con netto e lordo scritti: il netto resta", show(write(["net", 80], ["gross", 100], ["pct", 50])), [80, 160, 50, 80]);
check("lordo e percentuale, poi un altro lordo: la percentuale resta", show(write(["gross", 1000], ["pct", 10], ["gross", 500])), [450, 500, 10, 50]);
check("lordo e percentuale, poi il netto a mano: cambia la percentuale", show(write(["gross", 1000], ["pct", 10], ["net", 800])), [800, 1000, 20, 200]);
check("netto e percentuale, poi il lordo a mano: cambia la percentuale", show(write(["net", 80], ["pct", 20], ["gross", 160])), [80, 160, 50, 80]);
check("cancellare il numero calcolato non cambia niente", show(write(["net", 80], ["gross", 100], ["pct", null])), [80, 100, 20, 20]);
check("cancellare il netto", show(write(["net", 80], ["gross", 100], ["net", null])), [null, 100, null, null]);
check("cancellare e riscrivere la percentuale", show(write(["net", 80], ["pct", 20], ["pct", null], ["pct", 50])), [80, 160, 50, 80]);

// Casi limite
check("diritti d'agenzia: costo zero", show(write(["net", 0], ["gross", 50])), [0, 50, 100, 50]);
check("commissione zero", show(write(["gross", 50], ["pct", 0])), [50, 50, 0, 0]);
check("in perdita", show(write(["net", 120], ["gross", 100])), [120, 100, -20, -20]);
check("lordo zero: nessuna percentuale", show(write(["net", 30], ["gross", 0])), [30, 0, null, -30]);
check("100% sul solo netto: il lordo non si può calcolare", show(write(["net", 30], ["pct", 100])), [30, null, 100, null]);
check("sconto", show(write(["net", 0], ["gross", -50])), [0, -50, 100, -50]);
check("centesimi", show(write(["net", 100], ["pct", 15])), [100, 117.65, 15, 17.65]);
check("arrotondamento", [cents(1.005), cents(-1.005), cents(0.1 + 0.2), cents(-0.001)], [1.01, -1.01, 0.3, 0]);

// Totali
const lines = [write(["net", 80], ["gross", 100]), write(["gross", 900], ["pct", 10]), write(["gross", 40]), newLine("vuota"), { ...newLine("x"), label: "Da chiedere" }];
check("totali con voci da completare", quoteTotals(lines), { net: 890, gross: 1040, commission: 110, pct: 11, incomplete: 2 });
check("totali senza voci", quoteTotals([newLine("a")]), { net: 0, gross: 0, commission: 0, pct: null, incomplete: 0 });
check("tanti centesimi senza errori di somma", quoteTotals(Array.from({ length: 30 }, () => write(["net", 0.1], ["gross", 0.3]))), { net: 3, gross: 9, commission: 6, pct: 66.67, incomplete: 0 });

// Quantità: netto e lordo sono di un pezzo
const three = { ...write(["net", 80], ["gross", 100]), label: " Hotel ", qty: 3 };
check("voce per tre", lineTotals(three), { net: 240, gross: 300, commission: 60 });
check("i centesimi si moltiplicano già arrotondati", lineTotals({ qty: 3, net: 33.33, gross: null }), { net: 99.99, gross: null, commission: null });
check("totali con le quantità", quoteTotals([three, write(["gross", 100], ["pct", 10])]), { net: 330, gross: 400, commission: 70, pct: 17.5, incomplete: 0 });
check("cambiare un numero non tocca la quantità", editLine(three, "gross", 160).qty, 3);

// Da preventivo a viaggio
check("totali del viaggio", tripTotals([three, newLine("vuota"), { ...newLine("x"), label: "Da chiedere" }]), { net: 240, gross: 300 });
check("manca un netto: il netto del viaggio resta vuoto", tripTotals([three, write(["gross", 40])]), { net: null, gross: 340 });
check("manca un lordo: il lordo del viaggio resta vuoto", tripTotals([three, write(["net", 40])]), { net: 280, gross: null });
check("nessun numero", tripTotals([newLine("a")]), { net: null, gross: null });
check("totale sotto zero: non si porta", tripTotals([write(["net", 0], ["gross", -50])]), { net: 0, gross: null });
check("servizi", lineServices([newLine("vuota"), three, write(["gross", 40]), { ...newLine("x"), label: "Da chiedere" }], (n) => `Voce ${n}`), [
  { title: "3 × Hotel", net_cost: 240, sell_price: 300, service_order: 0 },
  { title: "Voce 2", net_cost: null, sell_price: 40, service_order: 1 },
  { title: "Da chiedere", net_cost: null, sell_price: null, service_order: 2 },
]);

// Importi scritti a mano
for (const [text, it, en] of [
  ["", null, null], ["  ", null, null], ["80", 80, 80], ["€ 1.234,50", 1234.5, 1234.5], ["1,234.50", 1234.5, 1234.5], ["1234.5", 1234.5, 1234.5], ["12,5", 12.5, 12.5],
  ["1.500", 1500, 1.5], ["1,500", 1.5, 1500], ["12.50", 12.5, 12.5], ["1.234.567", 1234567, 1234567], ["0.125", 0.13, 0.13], ["-50", -50, -50], ["−50,00", -50, -50],
  ["15 %", 15, 15], [",5", 0.5, 0.5], ["1500.", 1500, 1500], ["abc", NaN, NaN], ["12a", NaN, NaN], ["1.23.4", NaN, NaN], ["-", NaN, NaN], ["99999999999", NaN, NaN], ["1 200", 1200, 1200],
] as [string, number | null, number | null][]) {
  check(`«${text}» in italiano`, parseAmount(text, "it"), it);
  check(`«${text}» in inglese`, parseAmount(text, "en"), en);
}
// quello che la casella mostra si rilegge uguale
for (const n of [1234.5, 0.05, 1500, -50, 12.34, 1.5, 1234567.89, 16.67]) for (const lang of ["it", "en"] as const) for (const min of [0, 2])
  check(`rileggere ${n} (${lang}, ${min})`, parseAmount(n.toLocaleString(localeFor(lang), { minimumFractionDigits: min, maximumFractionDigits: 2 }), lang), n);

// Dati letti dal database
check("righe rovinate", readLines([null, 3, { label: 5, net: "80", gross: 10, calc: "boh" }]), [{ id: "v2", label: "", qty: 1, net: null, gross: 10, pct: null, calc: "pct" }]);
check("quantità lette", readLines([{ id: "a", qty: 4 }, { id: "b", qty: 0 }, { id: "c", qty: 2.5 }, { id: "d", qty: "3" }, { id: "e", qty: 1000 }]).map((l) => l.qty), [4, 1, 1, 1, 1]);
check("non è un elenco", readLines({}), []);

console.log(failed ? `${failed} controlli NON superati su ${done}.` : `Preventivo rapido: ${done} controlli superati.`);
process.exit(failed ? 1 : 0);
