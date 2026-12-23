import { defineTexts } from "@/lib/i18n/texts";

// Testi dell'elenco dei viaggi (pagina Viaggi, TripsList, TripCard). Inglese: docs/i18n/GLOSSARIO-EN.md
export const TRIPS_TEXTS = defineTexts({
  title: { it: "Viaggi", en: "Trips" },
  newTrip: { it: "+ Nuovo viaggio", en: "+ New trip" },
  all: { it: "Tutti", en: "All" },
  published: { it: "Pubblicati", en: "Published" },
  drafts: { it: "Bozze", en: "Drafts" },
  search: { it: "Cerca per titolo, destinazione o codice…", en: "Search by title, destination or code…" },
  mine: { it: "I miei viaggi", en: "My trips" },
  empty: {
    it: "Nessun viaggio ancora. Puoi cominciare da zero oppure incollare il testo di un itinerario che hai già.",
    en: "No trips yet. You can start from scratch or paste in the text of an itinerary you already have.",
  },
  createFirst: { it: "Crea il primo viaggio", en: "Create your first trip" },
  noneMine: {
    it: "Nessun viaggio assegnato a te: chiedi al titolare o assegnatelo dalla pagina del viaggio.",
    en: "No trips assigned to you: ask the owner, or assign one to yourself from the trip page.",
  },
  showMore: { it: "Mostra altri viaggi ({n})", en: "Show more trips ({n})" },
  noMatch: { it: "Nessun viaggio corrisponde alla ricerca.", en: "No trips match your search." },
  // TripCard
  datesTbc: { it: "Date da definire", en: "Dates to be confirmed" },
  day_one: { it: "{n} giorno", en: "{n} day" },
  day_other: { it: "{n} giorni", en: "{n} days" },
  publishedOne: { it: "Pubblicato", en: "Published" },
  followedBy: { it: "Lo segue: {name}", en: "Handled by: {name}" },
  variants: { it: "{n} varianti", en: "{n} variants" },
  deleteTrip: { it: "Elimina viaggio", en: "Delete trip" },
  deleteTitle: { it: "Eliminare questo viaggio?", en: "Delete this trip?" },
  deleteA: { it: "Stai per eliminare definitivamente ", en: "You're about to permanently delete " },
  deleteB: {
    it: ", con tutto l'itinerario, i documenti e le foto collegate. Questa azione non si può annullare.",
    en: ", including the whole itinerary and all linked documents and photos. This can't be undone.",
  },
  cancel: { it: "Annulla", en: "Cancel" },
  deleting: { it: "Eliminazione…", en: "Deleting…" },
  confirmDelete: { it: "Sì, elimina definitivamente", en: "Yes, delete permanently" },
});
