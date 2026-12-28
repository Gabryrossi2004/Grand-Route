// Controlli sui fusi orari: dati, durata dei voli, avvisi del viaggio e risposte di Zefiro (npx tsx scripts/check-timezones.ts).
import data from "../src/data/timeZones.json";
import { buildTemplate } from "../src/lib/messageTemplates";
import { answerFromCountries } from "../src/lib/zefiroLocal";
import { countryAnswer } from "../src/lib/mappamondoAnswer";
import { countryTimeNote, countryZone, datesBetween, minutesFromItaly, transportLeg, tripTimeDifferences, tripTimes } from "../src/lib/timeZones";
import { checkTripBeforeSend } from "../src/lib/tripPreflight";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n  atteso:   ${JSON.stringify(want)}\n  ottenuto: ${JSON.stringify(got)}`);
};

// I dati vanno rigenerati prima che finiscano: i viaggi si preparano con più di un anno di anticipo
const YEARS_AHEAD = 1;
check("anni coperti", data.years[1] >= new Date().getFullYear() + YEARS_AHEAD, true);

// Differenza con l'Italia, d'inverno e d'estate, e quando cambia solo uno dei due paesi
const diff = (zone: string, day: string) => minutesFromItaly(zone, day)! / 60;
check("Giappone", [diff("Asia/Tokyo", "2027-01-15"), diff("Asia/Tokyo", "2027-07-15")], [8, 7]);
check("New York", ["2027-01-15", "2027-03-20", "2027-07-15", "2027-11-03"].map((d) => diff("America/New_York", d)), [-6, -5, -6, -5]);
check("Sydney", ["2027-01-15", "2027-04-01", "2027-07-15"].map((d) => diff("Australia/Sydney", d)), [10, 9, 8]);
check("mezz'ore", [diff("Asia/Kolkata", "2027-01-15"), diff("Asia/Kathmandu", "2027-01-15")], [4.5, 4.75]);
// dal 20 settembre 2026 il Marocco è tornato per sempre a GMT; dal 2026 la Columbia Britannica e l'Alberta non cambiano più l'ora
check("Marocco", [diff("Africa/Casablanca", "2027-01-15"), diff("Africa/Casablanca", "2027-07-15")], [-1, -2]);
check("Vancouver e Banff", [diff("America/Vancouver", "2027-01-15"), diff("America/Edmonton", "2027-01-15")], [-8, -7]);
check("fuori dagli anni", minutesFromItaly("Asia/Tokyo", "2040-01-01"), null);
check("paesi", ["JP", "US", "ES", "IT", "ID", "AR", "TH", "XX"].map(countryZone), ["Asia/Tokyo", null, "Europe/Madrid", "Europe/Rome", null, "America/Argentina/Buenos_Aires", "Asia/Bangkok", null]);

// Voli: giorno di arrivo e durata
const fly = (title: string, start_time: string, orario_arrivo: string, more: Record<string, string> = {}) => ({ activity_type: "volo", title, location: null, start_time, details: { orario_arrivo, ...more } });
const leg = (a: ReturnType<typeof fly>, countries: string[], date = "2027-04-10") => {
  const l = transportLeg(a, date, countries);
  return l && [l.nights, Math.round(l.hours * 10) / 10];
};
check("Roma-Tokyo", leg(fly("Roma-Tokyo", "13:05", "08:40"), ["JP"]), [1, 12.6]);
check("Roma-New York", leg(fly("Volo", "10:00", "13:00", { aeroporto_partenza: "FCO – Rome Leonardo da Vinci–Fiumicino", aeroporto_arrivo: "JFK – New York John F Kennedy" }), ["US"]), [0, 9]);
check("Tokyo-Los Angeles arriva prima di partire", leg(fly("Tokyo - Los Angeles", "17:00", "10:30"), ["JP", "US"]), [0, 9.5]);
check("Milano-Sydney due notti", leg(fly("Milano-Sydney", "21:30", "06:10", { aeroporto_arrivo: "SYD" }), ["AU"]), [2, 24.7]);
check("senza fusi, regola semplice", leg(fly("Volo notturno", "23:00", "06:00"), ["JP"]), [1, 7]);
check("LOS ANGELES non è Lagos", leg(fly("Volo", "10:00", "13:00", { aeroporto_partenza: "FCO", aeroporto_arrivo: "LOS ANGELES" }), ["US"]), [0, 12]);

check("lo scalo non è l'arrivo", transportLeg(fly("Roma – Bali con scalo a Giacarta", "14:00", "17:00"), "2027-04-10", ["ID"])?.to, "Asia/Makassar");

// Il viaggio
let id = 0;
type Act = Record<string, unknown>;
const visit = (title: string, start_time: string | null = null, location: string | null = null): Act => ({ activity_type: "attivita", title, location, start_time, details: {} });
const trip = (countries: string[], start: string, days: [string | null, ...Act[]][], lang: "it" | "en" = "it") => {
  const dates = datesBetween(start, new Date(Date.parse(start) + (days.length - 1) * 86_400_000).toISOString());
  const list = days.map(([title, ...activities], i) => ({
    id: `d${i}`, day_order: i, day_date: dates[i], title,
    activities: activities.map((a, n) => ({ id: `a${++id}`, activity_order: n, description: "x", location: null, ...a })),
  }));
  const issues = checkTripBeforeSend({ trip: { start_date: dates[0], end_date: dates.at(-1)!, destination: "x", cover_image_url: "x" }, days: list as never, paymentsCount: 1, countries, lang });
  return { list, all: issues.map((i) => i.text), issues: issues.filter((i) => /fuso|orologi|jet lag|time difference|clocks|arriva alle|Nessun alloggio|molto piena/i.test(i.text)).map((i) => `${i.level}: ${i.text}`) };
};
const hotel = (location: string): Act => ({ activity_type: "alloggio", title: "Hotel", location, start_time: null, details: {} });

const japan = trip(["JP"], "2027-04-10", [
  ["Partenza", fly("Roma-Tokyo", "13:05", "08:40")],
  ["Tokyo", hotel("Tokyo"), visit("Senso-ji", "11:00"), visit("Shibuya", "15:00")],
  ["Tokyo", visit("Mercato di Toyosu", "05:30")],
  ["Rientro", fly("Tokyo-Roma", "12:00", "19:00")],
]);
check("Giappone, avvisi", japan.issues, [
  "attenzione: Giorno 2: si arriva con 7 ore di fuso e ci sono 2 visite o attività. Valuta di tenere leggero il primo giorno.",
  "attenzione: Giorno 3: «Mercato di Toyosu» è alle 05:30, la mattina dopo l'arrivo con 7 ore di fuso. Valuta di partire più tardi.",
  "nota: Fuso orario rispetto all'Italia nelle date del viaggio: Giappone 7 ore avanti.",
]);
check("Giappone, fusi dei giorni", tripTimes(japan.list as never, ["JP"]).zones, [null, "Asia/Tokyo", "Asia/Tokyo", "Europe/Rome"]);

const newYork = trip(["US"], "2027-03-12", [
  ["New York", fly("Milano-New York", "10:00", "13:00"), hotel("New York"), visit("Top of the Rock", "17:00")],
  ["New York", visit("Brooklyn", "10:00")],
  ["New York", visit("MoMA", "10:00")],
  ["New York", visit("High Line", "10:00")],
]);
check("New York, cambio dell'ora", newYork.issues, [
  "nota: Fuso orario rispetto all'Italia nelle date del viaggio: Stati Uniti (New York e costa est) 6 ore indietro, dal 14 marzo 5 ore indietro.",
  "nota: Nella notte prima del giorno 3 (14 marzo) cambia l'ora nel posto in cui si trova il cliente: orologi avanti di 1 ora. Controlla gli orari di quel giorno, soprattutto voli e trasferimenti.",
]);
const busy = trip(["TH"], "2027-01-10", [
  ["Partenza", fly("Roma-Bangkok", "14:00", "06:30")],
  ["Bangkok", hotel("Bangkok"), visit("a"), visit("b"), visit("c"), visit("d"), visit("e")],
]);
check("giornata piena e fuso in un avviso solo", busy.issues.filter((t) => t.includes("Giorno 2")), [
  "attenzione: Giorno 2: giornata molto piena (5 visite o attività, 5 visite o attività dopo una notte in viaggio, con 6 ore di fuso da smaltire). Valuta di alleggerirla o di spostare qualcosa.",
]);
check("Italia, cambio dell'ora con il treno", trip(["IT"], "2027-03-27", [["Roma", hotel("Roma")], ["Firenze", { activity_type: "treno", title: "Roma-Firenze", start_time: "09:00", details: { orario_arrivo: "10:35" } }, hotel("Firenze")]]).issues, [
  "attenzione: Nella notte prima del giorno 2 (28 marzo) cambia l'ora nel posto in cui si trova il cliente: orologi avanti di 1 ora. Controlla gli orari di quel giorno, soprattutto voli e trasferimenti.",
]);
check("Francia, niente da dire", trip(["FR"], "2027-05-10", [["Parigi", fly("Roma-Parigi", "09:00", "11:10"), hotel("Parigi"), visit("a", "14:00"), visit("b", "16:00")], ["Parigi", visit("c", "08:00")]]).issues, []);
check("inglese", trip(["JP"], "2027-04-10", [["Departure", fly("Rome-Tokyo", "13:05", "08:40")], ["Tokyo", hotel("Tokyo"), visit("Senso-ji", "11:00"), visit("Shibuya", "15:00")]], "en").issues, [
  "attenzione: Day 2: arrival with a 7 hours time difference and 2 visits or activities. Consider keeping the first day light.",
  "nota: Time difference from Italy on the trip dates: Japan 7 hours ahead.",
]);
check("attività nel secondo giorno di volo", trip(["AU"], "2027-05-10", [["Partenza", fly("Roma-Sydney", "21:30", "06:10", { aeroporto_arrivo: "SYD" })], ["In volo", visit("Museo", "10:00")], ["Sydney", hotel("Sydney")]]).issues.filter((t) => /arriva alle|alloggio/.test(t)), [
  "attenzione: Giorno 2: «Museo» alle 10:00, ma «Roma-Sydney» arriva alle 06:10.",
]);

// Posti nei paesi con più fusi
check("Bali", tripTimeDifferences(["ID"], "Ubud · Gili Trawangan", ["2027-07-10"], "it"), ["Indonesia (Bali, Lombok, Flores e Sulawesi) 6 ore avanti"]);
check("ovest USA", tripTimeDifferences(["US"], "Las Vegas · Grand Canyon · Monument Valley", ["2027-07-10"], "it"), ["Stati Uniti (Los Angeles e costa ovest) 9 ore indietro", "Stati Uniti (Arizona) 9 ore indietro", "Stati Uniti (Denver e Montagne Rocciose) 8 ore indietro"]);
check("Madison Square Garden non è nel Wisconsin", tripTimeDifferences(["US"], "New York · Madison Square Garden", ["2027-07-10"], "it").length, 1);
check("Spagna e Canarie", [tripTimeDifferences(["ES"], "Madrid", ["2027-07-10"], "it"), tripTimeDifferences(["ES"], "Lanzarote", ["2027-07-10"], "it")], [[], ["Spagna (Canarie) 1 ora indietro"]]);
check("riga per la valigia", [countryTimeNote("JP", "", ["2027-04-10"], "it"), countryTimeNote("JP", "", [], "it"), countryTimeNote("FR", "", ["2027-04-10"], "en")], ["7 ore avanti rispetto all'Italia", null, "same time as Italy"]);
const packing = buildTemplate("valigia", { trip: { title: "Giappone", start_date: "2027-04-10", end_date: "2027-04-20", countries: ["JP"] } as never, days: [], payments: [], clientName: "Anna", agencyName: "Aurora", emergencyPhone: null, formal: false });
check("messaggio della valigia", packing.includes("• Fuso orario: 7 ore avanti rispetto all'Italia"), true);

// Risposte di Zefiro
const now = new Date("2026-12-28T14:20:00Z");
const ask = (q: string, codes: string[], lang: "it" | "en" = "it", dates: string[] = []) => answerFromCountries(q, codes, undefined, lang, { now, dates });
check("che ore sono", ask("Che ore sono a Tokyo?", ["JP"], "it", ["2027-04-10"]), "Giappone: adesso sono le 23:20 di lunedì, 8 ore avanti rispetto all'Italia.\nNelle date del viaggio: 7 ore avanti.");
check("inglese, indietro", ask("What time is it in New York?", ["US"], "en"), "United States (New York and East Coast): it's now 09:20 on Monday, 6 hours behind Italy.");
check("in Italia", ask("Che ore sono in Italia?", ["JP"]), "Italia: adesso sono le 15:20 di lunedì.");
check("a che ora è un'altra domanda", ask("A che ora è la cena?", ["JP"]), null);
check("due paesi", ask("Che fuso orario c'è?", ["TH", "KH"])?.split("\n").length, 2);
check("jet lag verso est", ask("Come smaltire il jet lag?", ["JP"])?.startsWith("La differenza di fuso è di 8 ore. In media il corpo si abitua di circa 1 ora al giorno, quindi servono più o meno 8 giorni."), true);
check("jet lag verso ovest", /9 ore.*6 giorni/.test(ask("Consigli per il jet lag a Los Angeles", ["US"]) ?? ""), true);
check("jet lag vicino", ask("C'è il jet lag?", ["GB"]), "Differenza di fuso con l'Italia: 1 ora. Il jet lag di solito è leggero o non si sente.");
check("jet lag, niente farmaci", /melaton|sonnifer/i.test((ask("jet lag", ["JP"]) ?? "") + ask("jet lag", ["US"], "en")), false);
check("barra di Zefiro", countryAnswer("Che ore sono a Perth?")?.startsWith("Australia (Perth): adesso sono le "), true);

console.log(failed ? `${failed} controlli non riusciti` : "Fusi orari: tutto a posto.");
process.exit(failed ? 1 : 0);
