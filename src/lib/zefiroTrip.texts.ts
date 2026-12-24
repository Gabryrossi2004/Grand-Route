import { defineTexts } from "@/lib/i18n/texts";

// Le risposte gratuite di Zefiro sul viaggio del cliente (zefiroLocal.ts): solo parole, i dati sono quelli scritti dall'agenzia.
export const ZEFIRO_TRIP_TEXTS = defineTexts({
  today: { it: "oggi", en: "today" },
  tomorrow: { it: "domani", en: "tomorrow" },
  afterTomorrow: { it: "dopodomani", en: "the day after tomorrow" },
  day: { it: "Giorno {n}", en: "Day {n}" },
  // Programma: {when} è «oggi», «domani»…
  programNear: { it: "Il programma di {when} ({date})", en: "The programme for {when} ({date})" },
  programDate: { it: "Il programma di {date}", en: "The programme for {date}" },
  programNth: { it: "Il programma del giorno {n} ({date})", en: "The programme for day {n} ({date})" },
  freeDay: { it: "È una giornata libera, senza attività in programma.", en: "It's a free day, with no activities planned." },
  // Dove si dorme
  sleepToday: { it: "Stanotte dormi a: {hotel}.", en: "Tonight you're staying at: {hotel}." },
  sleepTomorrow: { it: "Domani notte dormi a: {hotel}.", en: "Tomorrow night you're staying at: {hotel}." },
  sleepAfterTomorrow: { it: "Dopodomani notte dormi a: {hotel}.", en: "The night after tomorrow you're staying at: {hotel}." },
  sleepDate: { it: "La notte di {date} dormi a: {hotel}.", en: "On the night of {date} you're staying at: {hotel}." },
  checkIn: { it: "check-in dalle {time}", en: "check-in from {time}" },
  board: { it: "trattamento: {board}", en: "board: {board}" },
  confirmation: { it: "conferma n. {n}", en: "confirmation no. {n}" },
  stay: { it: "Il tuo alloggio", en: "Your accommodation" },
  stays: { it: "I tuoi alloggi", en: "Your accommodation" },
  from: { it: "dal {date}: ", en: "from {date}: " },
  // Voli
  flight: { it: "Il tuo prossimo volo", en: "Your next flight" },
  flights: { it: "I tuoi prossimi voli", en: "Your next flights" },
  departs: { it: "partenza {time}", en: "departs {time}" },
  arrives: { it: "arrivo {time}", en: "arrives {time}" },
  stopover: { it: "Scalo: {place}", en: "Stopover: {place}" },
  // Pagamenti
  allPaid: { it: "Risultano saldati tutti i pagamenti del viaggio. Grazie!", en: "All the payments for your trip have been made. Thank you!" },
  toPay: { it: "Restano da pagare {total}:", en: "You still have {total} to pay:" },
  by: { it: " entro {date}", en: " by {date}" },
  // Date ed emergenze
  departure: { it: "La partenza è {date}.", en: "You leave on {date}." },
  return: { it: "Il rientro è {date}.", en: "You return on {date}." },
  emergency: { it: "Per un'emergenza puoi chiamare {agency} al numero {phone}.", en: "In an emergency you can call {agency} on {phone}." },
  danger: { it: "In caso di pericolo immediato: {numbers}", en: "If you're in immediate danger: {numbers}" },
  dangerLocal: { it: "In caso di pericolo immediato chiama i numeri di emergenza locali.", en: "If you're in immediate danger, call the local emergency numbers." },
});
