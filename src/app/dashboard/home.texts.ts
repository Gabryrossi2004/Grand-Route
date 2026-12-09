import { defineTexts } from "@/lib/i18n/texts";

// Testi della Home del gestionale (src/app/dashboard/page.tsx). Inglese: docs/i18n/GLOSSARIO-EN.md
export const HOME_TEXTS = defineTexts({
  statPublished: { it: "Viaggi pubblicati", en: "Published trips" },
  statDrafts: { it: "Viaggi in bozza", en: "Draft trips" },
  statClients: { it: "Clienti in rubrica", en: "Clients on file" },
  statRevenue: { it: "Fatturato stimato", en: "Estimated turnover" },
  eyebrow: { it: "Panoramica", en: "Overview" },
  title: { it: "I tuoi viaggi", en: "Your trips" },
  stats: { it: "Statistiche →", en: "Statistics →" },
  received: { it: "Incassato reale", en: "Actually received" },
  inviteStrong: { it: "Invita un collega:", en: "Invite a colleague:" },
  inviteText: {
    it: "−20% per 3 mesi a te e a lui, quando è verificato e inizia a lavorare.",
    en: "20% off for 3 months for both of you, once they're verified and start working.",
  },
  fromClients: { it: "Dai tuoi clienti", en: "From your clients" },
  message_one: { it: "{n} messaggio", en: "{n} message" },
  message_other: { it: "{n} messaggi", en: "{n} messages" },
  changesRequested: { it: "Modifiche richieste", en: "Changes requested" },
  awaitingClient: { it: "In attesa del cliente", en: "Awaiting client" },
  nextDepartures: { it: "Prossime partenze", en: "Upcoming departures" },
  noDepartures: { it: "Nessuna partenza nei prossimi giorni.", en: "No departures in the next few days." },
  fullCalendar: { it: "Vai al calendario completo ↓", en: "Go to the full calendar ↓" },
  reminders: { it: "Promemoria da fare", en: "Open reminders" },
  noReminders: { it: "Nessun promemoria aperto.", en: "No open reminders." },
  calendarTitle: { it: "Calendario delle partenze", en: "Departure calendar" },
  calendarIntro: {
    it: "Tutte le partenze (✈) e i rientri (↩) dei tuoi viaggi, mese per mese.",
    en: "All departures (✈) and returns (↩) for your trips, month by month.",
  },
  empty: {
    it: "Nessun viaggio ancora. Puoi cominciare da zero oppure incollare il testo di un itinerario che hai già.",
    en: "No trips yet. Start from scratch, or paste in the text of an itinerary you already have.",
  },
  createFirst: { it: "Crea il primo viaggio", en: "Create your first trip" },
});
