// Controlli su budget del cliente e totale della pratica: npx tsx scripts/check-trip-money.ts
import { analyzeRequest } from "../src/lib/requestAnalysis";
import { buildQuotes, type SalesTrip } from "../src/lib/salesPhase";
import { budgetLeft, budgetTotal, clientPrice, figuresOf, requestBudget, servicesFigures, tripFigures, tripTotal, type TripMoney } from "../src/lib/tripMoney";
import { parseCommand } from "../src/lib/zefiroCommand";

let failed = 0, done = 0;
const check = (name: string, got: unknown, want: unknown) => {
  done++;
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};
const none = { price_mode: "nessuno", price_amount: null, price_net: null, price_commission: null } as const;
const money = (over: Partial<TripMoney> = {}): TripMoney => ({ budget: null, budget_people: null, net: null, gross: null, pct: null, calc: "pct", ...over });

// Budget
check("budget in tutto", budgetTotal(money({ budget: 3000 })), 3000);
check("budget a persona", budgetTotal(money({ budget: 1499.99, budget_people: 3 })), 4499.97);
check("senza budget", [budgetTotal(money({ budget_people: 2 })), budgetTotal(null)], [null, null]);
check("budget zero è un budget", budgetTotal(money({ budget: 0 })), 0);
check("resta", budgetLeft(3000, 2800.5), 199.5);
check("superato", budgetLeft(3000, 3200), -200);
check("manca uno dei due", [budgetLeft(null, 10), budgetLeft(10, null)], [null, null]);

// Il conto
check("percentuale sul lordo", figuresOf(2400, 3200), { net: 2400, gross: 3200, pct: 25, calc: "pct" });
check("solo lordo", figuresOf(null, 3200), { net: null, gross: 3200, pct: null, calc: "pct" });
const full = money({ net: 880, gross: 1000, pct: 12, calc: "net" });
check("prezzo nascosto: vale il conto interno", tripTotal(none, full), 1000);
check("prezzo nascosto e nessun conto", tripTotal(none, null), null);
check("prezzo mostrato uguale: resta com'è scritto", tripFigures({ ...none, price_mode: "lordo", price_amount: 1000 }, full), { net: 880, gross: 1000, pct: 12, calc: "net" });
check("viaggio di prima, solo il totale", tripFigures({ ...none, price_mode: "lordo", price_amount: 2400 }, null), { net: null, gross: 2400, pct: null, calc: "pct" });
check("viaggio di prima, costo e commissione", tripFigures({ ...none, price_mode: "commissioni", price_net: 900, price_commission: 100 }, null), { net: 900, gross: 1000, pct: 10, calc: "pct" });
check("solo il budget salvato: il totale è quello del viaggio", tripTotal({ ...none, price_mode: "lordo", price_amount: 2400 }, money({ budget: 2000 })), 2400);

// Cosa vede il cliente
check("niente", clientPrice("nessuno", full), none);
check("solo il totale: niente netto", clientPrice("lordo", full), { price_mode: "lordo", price_amount: 1000, price_net: null, price_commission: null });
check("costo e commissione", clientPrice("commissioni", full), { price_mode: "commissioni", price_amount: null, price_net: 880, price_commission: 120 });
check("costo e commissione, manca il netto: niente", clientPrice("commissioni", money({ gross: 1000 })), { ...none, price_mode: "commissioni" });
for (const mode of ["lordo", "commissioni"] as const) check(`andata e ritorno ${mode}`, tripFigures(clientPrice(mode, full), full), { net: 880, gross: 1000, pct: 12, calc: "net" });

// Servizi
const s = (net_cost: number | null, sell_price: number | null, status = "confermato") => ({ net_cost, sell_price, status });
check("somma dei servizi", servicesFigures([s(800, 1100), s(100.1, null), s(0.2, 50)]), { net: 900.3, gross: 1150 });
check("i cancellati non contano", servicesFigures([s(800, 1100), s(500, 700, "cancellato")]), { net: 800, gross: 1100 });
check("nessun importo", servicesFigures([s(null, null)]), { net: null, gross: null });

// Il budget letto da una richiesta
const read = (text: string) => requestBudget(analyzeRequest(text, { today: "2026-12-28", lang: "it" }));
check("richiesta: a persona", read("Buongiorno, siamo 2 adulti e vorremmo andare in Grecia dal 10 al 17 giugno 2027. Budget 1.500 euro a persona."), { budget: 1500, budget_people: 2 });
check("richiesta: in tutto", read("Buongiorno, vorremmo andare in Grecia. Budget totale 4.000 €."), { budget: 4000, budget_people: null });
check("richiesta: in dollari non si copia", read("Hello, we are 2 adults going to Italy. Budget is around $9,000 total."), null);
check("richiesta: senza budget", read("Buongiorno, vorremmo andare in Grecia a giugno."), null);

// Preventivi: totale interno e budget
const trip: SalesTrip = { id: "t1", title: "Grecia", destination: null, client_id: "c1", group_id: null, start_date: "2027-06-10", end_date: "2027-06-17", created_at: "2026-12-20T09:00:00+00:00", assigned_to: null, ...none };
const quotes = (map?: Map<string, TripMoney>) => buildQuotes({ trips: [trip], sales: [], income: [], clients: new Map(), money: map, today: "2026-12-28" }).quotes.map((q) => [q.price, q.budget]);
check("preventivo con prezzo nascosto", quotes(new Map([["t1", money({ budget: 450, budget_people: 2, gross: 1000 })]])), [[1000, 900]]);
check("preventivo senza cifre", quotes(), [[null, null]]);

// Domande a Zefiro
const ask = (text: string) => {
  const c = parseCommand(text) as { kind: string; field?: string; tripQuery?: string };
  return [c.kind, c.field, c.tripQuery];
};
check("budget di un viaggio", ask("qual è il budget di Giappone?"), ["query", "budget", "giappone"]);
check("budget del viaggio di una persona", ask("budget del viaggio di Rossi"), ["query", "budget", "rossi"]);
check("budget in inglese", ask("what's the budget for Japan"), ["query", "budget", "japan"]);
check("il prezzo resta il prezzo", ask("quanto costa il viaggio Giappone")[1], "price");
check("il budget di Zefiro non è di un viaggio", ask("qual è il budget di Zefiro")[1] === "budget", false);

console.log(failed ? `Budget e totale: ${failed} di ${done} controlli NON superati.` : `Budget e totale: ${done} controlli superati.`);
process.exit(failed ? 1 : 0);
