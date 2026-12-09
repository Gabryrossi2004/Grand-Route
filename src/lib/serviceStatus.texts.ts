import { defineTexts } from "@/lib/i18n/texts";

// Etichette degli stati dei servizi e delle categorie dei fornitori (le mappe con i colori sono in serviceStatus.ts).
export const SERVICE_STATUS_TEXTS = defineTexts({
  st_da_prenotare: { it: "Da prenotare", en: "To book" },
  st_richiesto: { it: "Richiesto", en: "Requested" },
  st_confermato: { it: "Confermato", en: "Confirmed" },
  st_cancellato: { it: "Cancellato", en: "Cancelled" },
  cat_alloggio: { it: "Alloggio", en: "Accommodation" },
  cat_trasporto: { it: "Trasporto", en: "Transport" },
  cat_attivita: { it: "Attività/Escursione", en: "Activity/Excursion" },
  cat_ristorazione: { it: "Ristorazione", en: "Food and drink" },
  cat_altro: { it: "Altro", en: "Other" },
});
