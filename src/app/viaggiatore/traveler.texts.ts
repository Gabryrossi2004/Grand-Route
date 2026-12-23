import { defineTexts } from "@/lib/i18n/texts";

// Testi delle pagine dei viaggiatori disegnate dal server (i componenti interattivi hanno il loro file accanto).
export const TRAVELER_TEXTS = defineTexts({
  // Titoli delle schede del browser
  metaArea: { it: "Area viaggiatori", en: "Travellers’ area" },
  metaNew: { it: "Nuovo viaggio", en: "New trip" },
  metaShare: { it: "Condividi", en: "Share" },
  metaAgency: { it: "Agenzia di viaggio", en: "Travel agency" },
  metaAskAgency: { it: "Fallo preparare da un'agenzia", en: "Have an agency plan it" },

  // Menu
  navTrips: { it: "Viaggi", en: "Trips" },
  navAgencies: { it: "Agenzie", en: "Agencies" },
  navGlobe: { it: "Mappamondo", en: "Globe" },
  navNew: { it: "Nuovo", en: "New" },
  navAccount: { it: "Account", en: "Account" },
  logout: { it: "Esci", en: "Log out" },
  security: { it: "Sicurezza dell'account: verifica in due passaggi", en: "Account security: two-step verification" },

  // Pagina iniziale
  hello: { it: "Ciao {name}!", en: "Hi {name}!" },
  yourTrips: { it: "I tuoi viaggi", en: "Your trips" },
  whereTo: { it: "Dove andiamo?", en: "Where shall we go?" },
  newTrip: { it: "Nuovo viaggio", en: "New trip" },
  reviewSteps: { it: "Rivedi i primi passi con Zefiro", en: "Go over the first steps with Zefiro again" },
  firstTrip: { it: "Il tuo primo viaggio", en: "Your first trip" },
  firstTripText: {
    it: "Scegli un itinerario pronto per il paese che ti piace, oppure racconta a Zefiro cosa vuoi fare: poi lo modifichi come vuoi.",
    en: "Choose a ready-made itinerary for the country you like, or tell Zefiro what you’d love to do. You can then change it however you want.",
  },
  createFirst: { it: "Crea il primo viaggio", en: "Create your first trip" },
  datesTbd: { it: "Date da decidere", en: "Dates to be decided" },
  adventure: { it: "Pronto per la tua prossima avventura?", en: "Ready for your next adventure?" },
  adventureText: {
    it: "Scopri le agenzie di Grand Route, sfoglia foto e specialità e chiedi un preventivo: un esperto disegna il viaggio su misura per te e resta al tuo fianco anche mentre sei via →",
    en: "Discover the agencies on Grand Route, browse their photos and specialities and ask for a quote: an expert designs a trip around you and stays by your side while you’re away →",
  },
  allowance: {
    it: "Zefiro, questo mese: <b>{left}</b> itinerari con l'AI su {total}. Le proposte pronte sono sempre gratis. Con un'agenzia non ci sono limiti.",
    en: "Zefiro this month: <b>{left}</b> of {total} AI itineraries left. Ready-made ideas are always free. With an agency there are no limits.",
  },

  // Intestazione del viaggio
  tabItinerary: { it: "Itinerario", en: "Itinerary" },
  tabPacking: { it: "Valigia", en: "Packing" },
  tabExpenses: { it: "Spese", en: "Expenses" },
  tabShare: { it: "Condividi", en: "Share" },
  tabAgency: { it: "Agenzia", en: "Agency" },
  tripSections: { it: "Sezioni del viaggio", en: "Trip sections" },
  myTrips: { it: "I miei viaggi", en: "My trips" },
  setDates: { it: "Date da decidere: impostale nella barra dei giorni", en: "Dates to be decided: set them in the days bar" },

  // Itinerario
  loadFail: { it: "Non sono riuscito a caricare l'itinerario. Ricarica la pagina.", en: "I couldn’t load the itinerary. Please reload the page." },
  itineraryHint: { it: "Giorno per giorno: aggiungi, sposta e cambia le attività come vuoi.", en: "Day by day: add, move and change activities however you like." },
  agencyBanner: { it: "Vuoi che sia un'agenzia a prenotare e seguirti?", en: "Would you like an agency to book it and look after you?" },
  agencyBannerText: {
    it: "Fallo preparare da un'agenzia: le mandi questo itinerario e ti risponde →",
    en: "Have an agency plan it: send them this itinerary and they’ll get back to you →",
  },
  diaryBanner: { it: "Diario e foto", en: "Diary and photos" },
  diaryBannerText: { it: "di questo viaggio: aprili dal mappamondo, toccando il paese o il luogo →", en: "from this trip: open them from the globe by tapping the country or place →" },

  // Mappamondo
  globeTitle: { it: "Il tuo mappamondo", en: "Your globe" },
  globeIntro: {
    it: "I paesi dei tuoi viaggi diventano d'oro e una linea segue il percorso. Tocca un paese o un luogo: si apre la bacheca dei ricordi, con le tue foto e il tuo diario di viaggio. Foto e note sono private.",
    en: "The countries you travel to turn gold and a line follows your route. Tap a country or a place to open your memories board, with your photos and travel diary. Photos and notes are private.",
  },
  globeEmpty: {
    it: "Qui comparirà il mappamondo non appena un tuo viaggio avrà delle località (per esempio dalle proposte pronte).",
    en: "Your globe will appear here as soon as one of your trips has some places in it (from a ready-made idea, for example).",
  },
  createTrip: { it: "Crea un viaggio", en: "Create a trip" },

  // Account
  accountTitle: { it: "Il mio account", en: "My account" },
  notifications: { it: "Notifiche", en: "Notifications" },
  notificationsHint: { it: "Ricevi un avviso sul telefono per i tuoi viaggi e per i messaggi delle agenzie.", en: "Get an alert on your phone about your trips and messages from agencies." },
  securityTitle: { it: "Sicurezza e accesso", en: "Security and login" },
  securityHint: { it: "Verifica in due passaggi con un'app di autenticazione.", en: "Two-step verification with an authenticator app." },
  deleteTitle: { it: "Elimina l'account", en: "Delete account" },
  deleteHint: { it: "Cancella il tuo accesso, i tuoi viaggi e i tuoi dati, quando vuoi.", en: "Delete your login, your trips and your data whenever you want." },

  // Agenzie
  agenciesTitle: { it: "Agenzie di viaggio", en: "Travel agencies" },
  agenciesIntro: {
    it: "Hai in mente un paese? Un'agenzia ti prepara il viaggio su misura, prenota voli e hotel e ti segue mentre sei via, con le tutele del pacchetto turistico. Scrivile anche se non hai ancora un itinerario.",
    en: "Got a country in mind? An agency plans a tailor-made trip, books flights and hotels and looks after you while you’re away, with package travel protection. You can write to them even if you don’t have an itinerary yet.",
  },
  country: { it: "Paese", en: "Country" },
  allCountries: { it: "Tutti i paesi", en: "All countries" },
  city: { it: "Città", en: "City" },
  cityPh: { it: "Città dell'agenzia (facoltativa)", en: "Agency’s city (optional)" },
  search: { it: "Cerca", en: "Search" },
  showcaseNotReady: {
    it: "Per usare la vetrina serve l'aggiornamento del database (migrazione 0093, Supabase → SQL Editor).",
    en: "The showcase needs the database update (migration 0093, Supabase → SQL Editor).",
  },
  agenciesSoon: { it: "Le agenzie stanno arrivando: riprova tra qualche giorno.", en: "Agencies are on their way: try again in a few days." },
  noCity: {
    it: "Nessuna agenzia in questa città: prova a togliere la città o a cercarne una vicina.",
    en: "No agencies in this city: try removing the city or searching for one nearby.",
  },
  specialistsFirst: { it: "Prima le agenzie specializzate in <b>{country}</b>.", en: "Agencies specialising in <b>{country}</b> come first." },
  orderNote: {
    it: "L'ordine delle agenzie cambia ogni giorno, per essere giusti con tutte. Prima compaiono le specialiste del paese che cerchi.",
    en: "The order of the agencies changes every day, to be fair to everyone. Specialists in the country you’re looking for appear first.",
  },
  allAgencies: { it: "Tutte le agenzie", en: "All agencies" },
  requestsToAgency: { it: "Le tue richieste a questa agenzia", en: "Your requests to this agency" },
  askQuote: { it: "Chiedi un preventivo", en: "Ask for a quote" },
  askQuoteText: {
    it: "Raccontale il viaggio che hai in mente: ti risponde al contatto che indichi. Non serve aver già preparato un itinerario.",
    en: "Tell them about the trip you have in mind: they’ll reply to the contact details you give. You don’t need to have an itinerary ready.",
  },
});
