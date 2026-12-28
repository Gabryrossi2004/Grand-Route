// Controlli sugli eventi nelle date del viaggio (npx tsx scripts/check-events.ts).
import { TRAVEL_EVENTS } from "../src/data/travelEvents";
import { countryAnswer } from "../src/lib/mappamondoAnswer";
import { siteText } from "../src/lib/siteClosed";
import { checkTripBeforeSend } from "../src/lib/tripPreflight";
import { eventDates } from "../src/lib/travelEvents";
import { answerFromCountries } from "../src/lib/zefiroLocal";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n  atteso:   ${JSON.stringify(want)}\n  ottenuto: ${JSON.stringify(got)}`);
};

// I dati: date vere e in ordine, parole già pronte per il confronto, fonte presente, nessun doppione
check("codici unici", new Set(TRAVEL_EVENTS.map((e) => e.id)).size, TRAVEL_EVENTS.length);
for (const e of TRAVEL_EVENTS) {
  for (const [a, b] of e.dates) {
    check(`${e.id}, date`, [a, b].map((d) => new Date(`${d}T12:00:00Z`).toISOString().slice(0, 10)), [a, b]);
    check(`${e.id}, ordine`, a <= b, true);
  }
  for (const p of e.places) check(`${e.id}, «${p}»`, siteText(p), ` ${p} `);
  check(`${e.id}, fonte`, /^https:\/\//.test(e.source) && e.countries.length > 0 && e.places.length > 0, true);
}
const dates = (id: string) => TRAVEL_EVENTS.find((e) => e.id === id)?.dates;
check("maratona di New York, prima domenica di novembre", dates("maratona-new-york")?.map((d) => d[0]), ["2027-11-07", "2028-11-05", "2029-11-04"]);
check("Tomatina, ultimo mercoledì di agosto", dates("tomatina")?.map((d) => d[0]), ["2027-08-25", "2028-08-30", "2029-08-29"]);
check("date scritte", [eventDates(["2027-07-02", "2027-07-02"], "it"), eventDates(["2027-09-18", "2027-10-03"], "it").replace(/\s/g, " "), eventDates(["2027-04-13", "2027-04-18"], "en").replace(/\s/g, " ")], ["2 luglio 2027", "18 settembre – 3 ottobre 2027", "13–18 April 2027"]);

const day = (day_date: string, title: string | null, hotel?: string) => ({ id: day_date, day_order: Number(day_date.replace(/-/g, "")), day_date, title, activities: hotel ? [{ id: `h${day_date}`, activity_type: "alloggio", title: "Hotel", location: hotel, start_time: null, details: {}, description: "x", activity_order: 0 }] : [] });
const EVENT = /Oktoberfest|Palio|Expo|EXPO|Eclissi|eclipse|Coppa America|Gran Premio|Gion|Salone/;
const issues = (countries: string[], days: ReturnType<typeof day>[], lang: "it" | "en" = "it") =>
  checkTripBeforeSend({ trip: { start_date: days[0].day_date, end_date: days.at(-1)!.day_date, destination: "x", cover_image_url: "x" }, days: days as never, paymentsCount: 1, countries, lang }).filter((i) => EVENT.test(i.text)).map((i) => `${i.level}: ${i.text.replace(/\s/g, " ")}`);

check("Oktoberfest, anche nel giorno senza posti", issues(["DE"], [day("2027-09-17", "Monaco", "Monaco di Baviera"), day("2027-09-18", null), day("2027-09-19", "Rientro")]), [
  "attenzione: Giorni 2–3: Oktoberfest a Monaco di Baviera (18 settembre – 3 ottobre 2027). Può essere un'occasione per il cliente, ma hotel e trasporti si riempiono prima e costano di più: prenota presto. Data verificata a dicembre 2026.",
]);
check("stesse date, altra città", issues(["DE"], [day("2027-09-18", "Berlino", "Berlino")]), []);
check("Monaco in Costa Azzurra non è l'Oktoberfest", issues(["MC", "FR"], [day("2027-09-18", "Monaco", "Monte Carlo")]), []);
check("fuori date", issues(["IT"], [day("2027-07-05", "Siena", "Siena")]), []);
check("eclissi a Luxor", issues(["EG"], [day("2027-08-01", "Il Cairo", "Cairo"), day("2027-08-02", "Luxor", "Luxor")])[0]?.startsWith("attenzione: Giorno 2: Eclissi totale di sole (2 agosto 2027). Il viaggio passa nella fascia"), true);
check("evento lungo, solo una nota", issues(["JP"], [day("2027-05-02", "Yokohama", "Yokohama")]), ["nota: Giorno 1: GREEN×EXPO 2027 a Yokohama (19 marzo – 26 settembre 2027). Una tappa in più da proporre al cliente. Data verificata a dicembre 2026."]);
check("inglese", issues(["IT"], [day("2027-04-14", "Milan", "Milan")], "en")[0]?.startsWith("attenzione: Day 1: Salone del Mobile in Milan (13–18 April 2027). It could be a highlight"), true);

// Risposte di Zefiro
const now = new Date("2026-12-28T12:00:00Z");
const ask = (q: string, codes: string[], days?: ReturnType<typeof day>[], lang: "it" | "en" = "it") => answerFromCountries(q, codes, undefined, lang, { now, days: days as never })?.replace(/ /g, " ") ?? null;
check("eventi del viaggio", ask("Ci sono eventi mentre siamo lì?", ["IT"], [day("2027-07-02", "Siena", "Siena")])?.split("\n").slice(0, 2).map((l) => l.split(". ")[0]), ["Eventi nelle date del viaggio, nei posti che tocca:", "• Palio di Siena: 29 giugno – 2 luglio 2027"]);
check("eventi in una città", ask("Che eventi ci sono a Calgary?", ["CA"])?.split("\n")[1], "• Calgary Stampede: 9–18 luglio 2027.");
check("nessun evento noto", ask("Che eventi ci sono?", ["LA"]), null);
check("barra di Zefiro", /Oktoberfest/.test(countryAnswer("Quali eventi ci sono a Monaco di Baviera?") ?? ""), true);

console.log(failed ? `${failed} controlli non riusciti` : `Eventi: ${TRAVEL_EVENTS.length} eventi, tutto a posto.`);
process.exit(failed ? 1 : 0);
