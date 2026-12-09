import { defineTexts } from "@/lib/i18n/texts";

// Testi della Libreria (blocchi, itinerari, stili). Inglese: docs/i18n/GLOSSARIO-EN.md
export const LIBRARY_TEXTS = defineTexts({
  library: { it: "Libreria", en: "Library" },
  libraryHint: {
    it: "I Blocchi sono le attività salvate per riusarle in altri viaggi (apri un'attività e clicca l'icona del segnalibro). Gli Itinerari sono i vostri programmi completi, che compaiono nelle schede paese e nelle proposte di Zefiro. Gli Stili sono istruzioni di tono da usare quando chiedi un itinerario a Zefiro.",
    en: "Blocks are activities saved to reuse in other trips (open an activity and click the bookmark icon). Itineraries are your complete programmes, which appear in the country sheets and in Zefiro's itinerary ideas. Styles are tone instructions to use when you ask Zefiro for an itinerary.",
  },
  tabBlocks: { it: "Blocchi", en: "Blocks" },
  tabItineraries: { it: "Itinerari", en: "Itineraries" },
  tabStyles: { it: "Stili", en: "Styles" },
});
