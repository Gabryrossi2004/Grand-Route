// Controlli sulla lettura dei viaggi da file (nessun database): npx tsx scripts/check-import-trips.ts
import { readDocumentFile } from "../src/lib/import/documents";
import { decodeText, readTableFile } from "../src/lib/import/table";
import { buildTrips, countriesIn, guessTripColumns, guessType, isTripHeader, moveTrip, parseIcs, parseProgramme, toTime, type ImportTrip } from "../src/lib/import/trips";
import { toAmount } from "../src/lib/toAmount";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      trovato ${JSON.stringify(got)}\n      atteso  ${JSON.stringify(want)}`}`);
};
const labels = { code: "Pratica", others: "Altri", undated: "Senza data", confirm: "Conferma", supplier: "Fornitore", tripOf: "Viaggio di {name}" };
const programme = async (text: string, name = "viaggio.txt"): Promise<ImportTrip | null> => {
  const doc = await readDocumentFile(new File([text], name));
  if ("error" in doc) throw new Error(doc.error);
  return parseProgramme(doc, name, { today: "2026-12-23", lang: "it" });
};
const list = async (csv: string, name = "elenco.csv") => {
  const table = await readTableFile(new File([csv], name), isTripHeader);
  if ("error" in table) throw new Error(table.error);
  return buildTrips(table, guessTripColumns(table), { order: "dmy", lang: "it", fileName: name, labels });
};

