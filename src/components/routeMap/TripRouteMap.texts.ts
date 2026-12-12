import { defineTexts } from "@/lib/i18n/texts";

// Testi della mappa del percorso (TripRouteMap). Inglese: docs/i18n/GLOSSARIO-EN.md
export const ROUTE_MAP_TEXTS = defineTexts({
  open: { it: "Mappa del percorso", en: "Route map" },
  close: { it: "Chiudi la mappa", en: "Close map" },
  loading: { it: "Preparo la mappa…", en: "Preparing the map…" },
  empty: {
    it: "Non trovo le località del viaggio: scrivi la città nel titolo dei giorni o nel luogo delle attività.",
    en: "I can't find the trip's places: add the city to the day titles or to the activities' location.",
  },
  failed: { it: "La mappa non si è caricata. Riprova più tardi.", en: "The map didn't load. Please try again later." },
  dayOne: { it: "Giorno {n}", en: "Day {n}" },
  dayRange: { it: "Giorni {from}–{to}", en: "Days {from}–{to}" },
  hint: {
    it: "Le tappe si ricavano dai titoli dei giorni e dai luoghi delle attività. Trascina e usa la rotellina o due dita per ingrandire.",
    en: "Stops come from the day titles and the activities' locations. Drag, and scroll or pinch to zoom.",
  },
  credits: { it: "Immagini NASA GIBS · nomi © OpenStreetMap", en: "Imagery NASA GIBS · names © OpenStreetMap" },
});
