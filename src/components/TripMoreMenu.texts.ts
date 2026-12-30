import { defineTexts } from "@/lib/i18n/texts";

// Testi del menu «Altro» della scheda viaggio (TripMoreMenu). Inglese: docs/i18n/GLOSSARIO-EN.md
export const MORE_MENU_TEXTS = defineTexts({
  markedPreliminary: { it: "Itinerario segnato come preliminare.", en: "Itinerary marked as preliminary." },
  addedOne: {
    it: "Itinerario finale: {n} servizio aggiunto all'Operativo, già «Confermato».",
    en: "Final itinerary: {n} service added to Operations, already “Confirmed”.",
  },
  addedMany: {
    it: "Itinerario finale: {n} servizi aggiunti all'Operativo, già «Confermato».",
    en: "Final itinerary: {n} services added to Operations, already “Confirmed”.",
  },
  addedNone: {
    it: "Itinerario finale. Nessun servizio nuovo per l'Operativo: sono già tutti presenti, oppure l'itinerario non ha attività da importare (le «Info» e il programma a giornata intera non diventano servizi).",
    en: "Final itinerary. No new services for Operations: they're all already there, or the itinerary has no activities to import (“Info” items and full-day programmes don't become services).",
  },
  noDates: {
    it: "Itinerario finale, ma il viaggio non ha le date: aggiungile per far entrare i servizi nell'Operativo, poi segnalo di nuovo come finale.",
    en: "Final itinerary, but the trip has no dates: add them so the services can go into Operations, then mark it as final again.",
  },
  importError: {
    it: "Itinerario finale, ma non sono riuscito ad aggiungere i servizi all'Operativo. Puoi usare «Importa dai viaggi» nell'Operativo.",
    en: "Final itinerary, but I couldn't add the services to Operations. You can use “Import from trips” in Operations.",
  },
  opsDialog: { it: "Servizi nell'Operativo", en: "Services in Operations" },
  finalTitle: { it: "Itinerario finale", en: "Final itinerary" },
  opsHintA: { it: "Vuoi che i servizi dei viaggi finali entrino da soli nell'", en: "Would you like services from final trips to go into " },
  opsHintB: { it: "Operativo", en: "Operations" },
  opsHintC: { it: ", già confermati? Attiva", en: " automatically, already confirmed? Turn on" },
  opsHintD: { it: " «Importa i servizi dagli itinerari»", en: " “Import services from itineraries”" },
  opsHintE: { it: " in Impostazioni → Operativo day by day.", en: " in Settings → Day-by-day operations." },
  notNow: { it: "Non ora", en: "Not now" },
  goToSettings: { it: "Vai alle Impostazioni", en: "Go to Settings" },
  openOps: { it: "Apri l'Operativo", en: "Open Operations" },
  more: { it: "Altro", en: "More" },
  emailOutlook: { it: "Email in Outlook", en: "Email in Outlook" },
  emailOutlookHint: { it: "Scarica un file: aprilo e trovi l'email al cliente con l'itinerario in Word allegato, da rileggere e inviare.", en: "Downloads a file: open it to find an email to the client with the Word itinerary attached, ready to check and send." },
  saveWord: { it: "Scarica in Word", en: "Download as Word" },
  saveWordHint: { it: "Lo stesso itinerario, con la vostra carta intestata, da ritoccare prima di mandarlo.", en: "The same itinerary on your letterhead, ready to edit before you send it." },
  savePdf: { it: "Salva in PDF", en: "Save as PDF" },
  oneMoment: { it: "Un attimo…", en: "One moment…" },
  markPreliminary: { it: "Segna come preliminare", en: "Mark as preliminary" },
  markFinal: { it: "Segna come finale", en: "Mark as final" },
  stageHint: {
    it: "Il cliente vede l'etichetta «preliminare» o «finale» in cima all'itinerario. Con l'importazione attiva nelle Impostazioni, quando diventa «finale» i servizi entrano da soli nell'Operativo, già confermati.",
    en: "The client sees a “preliminary” or “final” label at the top of the itinerary. With importing turned on in Settings, once it's “final” the services go into Operations automatically, already confirmed.",
  },
  byActivity: { it: "Organizza per attività", en: "Organise by activity" },
  byDay: { it: "Organizza per giornata intera", en: "Organise by full day" },
  byDayHint: {
    it: "Ora ogni giorno è un unico blocco di testo. Possibile solo finché l'itinerario è vuoto.",
    en: "Each day is currently a single block of text. You can only change this while the itinerary is empty.",
  },
  byActivityHint: {
    it: "Ora ogni attività ha la sua scheda. Possibile solo finché l'itinerario è vuoto.",
    en: "Each activity currently has its own card. You can only change this while the itinerary is empty.",
  },
  creatingVariant: { it: "Creazione variante…", en: "Creating variant…" },
  createVariant: { it: "Crea variante", en: "Create variant" },
  saveProposal: { it: "Salva come proposta in Libreria", en: "Save to the Library as an itinerary idea" },
  translateWith: { it: "Traduci con {name}", en: "Translate with {name}" },
  countries: { it: "Paesi del viaggio", en: "Trip countries" },
  countriesHint: {
    it: "Per il mappamondo dell'agenzia: si ricavano dall'itinerario, qui puoi aggiungerne altri.",
    en: "For your agency's globe: they're taken from the itinerary, and you can add more here.",
  },
});
