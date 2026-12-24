import { defineTexts } from "@/lib/i18n/texts";

// Pagina pubblica del link «presenta un amico»
export const REFERRAL_TEXTS = defineTexts({
  meta: { it: "Un invito a viaggiare", en: "An invitation to travel" },
  agencyFallback: { it: "La nostra agenzia", en: "our agency" },
  invitedBy: { it: "{friend} ti ha invitato", en: "{friend} has invited you" },
  invited: { it: "Sei stato invitato", en: "You’ve been invited" },
  title: { it: "Il tuo prossimo viaggio con {agency}", en: "Your next trip with {agency}" },
  intro: {
    it: "Lascia i tuoi contatti: l'agenzia ti chiamerà per costruire con te un viaggio su misura, con assistenza prima, durante e dopo la partenza.",
    en: "Leave your contact details: the agency will call you to plan a tailor-made trip together, with support before, during and after you travel.",
  },
  thanks: { it: "Grazie! {agency} ti contatterà presto per il tuo prossimo viaggio.", en: "Thank you! You’ll hear from {agency} soon about your next trip." },
  name: { it: "Il tuo nome e cognome", en: "Your full name" },
  contact: { it: "Email o numero di telefono", en: "Email or phone number" },
  message: { it: "Dove ti piacerebbe andare? (facoltativo)", en: "Where would you like to go? (optional)" },
  consent: {
    it: "Acconsento a essere contattato da {agency} per ricevere una proposta di viaggio. I miei dati vanno solo all'agenzia",
    en: "I agree to be contacted by {agency} with a travel proposal. My details go to the agency only",
  },
  sending: { it: "Invio…", en: "Sending…" },
  send: { it: "Voglio essere contattato", en: "I’d like to be contacted" },
  errConsent: { it: "Serve il consenso per farti contattare dall'agenzia.", en: "We need your consent for the agency to contact you." },
  errName: { it: "Scrivi il tuo nome.", en: "Please enter your name." },
  errContact: { it: "Lascia un'email o un numero di telefono.", en: "Please leave an email address or a phone number." },
  errSend: { it: "Non è stato possibile inviare la richiesta. Riprova più tardi.", en: "We couldn’t send your request. Please try again later." },
});
