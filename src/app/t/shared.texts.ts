import { defineTexts } from "@/lib/i18n/texts";

// Viaggio condiviso (/t/…) e invito a scaricare l'app
export const SHARED_TRIP_TEXTS = defineTexts({
  original: {
    it: "L'itinerario è nella lingua in cui è stato scritto.",
    en: "The itinerary is shown in the language it was written in. If something isn’t clear, ask whoever sent you the link.",
  },
  getApp: { it: "Scarica l'app Grand Route", en: "Get the Grand Route app" },
  getAppText: {
    it: "Gratis: organizzi i tuoi viaggi, tieni il diario con le foto e il mappamondo dei posti dove sei stato.",
    en: "It’s free: plan your trips, keep a diary with your photos and a globe of the places you’ve been to.",
  },
  notNow: { it: "Non ora", en: "Not now" },
  download: { it: "Scarica l'app", en: "Get the app" },
  ios1: { it: "Apri questa pagina con Safari.", en: "Open this page in Safari." },
  ios2: { it: "Tocca Condividi in basso.", en: "Tap Share at the bottom." },
  ios3: {
    it: "Scegli Aggiungi alla schermata Home: l'icona di Grand Route compare tra le tue app.",
    en: "Choose Add to Home Screen: the Grand Route icon appears among your apps.",
  },
  other1: { it: "Apri il menu del browser (i tre puntini in alto).", en: "Open your browser menu (the three dots at the top)." },
  other2: { it: "Scegli Installa app o Aggiungi a schermata Home.", en: "Choose Install app or Add to Home screen." },
  other3: { it: "Conferma: l'icona di Grand Route compare tra le tue app.", en: "Confirm: the Grand Route icon appears among your apps." },
});
