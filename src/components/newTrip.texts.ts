import { defineTexts } from "@/lib/i18n/texts";

// Testi del nuovo viaggio: modulo, lettura della richiesta, generazione con Zefiro, proposte pronte.
// Inglese: docs/i18n/GLOSSARIO-EN.md («proposta» → itinerary idea, «variante» → variant).
export const NEW_TRIP_TEXTS = defineTexts({
  // Pagina e modulo
  pageTitle: { it: "Nuovo viaggio", en: "New trip" },
  startFromRequest: { it: "Parti da una richiesta", en: "Start from a request" },
  tripTitle: { it: "Titolo del viaggio *", en: "Trip title *" },
  tripTitlePh: { it: "Es. Luna di miele in Giappone", en: "E.g. Honeymoon in Japan" },
  destination: { it: "Destinazione", en: "Destination" },
  destinationPh: { it: "Es. Giappone", en: "E.g. Japan" },
  startDate: { it: "Data inizio", en: "Start date" },
  endDate: { it: "Data fine", en: "End date" },
  linkedClient: { it: "Cliente collegato (opzionale)", en: "Linked client (optional)" },
  none: { it: "Nessuno", en: "None" },
  requestNotes: { it: "Note sulla richiesta del cliente", en: "Notes on the client's request" },
  requestNotesPh: {
    it: "Numero di persone, preferenze, budget, richieste particolari…",
    en: "Number of people, preferences, budget, special requests…",
  },
  priceModeLabel: { it: "Come mostrare il prezzo al cliente", en: "How to show the price to the client" },
  priceNone: { it: "Senza costi (non mostrare nessun prezzo)", en: "No costs (don't show any price)" },
  priceGross: { it: "Prezzo lordo (un unico totale)", en: "Gross price (a single total)" },
  priceCommission: {
    it: "Con commissioni esposte (costo + commissione separati)",
    en: "Commission shown (cost + commission separately)",
  },
  totalPrice: { it: "Prezzo totale (€)", en: "Total price (€)" },
  netCost: { it: "Costo netto (€)", en: "Net cost (€)" },
  yourCommission: { it: "Tua commissione (€)", en: "Your commission (€)" },
  creating: { it: "Creazione…", en: "Creating…" },
  createTrip: { it: "Crea viaggio", en: "Create trip" },
  fillFromRequest: { it: "Compila da richiesta cliente", en: "Fill in from a client request" },

  // Lettura della mail del cliente
  emailText: { it: "Testo della mail", en: "Email text" },
  emailTextPh: { it: "Incolla qui il testo della mail del cliente…", en: "Paste the client's email here…" },
  emailUpload: { it: "Oppure allega foto, screenshot o PDF della mail (anche più di uno)", en: "Or attach photos, screenshots or a PDF of the email (more than one is fine)" },
  cancel: { it: "Annulla", en: "Cancel" },
  readingRequest: { it: "Leggo la richiesta…", en: "Reading the request…" },
  letZefiroRead: { it: "Fai leggere a Zefiro", en: "Let Zefiro read it" },

  // Come organizzare l'itinerario
  modeLegend: { it: "Come organizzare l'itinerario", en: "How to organise the itinerary" },
  modeActivities: { it: "Per attività", en: "By activity" },
  modeActivitiesText: {
    it: "Una scheda per ogni attività, con orario, tipo e dettagli. La scelta più usata dai tour operator.",
    en: "One card per activity, with time, type and details. The most common choice among tour operators.",
  },
  modeDays: { it: "Giornata intera", en: "Whole day" },
  modeDaysText: {
    it: "Un unico blocco di testo per giorno, con tutte le attività elencate dentro.",
    en: "A single block of text per day, with all the activities listed in it.",
  },

  // Domande di Zefiro
  questionsTitle: { it: "Prima di partire, Zefiro ha qualche dubbio", en: "Before starting, Zefiro has a few questions" },
  questionsHint: {
    it: "Rispondi a quelle che sai, anche in poche parole. Per le altre farà l'ipotesi più ragionevole e te lo segnalerà nelle note.",
    en: "Answer the ones you can, even briefly. For the others it will make the most sensible assumption and flag it in the notes.",
  },

  // Generazione con Zefiro
  example: {
    it: "Voglio un viaggio per un gruppo di 3 amici sui 20 anni, vorrebbero andare in Messico e sono interessati sia alla parte culturale che alla vita notturna. La durata del viaggio è di 10 giorni, vogliono dormire in hotel, hanno auto a noleggio (considera non più di 4 ore di macchina per gli spostamenti maggiori).",
    en: "I'd like a trip for a group of 3 friends in their twenties. They want to go to Mexico and are interested in both culture and nightlife. The trip lasts 10 days, they want to stay in hotels and have a hire car (allow no more than 4 hours' driving for the longer transfers).",
  },
  connectionRetry: { it: "Connessione interrotta. Riprova.", en: "Connection lost. Try again." },
  somethingWrong: {
    it: "Qualcosa non ha funzionato. Controlla la connessione e riprova.",
    en: "Something went wrong. Check your connection and try again.",
  },
  noReadyIdeas: {
    it: "Per {place} non ci sono ancora proposte pronte. Puoi farne generare a Zefiro.",
    en: "There are no ready-made itinerary ideas for {place} yet. You can have Zefiro generate some.",
  },
  placeNotFound: {
    it: "Non ho trovato questa destinazione. Scegli un paese o una regione dall'elenco.",
    en: "I couldn't find this destination. Choose a country or region from the list.",
  },
  tripTo: { it: "Viaggio in {place}.", en: "Trip to {place}." },
  variantsOne: { it: "1 variante", en: "1 variant" },
  variantsMany: { it: "{n} varianti", en: "{n} variants" },
  filledWithVariants: {
    it: "Ho riempito questo viaggio con la prima proposta e creato {variants} (le trovi in «Varianti di questo viaggio»).",
    en: "I've filled this trip with the first itinerary idea and created {variants} (you'll find them under “Variants of this trip”).",
  },
  filled: { it: "Ho riempito questo viaggio con la proposta.", en: "I've filled this trip with the itinerary idea." },
  notTouched: {
    it: "Questo viaggio aveva già un itinerario, quindi non l'ho toccato: ho creato {variants} (le trovi in «Varianti di questo viaggio»).",
    en: "This trip already had an itinerary, so I left it as it was: I've created {variants} (you'll find them under “Variants of this trip”).",
  },
  createFailed: {
    it: "Non è stato possibile creare il viaggio. Controlla la connessione e riprova.",
    en: "The trip couldn't be created. Check your connection and try again.",
  },
  zefiroItineraries: { it: "Zefiro: itinerari", en: "Zefiro: itineraries" },
  zefiroCreate: { it: "Zefiro: crea l'itinerario", en: "Zefiro: create the itinerary" },
  browseIdeas: { it: "Consulta proposte", en: "Browse itinerary ideas" },
  generateWithZefiro: { it: "Genera con Zefiro", en: "Generate with Zefiro" },
  howStart: { it: "Come vuoi partire?", en: "How do you want to start?" },
  generateItinerary: { it: "Genera itinerario", en: "Generate itinerary" },
  generateTravelerHint: {
    it: "Zefiro scrive un itinerario su misura per te, da quello che gli racconti.",
    en: "Zefiro writes a tailor-made itinerary for you, from what you tell it.",
  },
  generateAgencyHint: {
    it: "Zefiro scrive su misura per il tuo cliente, da una descrizione o da una bozza.",
    en: "Zefiro writes a tailor-made itinerary for your client, from a description or a draft.",
  },
  createdWithAiCount: { it: "Creato con AI · {left} su {total} questo mese", en: "Made with AI · {left} of {total} this month" },
  createdWithAi: { it: "Creato con AI", en: "Made with AI" },
  browseTravelerHint: {
    it: "Itinerari già pronti giorno per giorno, per ogni paese e regione italiana: scegli e poi modifichi come vuoi.",
    en: "Ready-made day-by-day itineraries for every country and Italian region: pick one, then edit it as you like.",
  },
  browseAgencyHint: {
    it: "Itinerari già pronti giorno per giorno: i vostri e quelli di Grand Route per ogni paese e regione italiana.",
    en: "Ready-made day-by-day itineraries: yours and Grand Route's for every country and Italian region.",
  },
  freeNoAi: { it: "Gratis, senza AI", en: "Free, no AI" },
  briefTravelerA: {
    it: "Racconta a grandi linee il viaggio che vuoi: Zefiro propone fino a ",
    en: "Describe the trip you want in broad terms: Zefiro suggests up to ",
  },
  briefTravelerB: { it: "{n} itinerari diversi", en: "{n} different itineraries" },
  briefTravelerC: {
    it: ", e ognuno conta come uno dei tuoi {total} itinerari del mese (te ne restano ",
    en: ", and each one counts as one of your {total} itineraries this month (you have ",
  },
  briefTravelerD: { it: "). Le proposte pronte sono sempre gratis.", en: " left). Ready-made itinerary ideas are always free." },
  briefAgencyA: {
    it: "Racconta a grandi linee il viaggio che vuoi. Se la richiesta è generica Zefiro propone ",
    en: "Describe the trip you want in broad terms. If the request is general, Zefiro suggests ",
  },
  briefAgencyB: { it: "3 itinerari diversi", en: "3 different itineraries" },
  briefAgencyC: {
    it: "; se è già dettagliata (giorno per giorno) la ricostruisce com'è.",
    en: "; if it's already detailed (day by day), it rebuilds it as it is.",
  },
  briefPh: {
    it: "Es. Viaggio per 3 amici di vent'anni in Messico, cultura e vita notturna, 10 giorni, hotel, auto a noleggio (max 4 ore di guida)…",
    en: "E.g. Trip for 3 friends in their twenties to Mexico, culture and nightlife, 10 days, hotels, hire car (max 4 hours' driving)…",
  },
  insertExample: { it: "Inserisci un esempio", en: "Insert an example" },
  backToGuided: { it: "Torna alle domande guidate", en: "Back to the guided questions" },
  writingStyle: { it: "Stile di scrittura (opzionale)", en: "Writing style (optional)" },
  hotelsOption: { it: "Segnalami le strutture ricettive per ogni sistemazione", en: "Suggest accommodation for each stay" },
  hotelsOptionHint: {
    it: "Quando salvi, Zefiro cerca sul web 2-3 strutture per ogni tappa e le mette nelle note interne del viaggio (il cliente non le vede). Costa qualche centesimo in più e richiede circa mezzo minuto.",
    en: "When you save, Zefiro searches the web for 2-3 places to stay at each stop and adds them to the trip's internal notes (the client can't see them). It costs a few cents more and takes about half a minute.",
  },
  searchingHotels: { it: "Zefiro cerca le strutture…", en: "Zefiro is looking for accommodation…" },
  noStyle: { it: "Nessuno in particolare", en: "None in particular" },
  draftUpload: {
    it: "Hai già una bozza? Allega uno o più file: foto, PDF, Word, Excel o testo",
    en: "Already have a draft? Attach one or more files: photos, PDF, Word, Excel or text",
  },
  readingTitle: { it: "Zefiro sta leggendo la richiesta…", en: "Zefiro is reading the request…" },
  readingHint: { it: "Prepara il piano del viaggio: pochi secondi.", en: "Preparing the trip plan: just a few seconds." },
  oneMoment: { it: "Un momento…", en: "One moment…" },
  preparingTitle: { it: "Zefiro sta preparando le proposte…", en: "Zefiro is preparing the itinerary ideas…" },
  fewSeconds: { it: "Pochi secondi.", en: "Just a few seconds." },
  back: { it: "Indietro", en: "Back" },
  continue: { it: "Continua", en: "Continue" },
  close: { it: "Chiudi", en: "Close" },
  readyFor: { it: "Proposte pronte per {place}", en: "Ready-made itinerary ideas for {place}" },
  readyForHint: {
    it: ", con il programma giorno per giorno: gratis, senza usare l'AI. Scegli quella che preferisci (più di una diventano varianti).",
    en: ", with a day-by-day programme: free, without using AI. Choose the one you like best (if you pick more than one, they become variants).",
  },
  generateNew: { it: "Genera nuove proposte con Zefiro", en: "Generate new itinerary ideas with Zefiro" },
  newIdeasHint: { it: "Prepara nuove proposte su misura.", en: "Preparing new tailor-made itinerary ideas." },
  reviewHasContent: {
    it: "Questo viaggio ha già un itinerario: non lo tocco. Le proposte che tieni diventano varianti di questo viaggio.",
    en: "This trip already has an itinerary: I won't touch it. The itinerary ideas you keep become variants of this trip.",
  },
  reviewEmpty: {
    it: "Questo viaggio è vuoto: la prima proposta che tieni lo riempie, le altre diventano varianti.",
    en: "This trip is empty: the first itinerary idea you keep fills it, the others become variants.",
  },
  reviewMany: {
    it: "Ecco le proposte. Tieni quelle che ti servono: se ne tieni più di una diventano le varianti dello stesso viaggio.",
    en: "Here are the itinerary ideas. Keep the ones you need: if you keep more than one, they become variants of the same trip.",
  },
  reviewOne: {
    it: "Ecco la proposta. Potrai modificarla a mano o con Zefiro.",
    en: "Here's the itinerary idea. You can edit it by hand or with Zefiro.",
  },
  clientOptional: { it: "Cliente (opzionale)", en: "Client (optional)" },
  departureOptional: { it: "Data di partenza (opzionale)", en: "Departure date (optional)" },
  datesAutoLater: {
    it: "Le date degli altri giorni si calcolano da sole. Puoi anche impostarla dopo.",
    en: "The other days' dates are worked out automatically. You can also set it later.",
  },
  otherDestination: { it: "Altra destinazione", en: "Another destination" },
  startOver: { it: "Ricomincia", en: "Start over" },
  stillWriting: { it: "Zefiro sta ancora scrivendo…", en: "Zefiro is still writing…" },
  saving: { it: "Salvo…", en: "Saving…" },
  useN: { it: "Usa {n} proposte", en: "Use {n} itinerary ideas" },
  useThis: { it: "Usa questa proposta", en: "Use this itinerary idea" },
  createWithVariants: { it: "Crea il viaggio con {n} varianti", en: "Create the trip with {n} variants" },
  createTheTrip: { it: "Crea il viaggio", en: "Create the trip" },
  yourItinerary: { it: "Vostro itinerario", en: "Your itinerary" },
  writingItinerary: { it: "Scrivo l'itinerario…", en: "Writing the itinerary…" },
  retry: { it: "Riprova", en: "Try again" },
  readyDays: { it: "Pronta · {n} giorni", en: "Ready · {n} days" },
  seeDays: { it: "(vedi i giorni)", en: "(see the days)" },
  dayN: { it: "Giorno {n}", en: "Day {n}" },
  browseHint: {
    it: "Scegli il paese o la regione italiana: vedrai gli itinerari pronti, con il programma giorno per giorno. Gratis, senza AI.",
    en: "Choose the country or Italian region: you'll see the ready-made itineraries, with a day-by-day programme. Free, no AI.",
  },
  browsePh: { it: "Es. Giordania, Toscana, Petra, Bora Bora…", en: "E.g. Jordan, Tuscany, Petra, Bora Bora…" },
  searching: { it: "Cerco…", en: "Searching…" },
  search: { it: "Cerca", en: "Search" },
  italy: { it: "(Italia)", en: "(Italy)" },
  whereYours: { it: "Dove avete già vostri itinerari", en: "Where you already have your own itineraries" },
  searchingIdeas: { it: "Cerco le proposte…", en: "Looking for itinerary ideas…" },
  generateAi: { it: "Genera con Zefiro (AI)", en: "Generate with Zefiro (AI)" },
});
