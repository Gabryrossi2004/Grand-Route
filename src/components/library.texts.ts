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
  // Blocchi
  search: { it: "Cerca nella libreria…", en: "Search the library…" },
  noBlocks: { it: "Non hai ancora salvato nessuna attività in libreria.", en: "You haven’t saved any activities to the library yet." },
  noResults: { it: "Nessun risultato per “{q}”.", en: "No results for “{q}”." },
  delete: { it: "Elimina", en: "Delete" },
  // Stili
  styleName: { it: "Nome dello stile *", en: "Style name *" },
  styleNamePh: { it: "Es. Famiglia con bambini", en: "E.g. Family with children" },
  styleText: { it: "Istruzioni di tono *", en: "Tone instructions *" },
  styleTextPh: { it: "Descrivi il tono/taglio che deve usare l’assistente per questo tipo di viaggio o cliente…", en: "Describe the tone and angle the assistant should use for this kind of trip or client…" },
  styleNote: {
    it: "Riguarda solo lo stile della scrittura: l’assistente continua a non inventare mai dati non presenti nella bozza.",
    en: "This only affects the writing style: the assistant still never makes up details that aren’t in the draft.",
  },
  cancel: { it: "Annulla", en: "Cancel" },
  saving: { it: "Salvataggio…", en: "Saving…" },
  creating: { it: "Creazione…", en: "Creating…" },
  saveChanges: { it: "Salva modifiche", en: "Save changes" },
  addStyle: { it: "Aggiungi stile", en: "Add style" },
  stylesIntro: {
    it: "Scegli uno di questi stili (o aggiungine uno tuo) quando chiedi un itinerario all’assistente, per guidare il tono delle descrizioni verso il tipo di viaggio o di cliente giusto.",
    en: "Choose one of these styles (or add your own) when you ask the assistant for an itinerary, to steer the tone of the descriptions towards the right kind of trip or client.",
  },
  noStyles: { it: "Nessuno stile ancora.", en: "No styles yet." },
  editStyle: { it: "Modifica stile", en: "Edit style" },
  newStyle: { it: "+ Nuovo stile", en: "+ New style" },
  // Itinerari
  itinIntro: {
    it: "I vostri itinerari, pronti da riusare: compaiono nella <b>scheda del paese</b> (o della regione italiana) dell’Atlante e in <b>«Consulta proposte»</b> di Zefiro, prima di quelli di Grand Route. Per aggiungerne uno parti da un viaggio già fatto: dal viaggio, menu «Altro» → «Salva come proposta in Libreria», oppure da qui.",
    en: "Your itineraries, ready to reuse: they appear on the <b>country page</b> (or Italian region page) in the Atlas and in Zefiro’s <b>“Browse itinerary ideas”</b>, ahead of Grand Route’s. To add one, start from a trip you’ve already built: from the trip, “More” menu → “Save to the Library as an itinerary idea”, or from here.",
  },
  addFromTrip: { it: "Aggiungi un itinerario da un viaggio", en: "Add an itinerary from a trip" },
  chooseTrip: { it: "Scegli il viaggio…", en: "Choose the trip…" },
  continue: { it: "Continua", en: "Continue" },
  noTrips: { it: "Non hai ancora viaggi con un itinerario da salvare.", en: "You don’t have any trips with an itinerary to save yet." },
  noItins: { it: "Non avete ancora salvato itinerari.", en: "You haven’t saved any itineraries yet." },
  route: { it: "Percorso", en: "Route" },
  description: { it: "Descrizione", en: "Description" },
  savingShort: { it: "Salvo…", en: "Saving…" },
  save: { it: "Salva", en: "Save" },
  days: { it: "{n} giorni", en: "{n} days" },
  seeDays: { it: "Vedi i giorni", en: "See the days" },
  dayN: { it: "Giorno {n}", en: "Day {n}" },
  creatingTrip: { it: "Creo il viaggio…", en: "Creating the trip…" },
  createTrip: { it: "Crea il viaggio", en: "Create the trip" },
  edit: { it: "Modifica", en: "Edit" },
  confirmDelete: { it: "Eliminare «{title}» dalla Libreria?", en: "Delete “{title}” from the Library?" },
});
