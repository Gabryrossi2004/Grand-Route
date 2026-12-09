import { defineTexts } from "@/lib/i18n/texts";

// Testi dello Sconto Rotta (RottaCard, RottaProgress, /dashboard/sconto, ReminderButton). Inglese: docs/i18n/GLOSSARIO-EN.md
export const ROTTA_TEXTS = defineTexts({
  // RottaProgress
  tierTrips: { it: "{n} viaggi", en: "{n} trips" },
  // RottaCard (Home)
  cardTitle: { it: "Sconto Rotta", en: "Route Discount" },
  verifiedOne: { it: "viaggio verificato", en: "verified trip" },
  verifiedMany: { it: "viaggi verificati", en: "verified trips" },
  last12: { it: "negli ultimi 12 mesi", en: "in the last 12 months" },
  reached: { it: "sconto raggiunto", en: "discount reached" },
  toGo: { it: "ancora {n} per il −{pct}%", en: "{n} more for {pct}% off" },
  maxReached: { it: "traguardo massimo raggiunto", en: "top tier reached" },
  waitingOne: { it: "{n} viaggio aspetta una conferma", en: "{n} trip is awaiting confirmation" },
  waitingMany: { it: "{n} viaggi aspettano una conferma", en: "{n} trips are awaiting confirmation" },
  seeTrips: { it: "Vedi i viaggi", en: "See the trips" },
  // Pagina /dashboard/sconto
  metaTitle: { it: "Sconto Rotta e inviti", en: "Route Discount and invitations" },
  back: { it: "Home", en: "Home" },
  eyebrow: { it: "Sconti sul piano", en: "Plan discounts" },
  title: { it: "Sconto Rotta e inviti", en: "Route Discount and invitations" },
  intro: {
    it: "Più viaggi verificati hai su Grand Route, più lo sconto sul tuo piano. Lo sconto si applicherà quando partiranno i piani a pagamento: intanto i viaggi si contano già.",
    en: "The more verified trips you have on Grand Route, the bigger the discount on your plan. The discount will apply once paid plans start: your trips are already being counted.",
  },
  inviteStrong: { it: "Invita un collega:", en: "Invite a colleague:" },
  inviteText: {
    it: "−20% per 3 mesi a te e a lui, quando è verificato e inizia a lavorare.",
    en: "20% off for 3 months for both of you, once they're verified and start working.",
  },
  needsMigration: {
    it: "Per vedere lo Sconto Rotta serve l'aggiornamento del database (migrazione 0073, in Supabase → SQL Editor).",
    en: "The Route Discount needs a database update (migration 0073, in Supabase → SQL Editor).",
  },
  statVerified: { it: "viaggi verificati", en: "verified trips" },
  statDiscount: { it: "sconto raggiunto", en: "discount reached" },
  statPending: { it: "in attesa di conferma", en: "awaiting confirmation" },
  nextOne: { it: "Ancora {n} viaggio per il −{pct}%.", en: "{n} more trip for {pct}% off." },
  nextMany: { it: "Ancora {n} viaggi per il −{pct}%.", en: "{n} more trips for {pct}% off." },
  maxReachedLong: { it: "Hai raggiunto il traguardo massimo.", en: "You've reached the top tier." },
  whenTitle: { it: "Quando un viaggio conta", en: "When a trip counts" },
  when1a: { it: "l'itinerario è in stadio ", en: "the itinerary is at the " },
  when1b: { it: "Finale", en: "Final" },
  when1c: { it: " e il rientro è già avvenuto (negli ultimi 12 mesi);", en: " stage and the client has already come home (within the last 12 months);" },
  when2a: { it: "il viaggio ha un ", en: "the trip has a " },
  when2b: { it: "cliente con un account", en: "client with an account" },
  when2c: { it: " nell'area clienti, con un'email diversa dalla tua;", en: " in the client area, with a different email address from yours;" },
  when3a: { it: "c'è ", en: "there is " },
  when3b: { it: "una conferma indipendente", en: "independent confirmation" },
  when3c: {
    it: ": il cliente tocca «Sì, ho fatto il viaggio», oppure un fornitore verificato ha confermato un servizio che hai ordinato per quel viaggio su Grand Route;",
    en: ": the client taps “Yes, I went on this trip”, or a verified supplier has confirmed a service you ordered for that trip on Grand Route;",
  },
  when4: {
    it: "al massimo 2 viaggi per lo stesso cliente ogni 12 mesi. Lo sconto può essere tolto in caso di abusi.",
    en: "no more than 2 trips per client every 12 months. The discount may be withdrawn in case of abuse.",
  },
  pendingTitle: { it: "In attesa di conferma", en: "Awaiting confirmation" },
  returned: { it: "rientro {date}", en: "back {date}" },
  verifiedTitle: { it: "Verificati", en: "Verified" },
  noneVerified: { it: "Ancora nessun viaggio verificato.", en: "No verified trips yet." },
  confirmedBySupplier: { it: "Confermato dal fornitore", en: "Confirmed by the supplier" },
  confirmedByClient: { it: "Confermato dal cliente", en: "Confirmed by the client" },
  notCountingTitle: { it: "Non contano", en: "Not counted" },
  // Stati dei viaggi
  st_verificato: { it: "Verificato", en: "Verified" },
  st_verificato_why: { it: "Conta per lo sconto.", en: "Counts towards the discount." },
  st_in_attesa: { it: "In attesa di conferma", en: "Awaiting confirmation" },
  st_in_attesa_why: {
    it: "Aspetta che il cliente confermi, oppure che un fornitore verificato confermi un servizio.",
    en: "Waiting for the client to confirm, or for a verified supplier to confirm a service.",
  },
  st_senza_account: { it: "Cliente senza account", en: "Client without an account" },
  st_senza_account_why: {
    it: "Il cliente deve avere un account nell'area clienti (con un'email diversa dalla tua). Invitalo dalla scheda del viaggio.",
    en: "The client needs an account in the client area (with a different email address from yours). Invite them from the trip page.",
  },
  st_non_partito: { it: "Il cliente non è partito", en: "The client didn't travel" },
  st_non_partito_why: {
    it: "Il cliente ha indicato di non aver fatto il viaggio: non conta.",
    en: "The client said they didn't go on the trip, so it doesn't count.",
  },
  st_oltre_limite: { it: "Oltre il limite", en: "Over the limit" },
  st_oltre_limite_why: {
    it: "Contano al massimo 2 viaggi per lo stesso cliente ogni 12 mesi.",
    en: "No more than 2 trips per client count every 12 months.",
  },
  // ReminderButton
  reminderSent: { it: "Promemoria già inviato", en: "Reminder already sent" },
  sentTo: { it: "Inviato a {email}", en: "Sent to {email}" },
  sending: { it: "Invio…", en: "Sending…" },
  nudge: { it: "Sollecita il cliente", en: "Remind the client" },
});
