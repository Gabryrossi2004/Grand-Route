import { defineTexts } from "@/lib/i18n/texts";

// Testi dei moduli della scheda viaggio (prezzo, colore del titolo, tariffa e termini, emergenza, note di Zefiro,
// Zefiro per il cliente, chi segue il viaggio, cronologia, libreria, copertina, menu di Zefiro). Inglese: docs/i18n/GLOSSARIO-EN.md
export const TRIP_FORMS_TEXTS = defineTexts({
  // TripPriceFields
  priceMode: { it: "Come mostrare il prezzo al cliente", en: "How to show the price to the client" },
  priceNone: { it: "Senza costi (non mostrare nessun prezzo)", en: "No prices (don't show any price)" },
  priceGross: { it: "Prezzo lordo (un unico totale)", en: "Gross price (a single total)" },
  priceCommission: {
    it: "Con commissioni esposte (costo + commissione separati)",
    en: "Commission shown (cost and commission listed separately)",
  },
  priceTotal: { it: "Prezzo totale (€)", en: "Total price (€)" },
  priceNet: { it: "Costo netto (€)", en: "Net cost (€)" },
  priceYourCommission: { it: "Tua commissione (€)", en: "Your commission (€)" },
  // TitleColorField
  titleColour: { it: "Colore del titolo", en: "Title colour" },
  titleColourIntro: {
    it: "Il titolo del viaggio appare sopra l'immagine di copertina: scegli un colore leggibile in base alla tua foto (default: bianco).",
    en: "The trip title appears over the cover image: choose a colour that's easy to read against your photo (default: white).",
  },
  customColour: { it: "Colore personalizzato", en: "Custom colour" },
  titlePreview: { it: "Anteprima del titolo sulla copertina", en: "Preview of the title on the cover" },
  tripTitle: { it: "Titolo del viaggio", en: "Trip title" },
  // RateBlockForm
  rateIntro: {
    it: "Box facoltativo con le voci incluse/escluse nella quota, da mostrare in fondo all'itinerario del cliente (stile Tour Operator). Il testo dei Termini e Condizioni si scrive una volta sola nelle ",
    en: "An optional box listing what the price includes and excludes, shown at the end of the client's itinerary (tour operator style). Your terms and conditions are written once in ",
  },
  settings: { it: "Impostazioni", en: "Settings" },
  notFilledYet: { it: " (non ancora compilato)", en: " (not filled in yet)" },
  rateIncludes: { it: "La quota include", en: "The price includes" },
  rateIncludesPh: {
    it: "Una voce per riga, es.\nHotel 4* a Venezia, 3 notti\nTransfer privato aeroporto-hotel",
    en: "One item per line, e.g.\n4* hotel in Venice, 3 nights\nPrivate airport–hotel transfer",
  },
  rateExcludes: { it: "La quota non include", en: "The price does not include" },
  rateExcludesPh: {
    it: "Una voce per riga, es.\nVoli\nMance ed extra personali",
    en: "One item per line, e.g.\nFlights\nTips and personal extras",
  },
  showRateBlock: { it: "Mostra questo box al cliente nell'itinerario", en: "Show this box to the client in the itinerary" },
  saving: { it: "Salvataggio…", en: "Saving…" },
  saveRate: { it: "Salva Tariffa & Termini", en: "Save rate & terms" },
  // EmergencyButtonForm
  emergencyIntro: {
    it: "Se attivo, il cliente vede un tasto \"Emergenza\" nella sua area riservata: aprirà WhatsApp con un messaggio già pronto da inviare al numero che hai impostato nelle ",
    en: "When this is on, the client sees an “Emergency” button in their private area: it opens WhatsApp with a ready-made message to the number you set in ",
  },
  showEmergency: {
    it: "Mostra il tasto emergenza al cliente per questo viaggio",
    en: "Show the emergency button to the client for this trip",
  },
  emergencyNeedsPhone: {
    it: "Inserisci prima un numero nelle Impostazioni per poter attivare questa opzione.",
    en: "Add a phone number in Settings first to turn this on.",
  },
  save: { it: "Salva", en: "Save" },
  // ActionForm
  saveFailed: {
    it: "Salvataggio non riuscito. Controlla la connessione e riprova.",
    en: "Couldn't save. Check your connection and try again.",
  },
  saved: { it: "Salvato", en: "Saved" },
  // AiNotes
  importedNotesTitle: { it: "Note dal file importato", en: "Notes from the imported file" },
  importedNotesHint: { it: "Le vede solo l'agenzia.", en: "Only the agency can see them." },
  importedNotesAsk: { it: "Tolgo queste note dal viaggio? Non si potranno recuperare.", en: "Remove these notes from the trip? They can't be recovered." },
  aiNotesTitle: { it: "Note di {name} da verificare", en: "{name}'s notes to check" },
  hideNotes: { it: "Nascondi le note", en: "Hide the notes" },
  readHide: { it: "Ho letto, nascondi", en: "Got it, hide" },
  aiNotesWarning: {
    it: "Le stime su distanze e tempi sono approssimative: controllale prima di confermare il viaggio al cliente.",
    en: "Distance and time estimates are approximate: check them before confirming the trip to the client.",
  },
  // ClientZefiroTripSetting
  error: { it: "Errore", en: "Error" },
  zefiroAnswers: { it: "{name} risponde al cliente", en: "{name} answers the client" },
  asInSettings: { it: "Come nelle Impostazioni", en: "As in Settings" },
  yesThisTrip: { it: "Sì, per questo viaggio", en: "Yes, for this trip" },
  noThisTrip: { it: "No, per questo viaggio", en: "No, not for this trip" },
  zefiroClientInfo: {
    it: "Il cliente può fargli domande sul suo viaggio, anche fuori orario. Le risposte usano il tuo budget giornaliero.",
    en: "The client can ask it questions about their trip, even outside office hours. Answers come out of your daily budget.",
  },
  // TripAssignee
  followedBy: { it: "Lo segue", en: "Handled by" },
  nobody: { it: "Nessuno", en: "Nobody" },
  youSuffix: { it: " (tu)", en: " (you)" },
  illHandle: { it: "Lo seguo io", en: "I'll handle it" },
  // AuditList
  tripSuffix: { it: " · viaggio «{trip}»", en: " · trip “{trip}”" },
  andOthers: { it: " e altri {n}", en: " and {n} more" },
  // LibraryPanel
  openLibrary: { it: "Apri la libreria", en: "Open the library" },
  library: { it: "Libreria", en: "Library" },
  closeLibrary: { it: "Chiudi la libreria", en: "Close the library" },
  libraryIntro: {
    it: "Le attività che hai salvato per riusarle in altri viaggi. Per aggiungerne una, apri un'attività e clicca l'icona del segnalibro.",
    en: "Activities you've saved to reuse in other trips. To add one, open an activity and click the bookmark icon.",
  },
  // CoverPhotoEditor
  dropImage: { it: "Trascina un'immagine (JPG, PNG o WebP).", en: "Drop an image (JPG, PNG or WebP)." },
  photoTooBig: { it: "La foto è troppo grande (massimo 10 MB).", en: "The photo is too large (10 MB maximum)." },
  uploadFailed: {
    it: "Caricamento non riuscito. Controlla la connessione e riprova.",
    en: "Upload failed. Check your connection and try again.",
  },
  chooseCover: { it: "Scegli la foto di copertina", en: "Choose the cover photo" },
  changeCoverHint: {
    it: "Cambia la foto di copertina (doppio clic o trascina una foto qui)",
    en: "Change the cover photo (double-click or drag a photo here)",
  },
  changeCover: { it: "Cambia la foto di copertina", en: "Change the cover photo" },
  dropForCover: { it: "Rilascia per usare questa foto come copertina", en: "Drop to use this photo as the cover" },
  savingPhoto: { it: "Salvo la foto…", en: "Saving the photo…" },
  close: { it: "Chiudi", en: "Close" },
  // ZefiroTripMenu
  generateMore: { it: "Genera altre proposte", en: "Generate more ideas" },
  generate: { it: "Genera itinerario", en: "Generate itinerary" },
  madeWithAi: { it: "Creato con AI", en: "Made with AI" },
  proposals: { it: "Consulta proposte", en: "Browse itinerary ideas" },
  proposalsHint: { it: "Itinerari pronti, gratis", en: "Ready-made itineraries, free" },
  edit: { it: "Modifica", en: "Edit" },
  suggest: { it: "Suggerisci attività", en: "Suggest activities" },
  describe: { it: "Completa le descrizioni", en: "Complete the descriptions" },
  photos: { it: "Aggiungi le foto alle attività", en: "Add photos to the activities" },
  hotels: { it: "Suggerisci strutture ricettive", en: "Suggest places to stay" },
  checklist: { it: "Checklist del viaggio", en: "Trip checklist" },
  review: { it: "Controlla il viaggio", en: "Check the trip" },
  translate: { it: "Traduci il viaggio", en: "Translate the trip" },
});
