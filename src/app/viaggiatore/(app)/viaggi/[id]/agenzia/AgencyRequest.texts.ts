import { defineTexts } from "@/lib/i18n/texts";

export const AGENCY_REQUEST_TEXTS = defineTexts({
  notReady: {
    it: "Per usare questa funzione serve l'aggiornamento del database (migrazione 0093, Supabase → SQL Editor).",
    en: "This feature needs the database update (migration 0093, Supabase → SQL Editor).",
  },
  title: { it: "Fallo preparare da un'agenzia", en: "Have an agency plan it" },
  intro: {
    it: "Un'agenzia di viaggi può completare il tuo itinerario, prenotare voli e hotel e starti vicino durante il viaggio (assistenza, numero per le emergenze, tutele del pacchetto turistico). Le mandiamo una <b>copia</b> di questo itinerario: resta tuo e puoi continuare a modificarlo.",
    en: "A travel agency can complete your itinerary, book flights and hotels and be there for you during the trip (assistance, an emergency number, package travel protection). We send them a <b>copy</b> of this itinerary: it stays yours and you can keep editing it.",
  },
  yourRequests: { it: "Le tue richieste per questa destinazione", en: "Your requests for this destination" },
  none: {
    it: "Nessuna agenzia è ancora presente nell'elenco. Ne arriveranno presto: riprova più avanti.",
    en: "There are no agencies on the list yet. They’ll be here soon: try again later.",
  },
  specialist: { it: "Specialista in questa destinazione", en: "Specialist in this destination" },
  cancel: { it: "Annulla", en: "Cancel" },
  choose: { it: "Scegli questa agenzia", en: "Choose this agency" },
  details: { it: "Foto e dettagli", en: "Photos and details" },
  sendTo: { it: "Mandare il viaggio a {name}", en: "Send the trip to {name}" },
});
