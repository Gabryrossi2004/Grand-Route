import { defineTexts } from "@/lib/i18n/texts";

export const TRAVELER_NEW_TRIP_TEXTS = defineTexts({
  title: { it: "Nuovo viaggio", en: "New trip" },
  howStart: { it: "Come vuoi cominciare?", en: "How would you like to start?" },
  ideas: { it: "Proposte pronte", en: "Ready-made ideas" },
  ideasText: {
    it: "Itinerari già scritti giorno per giorno per ogni paese e regione italiana. Scegli, poi cambi quello che vuoi.",
    en: "Day-by-day itineraries already written for every country and Italian region. Pick one, then change whatever you like.",
  },
  free: { it: "Gratis", en: "Free" },
  tell: { it: "Racconta a {name}", en: "Tell {name}" },
  tellText: {
    it: "Rispondi a poche domande e {name} scrive l'itinerario su misura per te.",
    en: "Answer a few questions and {name} writes an itinerary made for you.",
  },
  usedUp: { it: "Finiti per questo mese", en: "Used up for this month" },
  aiLeft: { it: "Creato con AI · {left} su {total} questo mese", en: "Created with AI · {left} of {total} left this month" },
  emptyTitle: { it: "Oppure parti da un viaggio vuoto", en: "Or start from an empty trip" },
  emptyText: { it: "Scrivi tu giorni e attività. Le date si possono mettere anche dopo.", en: "Fill in the days and activities yourself. You can add the dates later." },
  titlePh: { it: "Titolo (es. Estate in Portogallo)", en: "Title (e.g. Summer in Portugal)" },
  destinationPh: { it: "Destinazione (facoltativa)", en: "Destination (optional)" },
  howManyDays: { it: "Quanti giorni", en: "How many days" },
  departure: { it: "Partenza (facoltativa)", en: "Departure (optional)" },
  pickDay: { it: "Scegli il giorno", en: "Pick a day" },
  creating: { it: "Creo il viaggio…", en: "Creating your trip…" },
  create: { it: "Crea il viaggio vuoto", en: "Create empty trip" },
});
