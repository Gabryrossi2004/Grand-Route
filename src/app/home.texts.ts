import { defineTexts } from "@/lib/i18n/texts";

// Pagina iniziale: la scelta fra le due porte (professionisti e viaggiatori)
export const HOME_TEXTS = defineTexts({
  description: {
    it: "Grand Route: crea itinerari di viaggio brandizzati da condividere con i tuoi clienti",
    en: "Grand Route: create branded travel itineraries to share with your clients",
  },
  proTitle: { it: "Sono un professionista", en: "I’m a travel professional" },
  proText: {
    it: "Dall’itinerario alla fattura del fornitore, in un posto solo. Per agenzie, tour operator, guide, autisti e strutture.",
    en: "From the itinerary to the supplier’s invoice, all in one place. For agencies, tour operators, guides, drivers and accommodation.",
  },
  proFirst: { it: "Prima volta? Registra la tua attività", en: "First time here? Register your business" },
  travelerTitle: { it: "Sono un viaggiatore", en: "I’m a traveller" },
  travelerText: {
    it: "Il viaggio che ti ha preparato l’agenzia, con programma giorno per giorno e documenti. Oppure organizzane uno tu.",
    en: "The trip your travel agent has prepared for you, with a day-by-day plan and documents. Or plan one yourself.",
  },
  travelerFirst: { it: "Prima volta? Crea l’account", en: "First time here? Create your account" },
  signIn: { it: "Accedi", en: "Sign in" },
  footer: { it: "Per chi organizza viaggi e per chi li fa", en: "For those who plan trips and those who take them" },
});