async function main() {
  // programmi
  const jp = (await programme(`GIAPPONE CLASSICO
Cliente: Sig. Rossi Mario
Dal 12 al 14 aprile 2027

Giorno 1 - Tokyo
Arrivo e trasferimento in hotel.
Giorno 2 - Nikko
09:00 Partenza in treno
• Tempio Toshogu
Giorno 3 - Partenza
Volo di rientro.

La quota comprende:
- Hotel 4 stelle
- Treni
La quota non comprende:
- Voli
Condizioni generali
Saldo 30 giorni prima.`))!;
  eq("titolo e destinazione", [jp.title, jp.destination], ["Giappone Classico", "Giappone"]);
  eq("date", [jp.start, jp.end, jp.warnings], ["2027-04-12", "2027-04-14", []]);
  eq("cliente", jp.client, "Rossi Mario");
  eq("titoli dei giorni", jp.days.map((d) => d.title), ["Tokyo", "Nikko", "Partenza"]);
  eq("orari ed elenchi", jp.days[1].html, "<p><strong>09:00</strong> Partenza in treno</p><ul><li>Tempio Toshogu</li></ul>");
  eq("quota", [jp.includes, jp.excludes], ["Hotel 4 stelle\nTreni", "Voli"]);
  eq("il resto nelle note", jp.notes?.includes("• Saldo 30 giorni prima."), true);

  const twice = (await programme("Tour del Marocco\nGiorno 1 Marrakech\nGiorno 2 Fes\n\nProgramma\nGiorno 1 Marrakech\nArrivo e visita della medina con la guida.\nGiorno 2 Fes\nPartenza per Fes, soste lungo la strada."))!;
  eq("sommario prima del programma", [twice.days.length, twice.days[0].html], [2, "<p>Arrivo e visita della medina con la guida.</p>"]);
  eq("senza date", twice.warnings, ["noStart"]);

  const dates = (await programme("Vacanza in Grecia\n\nSabato 12 giugno\nArrivo ad Atene.\nLunedì 14 giugno\nTraghetto per Naxos."))!;
  eq("titoli con la sola data: anno dal giorno della settimana", [dates.start, dates.end, dates.days.length], ["2027-06-12", "2027-06-14", 3]);
  eq("giorno mancante segnalato", dates.warnings, ["missingDays"]);
  const english = (await programme("Scotland\nPrepared for: John Smith\nTravel dates: June 3 - June 4, 2027\nDay 1 Edinburgh\nArrive\nDay 2 Skye\nPrice includes:\n- Driver"))!;
  eq("in inglese", [english.start, english.client, english.days[1].title, english.includes], ["2027-06-03", "John Smith", "Skye", "Driver"]);
  eq("una lettera non è un programma", await programme("Gentile cliente, la ringraziamo per averci scelto.\nLe scriveremo presto con una proposta di viaggio."), null);
  eq("testo pericoloso reso innocuo", (await programme("Prova di viaggio\nGiorno 1 Roma\n<img src=x onerror=alert(1)>\nGiorno 2 Napoli\nFine del viaggio"))!.days[0].html, "<p>&lt;img src=x onerror=alert(1)&gt;</p>");

  // elenchi
  const trips = await list("N. pratica;Nome viaggio;Destinazione;Data partenza;Data rientro;Cliente;Totale\n12;Parigi;Francia;12/02/2027;15/02/2027;ROSSI MARIO;1.240,00 €\n13;Tour;Marocco;31/02/2027;;Bianchi Laura;");
  eq("una riga per viaggio", trips.trips.map((t) => [t.title, t.start, t.end, t.client, t.price, t.days.length]), [["Parigi", "2027-02-12", "2027-02-15", "Rossi Mario", 1240, 4], ["Tour", null, null, "Bianchi Laura", null, 0]]);
  eq("data impossibile segnalata", trips.trips[1].warnings, ["dateRow", "noStart"]);
  const services = (await list("Viaggio;Cliente;Data;Ora;Tipo;Servizio;Luogo;Fornitore;Conferma;Check-out\nSicilia;Conti Paola;05/06/2027;08:30;Volo;Milano-Catania;Catania;ITA;XK9;\n;;05/06/2027;;Hotel;Metropole;Catania;DMC Sud;77;08/06/2027\n;;06/06/2027;10:00;Escursione;Etna;Nicolosi;Etna Tours;;")).trips;
  eq("una riga per servizio", [services.length, services[0].start, services[0].end, services[0].days.map((d) => d.activities.length)], [1, "2027-06-05", "2027-06-08", [2, 1, 0, 0]]);
  eq("i fornitori restano all'agenzia", [JSON.stringify(services[0].days).includes("DMC Sud"), services[0].notes?.includes("DMC Sud")], [false, true]);
  const moved = moveTrip(services[0], "2027-07-05");
  eq("spostare la partenza", [moved.end, moved.days[0].activities[1].details.data_check_out], ["2027-07-08", "2027-07-08"]);

  // calendari
  const ics = (ev: string) => parseIcs(decodeText(new TextEncoder().encode(`BEGIN:VCALENDAR\nX-WR-CALNAME:Lisbona\nX-WR-TIMEZONE:Europe/Lisbon\n${ev}\nEND:VCALENDAR`)), "x.ics", "it");
  const lisbon = ics("BEGIN:VEVENT\nDTSTART:20270510T093000Z\nSUMMARY:Volo TAP\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART;VALUE=DATE:20270510\nDTEND;VALUE=DATE:20270513\nSUMMARY:Hotel Avenida\nEND:VEVENT") as ImportTrip;
  eq("calendario", [lisbon.title, lisbon.start, lisbon.end, lisbon.days[0].activities.map((a) => [a.type, a.time])], ["Lisbona", "2027-05-10", "2027-05-13", [["alloggio", null], ["volo", "10:30"]]]);
  eq("un'agenda intera non è un viaggio", ics("BEGIN:VEVENT\nDTSTART:20270101T090000\nSUMMARY:A\nEND:VEVENT\nBEGIN:VEVENT\nDTSTART:20271001T090000\nSUMMARY:B\nEND:VEVENT"), "calendar");

  // dettagli
  eq("importi", ["3.500,00 €", "1,234.50", "€ 2500", "9.900", "-5", "da definire"].map(toAmount), [3500, 1234.5, 2500, 9900, null, null]);
  eq("ore", ["8:30", "3:15 pm", "ore 21.00", "12", "25:00"].map(toTime), ["08:30", "15:15", "21:00", null, null]);
  eq("tipi", ["Volo", "Hotel", "Ground transfer", "Cena", "Escursione"].map((x) => guessType(x)), ["volo", "alloggio", "transfer", "ristorante", "attivita"]);
  eq("paesi", [countriesIn("Vietnam e Cambogia"), countriesIn("Guinea Equatoriale"), countriesIn("Kyoto")], [["VN", "KH"], ["GQ"], []]);

  console.log(fails ? `${fails} controlli NON superati.` : "Tutti i controlli superati.");
  process.exit(fails ? 1 : 0);
}
main();
