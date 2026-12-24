// Controlli sulle risposte gratuite di Zefiro sul viaggio, in italiano e in inglese (npx tsx scripts/check-zefiro-trip.ts):
// ogni domanda deve ricevere la risposta giusta, e quelle che parlano d'altro devono passare oltre.
import type { Trip, TripPayment } from "../src/lib/types";
import { answerFromTrip, localAnswer, questionLang } from "../src/lib/zefiroLocal";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n  atteso:   ${JSON.stringify(want)}\n  ottenuto: ${JSON.stringify(got)}`);
};

type Days = Parameters<typeof answerFromTrip>[1]["days"];
let id = 0;
const act = (activity_type: string, title: string, location: string | null, start_time: string | null = null, details: Record<string, string> = {}) => ({ id: `a${++id}`, activity_type, title, location, start_time, details, activity_order: id });
const day = (n: number, title: string | null, ...activities: unknown[]) => ({ id: `d${n}`, day_order: n, day_date: `2027-04-${9 + n}`, title, activities });
const days = [
  day(1, "Tokyo", act("volo", "Roma-Tokyo", "Fiumicino", "13:05:00", { compagnia: "ITA", numero_volo: "AZ792", orario_arrivo: "08:40" }), act("alloggio", "Hotel Gracery", "Tokyo", null, { trattamento: "Mezza pensione", check_in: "15:00", numero_conferma: "X1" })),
  day(2, "Tokyo", act("attivita", "Senso-ji", "Tokyo", "09:30:00")),
  day(3, null, act("alloggio", "Ryokan Ume", "Kyoto"), act("attivita", "Fushimi Inari", "Kyoto")),
  day(4, null),
] as unknown as Days;
const trip = { start_date: "2027-04-10", end_date: "2027-04-13" } as unknown as Trip;
const payments = [
  { direction: "incasso", amount: 500, due_date: "2027-03-01", paid_date: null },
  { direction: "incasso", amount: 300, due_date: null, paid_date: "2026-12-01" },
] as unknown as TripPayment[];
const ctx = { trip, days, payments, today: "2027-04-10", agencyPhone: "06 123", agencyName: "Aurora" };
const en = (q: string, more: Partial<typeof ctx> = {}) => answerFromTrip(q, { ...ctx, ...more }, "en");
const it = (q: string, more: Partial<typeof ctx> = {}) => answerFromTrip(q, { ...ctx, ...more }, "it");

// Inglese
const day2 = "Tokyo.\n• 09:30 – Senso-ji (Tokyo)";
check("domani", en("What are we doing tomorrow?"), `The programme for tomorrow (Sunday 11 April): ${day2}`);
check("oggi, domanda pronta", en("What am I doing today?", { today: "2027-04-11" }), `The programme for today (Sunday 11 April): ${day2}`);
check("dopodomani", en("What's planned for the day after tomorrow?")?.split("\n")[0], "The programme for the day after tomorrow (Monday 12 April).");
check("data, giorno prima", en("What are we doing on the 11th of April?"), `The programme for Sunday 11 April: ${day2}`);
check("data, mese prima", en("what's the plan for April 11?"), `The programme for Sunday 11 April: ${day2}`);
check("giorno 2", en("What do we do on day 2?"), `The programme for day 2 (Sunday 11 April): ${day2}`);
check("ultimo giorno", en("What are we doing on the last day?"), "The programme for day 4 (Tuesday 13 April).\nIt's a free day, with no activities planned.");
check("in una città", en("What are we doing in Kyoto?"), "Monday 12 April\n• Ryokan Ume (Kyoto)\n• Fushimi Inari (Kyoto)");
check("stanotte", en("Where am I sleeping?"), "Tonight you're staying at: Hotel Gracery, Tokyo.\ncheck-in from 15:00 · board: Half board · confirmation no. X1");
check("dormire domani", en("Where are we staying tomorrow night?"), "Tomorrow night you're staying at: Hotel Gracery, Tokyo.\nboard: Half board · confirmation no. X1");
check("alloggi prima di partire", en("Where do we sleep?", { today: "2027-01-01" }), "Your accommodation:\n• from Saturday 10 April: Hotel Gracery, Tokyo\n• from Monday 12 April: Ryokan Ume, Kyoto");
check("volo", en("What time is my flight?"), "Your next flight:\n• Roma-Tokyo (ITA AZ792) — Saturday 10 April, departs 13:05, arrives 08:40");
check("pagamenti, domanda pronta", en("Which payments do I need to make?"), "You still have €500.00 to pay:\n• €500.00 by Monday 1 March");
check("quanto manca", en("How much do I still have to pay?")?.split("\n")[0], "You still have €500.00 to pay:");
check("tutto pagato", en("Is there a balance outstanding?", { payments: payments.slice(1) }), "All the payments for your trip have been made. Thank you!");
check("partenza", en("When do we leave?"), "You leave on Saturday 10 April.");
check("inizio del viaggio", en("When does my trip start?"), "You leave on Saturday 10 April.");
check("ritorno", en("When are we coming back?"), "You return on Tuesday 13 April.");
check("ritorno a casa", en("When do I fly home?"), "You return on Tuesday 13 April.");
check("emergenza", en("Who can I call in an emergency?"), "In an emergency you can call Aurora on 06 123. If you're in immediate danger, call the local emergency numbers.");
for (const q of [
  "When do we leave the hotel?", "When does the tour start?", "When does the train leave?", "What's the hotel phone number?", "Where can I pay by card?", "How do I pay for the taxi?",
  "What's the exchange rate?", "How much luggage can I take on my flight?", "My flight is delayed, what do I do?", "Does the hotel have a pool?", "What can I do in my free time?", "Where can I eat well?",
  "Can I change my flight?", "What are we doing on 20 April?", "Is it safe?",
]) check(`passa oltre: ${q}`, en(q), null);

// Italiano: le stesse risposte di sempre
check("IT domani", it("Cosa facciamo domani?"), `Il programma di domani (domenica 11 aprile): ${day2}`);
check("IT data", it("Cosa facciamo l'11 aprile?"), `Il programma di domenica 11 aprile: ${day2}`);
check("IT giorno", it("Che programma c'è il secondo giorno?"), `Il programma del giorno 2 (domenica 11 aprile): ${day2}`);
check("IT dormire", it("Dove dormo?"), "Stanotte dormi a: Hotel Gracery, Tokyo.\ncheck-in dalle 15:00 · trattamento: Mezza pensione · conferma n. X1");
check("IT volo", it("A che ora parte il mio volo?"), "Il tuo prossimo volo:\n• Roma-Tokyo (ITA AZ792) — sabato 10 aprile, partenza 13:05, arrivo 08:40");
check("IT pagamenti", it("Quali pagamenti devo fare?"), "Restano da pagare € 500.00:\n• € 500.00 entro lunedì 1 marzo");
check("IT partenza", it("Quando partiamo?"), "La partenza è sabato 10 aprile.");
check("IT ritorno", it("Quando torniamo?"), "Il rientro è martedì 13 aprile.");
check("IT emergenza", it("Chi chiamo in caso di emergenza?"), "Per un'emergenza puoi chiamare Aurora al numero 06 123. In caso di pericolo immediato chiama i numeri di emergenza locali.");

// La lingua della domanda vince su quella del sito
for (const [q, site, want] of [
  ["Dove dormo stanotte?", "en", "it"], ["Dov'è il punto di incontro?", "en", "it"], ["Cosa facciamo a Kyoto?", "en", "it"], ["Quando partiamo?", "en", "it"],
  ["Where am I sleeping?", "it", "en"], ["What's the plan for tomorrow?", "it", "en"], ["Wi-Fi?", "en", "en"], ["Wi-Fi?", "it", "it"], ["Mance", "it", "it"],
] as const) check(`lingua: ${q}`, questionLang(q, site), want);

// Tutto insieme: viaggio, domande frequenti, paese
const local = (q: string) => localAnswer(q, { ...ctx, topics: ["viaggio", "paese", "consigli", "trasporti"], countries: ["JP"], faqs: [], memory: [] }, "en");
check("insieme: viaggio", local("Where am I sleeping?")?.source, "viaggio");
check("insieme: paese", local("Do people leave tips?")?.source, "paese");
check("insieme: numeri del posto", local("Who do I call in an emergency?")?.answer.startsWith("In an emergency you can call Aurora on 06 123. If you're in immediate danger: "), true);

if (failed) {
  console.log(`\n${failed} controlli non passati`);
  process.exit(1);
}
console.log("Risposte di Zefiro sul viaggio a posto, in italiano e in inglese");
