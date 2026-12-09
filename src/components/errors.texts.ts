import { defineTexts } from "@/lib/i18n/texts";

// Schermate d'errore del gestionale
export const ERRORS_TEXTS = defineTexts({
  title: { it: "Qualcosa è andato storto", en: "Something went wrong" },
  retry: { it: "Riprova", en: "Try again" },
  reload: { it: "Ricarica la pagina", en: "Reload the page" },
  supportCode: { it: "Codice per l'assistenza: {code}", en: "Support code: {code}" },
  dashboard: {
    it: "Si è verificato un problema temporaneo. I dati già salvati non sono stati persi: prova a ricaricare.",
    en: "There was a temporary problem. Nothing you'd already saved has been lost: try reloading.",
  },
  trip: {
    it: "Si è verificato un problema temporaneo nel caricare il viaggio. I dati già salvati non sono stati persi: premi «Riprova».",
    en: "There was a temporary problem loading the trip. Nothing you'd already saved has been lost: press “Try again”.",
  },
});
