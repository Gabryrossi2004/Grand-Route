import { defineTexts } from "@/lib/i18n/texts";

// Testi delle finestre del menu «Altro» (salva come proposta, paesi del viaggio, traduzione). Inglese: docs/i18n/GLOSSARIO-EN.md
export const TRIP_DIALOGS_TEXTS = defineTexts({
  // SaveAsProposalDialog
  italianRegion: { it: "(regione italiana)", en: "(Italian region)" },
  change: { it: "Cambia", en: "Change" },
  placePh: { it: "Scrivi il paese o la regione (es. Giordania, Toscana)", en: "Type the country or region (e.g. Jordan, Tuscany)" },
  italy: { it: "(Italia)", en: "(Italy)" },
  saveError: { it: "Non sono riuscito a salvare. Controlla la connessione e riprova.", en: "I couldn't save. Check your connection and try again." },
  saveProposalTitle: { it: "Salva come proposta in Libreria", en: "Save to the Library as an itinerary idea" },
  doneA: { it: "Fatto! L'itinerario «{title}» ora compare nella scheda di ", en: "Done! The itinerary “{title}” now appears in the " },
  doneB: { it: " dell'Atlante e in «Consulta proposte» di Zefiro.", en: " profile in the Atlas and in Zefiro's “Browse itinerary ideas”." },
  goToLibrary: { it: "Vai alla Libreria", en: "Go to the Library" },
  close: { it: "Chiudi", en: "Close" },
  proposalIntro: {
    it: "Il programma giorno per giorno di questo viaggio (attività, hotel, descrizioni) diventa un vostro itinerario: lo ritrovate nella scheda del paese e potete riusarlo per altri clienti. Date e cliente non vengono salvati.",
    en: "This trip's day-by-day programme (activities, hotels, descriptions) becomes one of your itineraries: you'll find it in the country profile and can reuse it for other clients. Dates and client aren't saved.",
  },
  placeLabel: { it: "Paese o regione italiana *", en: "Country or Italian region *" },
  proposalTitle: { it: "Titolo della proposta *", en: "Idea title *" },
  proposalTitlePh: { it: "Es. Giordania in 8 giorni con Wadi Rum", en: "E.g. Jordan in 8 days with Wadi Rum" },
  shortDescription: { it: "Descrizione breve", en: "Short description" },
  shortDescriptionPh: { it: "A chi è adatto, cosa lo rende speciale…", en: "Who it suits, what makes it special…" },
  route: { it: "Percorso (facoltativo)", en: "Route (optional)" },
  routePh: { it: "Es. Amman (1) → Petra (2) → Wadi Rum (1) → Aqaba (2)", en: "E.g. Amman (1) → Petra (2) → Wadi Rum (1) → Aqaba (2)" },
  routeHint: { it: "Se lo lasci vuoto lo ricavo dagli hotel del viaggio.", en: "If you leave it blank, I'll work it out from the trip's hotels." },
  cancel: { it: "Annulla", en: "Cancel" },
  savingShort: { it: "Salvo…", en: "Saving…" },
  saveToLibrary: { it: "Salva in Libreria", en: "Save to Library" },
  // TripCountriesDialog
  countriesTitle: { it: "Paesi del viaggio", en: "Trip countries" },
  countriesIntro: {
    it: "Servono al mappamondo dell'agenzia per contare i viaggi venduti paese per paese.",
    en: "They feed your agency's globe, which counts trips sold country by country.",
  },
  fromItinerary: { it: "Dall'itinerario (automatici)", en: "From the itinerary (automatic)" },
  autoPending: { it: "Si calcolano alla prossima apertura dell'Atlante.", en: "They'll be worked out next time the Atlas is opened." },
  autoNone: { it: "Nessuna località riconosciuta nell'itinerario.", en: "No places recognised in the itinerary." },
  addedManually: { it: "Aggiunti a mano", en: "Added manually" },
  nobody: { it: "Nessuno", en: "None" },
  remove: { it: "Togli {name}", en: "Remove {name}" },
  searchCountry: { it: "Cerca un paese da aggiungere…", en: "Search for a country to add…" },
  save: { it: "Salva", en: "Save" },
  // TranslateTripButton
  missingOne: {
    it: "La copia è pronta, ma {n} testo non è stato tradotto ed è rimasto in italiano. Controllala prima di inviarla.",
    en: "The copy is ready, but {n} piece of text wasn't translated and is still in the original language. Check it before sending it.",
  },
  missingMany: {
    it: "La copia è pronta, ma {n} testi non sono stati tradotti e sono rimasti in italiano. Controllala prima di inviarla.",
    en: "The copy is ready, but {n} pieces of text weren't translated and are still in the original language. Check it before sending it.",
  },
  translateError: {
    it: "Non è stato possibile tradurre il viaggio. Controlla la connessione e riprova.",
    en: "The trip couldn't be translated. Check your connection and try again.",
  },
  translateTitle: { it: "Traduci il viaggio", en: "Translate the trip" },
  translating: { it: "Sto traducendo il viaggio…", en: "Translating the trip…" },
  translatingHint: {
    it: "Ci vuole mezzo minuto circa, a seconda della lunghezza. Non chiudere la pagina.",
    en: "It takes about half a minute, depending on the length. Don't close the page.",
  },
  translateIntroA: { it: "{name} crea una ", en: "{name} creates a " },
  translateIntroB: { it: "copia", en: "copy" },
  translateIntroC: {
    it: " del viaggio con i testi tradotti: l'originale non viene toccato. La copia entra tra le varianti, non è pubblicata e non ha un cliente collegato.",
    en: " of the trip with the text translated: the original isn't touched. The copy is added to the variants, isn't published and has no client linked to it.",
  },
  language: { it: "Lingua", en: "Language" },
  tr1: {
    it: "Si traducono titoli, descrizioni, tariffa e alcune note. Orari, codici, nomi di hotel e luoghi restano uguali.",
    en: "Titles, descriptions, rates and some notes are translated. Times, codes, hotel names and place names stay the same.",
  },
  tr2: {
    it: "Foto e documenti non vengono copiati: aggiungili alla copia se servono.",
    en: "Photos and documents aren't copied: add them to the copy if you need them.",
  },
  tr3: {
    it: "L'interfaccia dell'area clienti (pulsanti e titoli fissi) per ora resta in italiano.",
    en: "For now, the client area's interface (buttons and fixed headings) stays in Italian.",
  },
  tr4: {
    it: "Costa circa 10-20 centesimi e usa il tuo budget giornaliero. Rileggi sempre la traduzione prima di inviarla.",
    en: "It costs about 10–20 cents and comes out of your daily budget. Always read the translation through before sending it.",
  },
  createCopy: { it: "Crea la copia tradotta", en: "Create the translated copy" },
  translateWith: { it: "Traduci con {name}", en: "Translate with {name}" },
});
