import { defineTexts } from "@/lib/i18n/texts";

// Testi di «Chi contattare oggi» (ContactTodayCard). Inglese: docs/i18n/GLOSSARIO-EN.md
export const CONTACT_TODAY_TEXTS = defineTexts({
  today: { it: "oggi", en: "today" },
  tomorrow: { it: "domani", en: "tomorrow" },
  inDays: { it: "tra {n} giorni", en: "in {n} days" },
  birthday: {
    it: "Compleanno di {name} {when}: un messaggio di auguri fa sempre piacere.",
    en: "It's {name}'s birthday {when}: a quick birthday message always goes down well.",
  },
  theClient: { it: "Il cliente", en: "The client" },
  theClientLower: { it: "il cliente", en: "the client" },
  back: {
    it: "{name} è rientrato da «{trip}»: chiedi com'è andata e invitalo a lasciare una recensione.",
    en: "{name} is back from “{trip}”: ask how it went and invite them to leave a review.",
  },
  anniversaryToday: {
    it: "Oggi è l'anniversario di «{trip}» per {name}: buon momento per proporre il prossimo viaggio.",
    en: "Today is the anniversary of “{trip}” for {name}: a good moment to suggest their next trip.",
  },
  anniversaryTomorrow: {
    it: "Domani è l'anniversario di «{trip}» per {name}: buon momento per proporre il prossimo viaggio.",
    en: "Tomorrow is the anniversary of “{trip}” for {name}: a good moment to suggest their next trip.",
  },
  anniversaryIn: {
    it: "Tra {n} giorni è l'anniversario di «{trip}» per {name}: buon momento per proporre il prossimo viaggio.",
    en: "In {n} days it's the anniversary of “{trip}” for {name}: a good moment to suggest their next trip.",
  },
  level: {
    it: "{name} è a {points} punti dal livello «{level}»: proponigli un'offerta per arrivarci.",
    en: "{name} is {points} points away from the “{level}” tier: send them an offer to help them get there.",
  },
  leadOne: {
    it: "{name} aspetta una tua risposta (nuova richiesta in Clienti).",
    en: "{name} is waiting for your reply (new enquiry in Clients).",
  },
  leadMany: {
    it: "{n} nuove richieste (amici presentati e preventivi dei clienti) aspettano una risposta.",
    en: "{n} new enquiries (referred friends and client quote requests) are waiting for a reply.",
  },
  offer: {
    it: "L'offerta «{offer}» scade {when}: ricordala ai clienti interessati o prolungala.",
    en: "The “{offer}” offer ends {when}: remind interested clients or extend it.",
  },
  title: { it: "Chi contattare oggi", en: "Who to contact today" },
  intro: {
    it: "I consigli di Zefiro per tenere vivi i rapporti con i clienti (calcolati dai tuoi dati, senza costi).",
    en: "Zefiro's tips for keeping in touch with your clients (worked out from your data, free of charge).",
  },
});
