import { defineTexts } from "@/lib/i18n/texts";

// Testi delle pagine dell'area clienti disegnate dal server (quelli più vecchi sono nel dizionario: portal.*, account.*, details.*).
export const CLIENT_TEXTS = defineTexts({
  navGlobe: { it: "Mappamondo", en: "Globe" },
  navBenefits: { it: "Vantaggi", en: "Benefits" },
  security: { it: "Sicurezza dell'account: verifica in due passaggi", en: "Account security: two-step verification" },
  loading: { it: "Caricamento", en: "Loading" },
  metaAccount: { it: "Il mio account", en: "My account" },
  clientFallback: { it: "Il cliente", en: "The client" },
  itineraryOriginal: {
    it: "L'itinerario è nella lingua in cui l'ha scritto la tua agenzia.",
    en: "The itinerary is shown in the language your agency wrote it in. If something isn’t clear, ask them in the chat.",
  },

  // Oggi nel tuo viaggio
  today: { it: "Oggi nel tuo viaggio", en: "Today on your trip" },
  writeDiary: { it: "Scrivi il diario di oggi", en: "Write today’s diary" },
  programme: { it: "Programma", en: "Programme" },
  dealsHere: { it: "Le convenzioni della tua agenzia qui", en: "Your agency’s partner deals here" },

  // Mappamondo
  globeTitle: { it: "Il tuo mappamondo", en: "Your globe" },
  globeIntro: {
    it: "I paesi dove sei stato diventano d'oro e una linea segue il percorso dei tuoi viaggi. Trascina per girare il globo, pizzica per ingrandire, tocca un paese o un luogo qui sotto: si apre la bacheca dei ricordi, con le tue foto e il tuo diario di viaggio. In alto a sinistra scegli l'aspetto: carta d'epoca oppure mappamondo fisico.",
    en: "The countries you’ve been to turn gold, and a line follows the route of your trips. Drag to spin the globe, pinch to zoom, and tap a country or a place below to open your memory board, with your photos and your travel diary. At the top left you can choose the look: vintage map or physical globe.",
  },
  globeEmpty: {
    it: "Qui comparirà il mappamondo dei tuoi viaggi non appena la tua agenzia ne preparerà uno per te.",
    en: "The globe of your trips will appear here as soon as your agency prepares one for you.",
  },

  // Diario
  diaryTitle: { it: "Il diario di oggi", en: "Today’s diary" },
  diaryNoTrip: { it: "Il diario si apre quando la tua agenzia ti assegna un viaggio.", en: "Your diary opens when your agency assigns you a trip." },
  diaryIntro: {
    it: "Due righe e qualche foto adesso valgono tanto tra qualche anno: cosa hai visto, mangiato, chi hai incontrato. Note e foto sono private e le ritrovi nel tuo mappamondo.",
    en: "A couple of lines and a few photos now will mean a lot in a few years: what you saw, what you ate, who you met. Notes and photos are private, and you’ll find them on your globe.",
  },
  diaryNoStops: {
    it: "Il diario sarà disponibile quando la tua agenzia avrà completato le tappe del viaggio.",
    en: "Your diary will be available once your agency has completed the stops of your trip.",
  },

  // Vantaggi
  benefitsTitle: { it: "I tuoi vantaggi", en: "Your benefits" },
  benefitsIntro: { it: "Cosa hai in più viaggiando con la tua agenzia.", en: "What you gain by travelling with your agency." },
  included: { it: "Inclusi nel tuo viaggio", en: "Included with your trip" },
  incPerson: { it: "Una persona vera a cui scrivere", en: "A real person to write to" },
  incPersonText: {
    it: "Chatti con la tua agenzia prima, durante e dopo il viaggio: cambi, dubbi e imprevisti li gestisce lei.",
    en: "Chat with your agency before, during and after the trip: they take care of changes, questions and the unexpected.",
  },
  incEmergency: { it: "Numero per le emergenze", en: "Emergency number" },
  incEmergencyText: {
    it: "Durante il viaggio hai un numero dedicato da chiamare in caso di problemi, con un tocco dall'app.",
    en: "During the trip you have a dedicated number to call if there’s a problem, one tap away in the app.",
  },
  incDocs: { it: "Documenti sempre con te", en: "Your documents, always with you" },
  incDocsText: {
    it: "Biglietti, voucher e programma giorno per giorno, consultabili anche senza connessione.",
    en: "Tickets, vouchers and the day-by-day programme, available even offline.",
  },
  incAlerts: { it: "Avvisi e promemoria", en: "Alerts and reminders" },
  incAlertsText: {
    it: "Ti ricordiamo documenti, pagamenti e partenza, così non devi pensarci tu.",
    en: "We remind you about documents, payments and departure, so you don’t have to think about it.",
  },
  incGlobe: { it: "Mappamondo e diario dei ricordi", en: "Globe and memory diary" },
  incGlobeText: {
    it: "I paesi visitati diventano d'oro e raccogli foto e note di ogni luogo.",
    en: "The countries you visit turn gold, and you collect photos and notes from every place.",
  },
  incPackage: { it: "Più tutele con il pacchetto turistico", en: "More protection with a package holiday" },
  incPackageText: {
    it: "Se acquisti un pacchetto turistico, la legge ti garantisce assistenza se sei in difficoltà durante il viaggio e protezione in caso di fallimento dell'organizzatore.",
    en: "If you buy a package holiday, the law guarantees you assistance if you’re in difficulty during the trip and protection if the organiser goes bankrupt.",
  },
  loyalty: { it: "Programma fedeltà", en: "Loyalty programme" },
  loyaltyOf: { it: "Programma fedeltà di {agency}", en: "{agency} loyalty programme" },
  points: { it: "punti", en: "points" },
  level: { it: "Livello «{name}»: {perks}", en: "“{name}” level: {perks}" },
  toNext: { it: "Mancano {n} punti per «{name}»: {perks}", en: "{n} points to go to reach “{name}”: {perks}" },
  earn: {
    it: "Guadagni 1 punto ogni {n} € pagati per i tuoi viaggi, più i bonus dell'agenzia.",
    en: "You earn 1 point for every €{n} paid for your trips, plus bonuses from your agency.",
  },
  offers: { it: "Offerte riservate a te", en: "Offers just for you" },
  validUntil: { it: "Valida fino al {date}", en: "Valid until {date}" },
  claimOffer: { it: "Per richiederla scrivi alla tua agenzia dalla chat del viaggio.", en: "To claim it, write to your agency in the trip chat." },
  deals: { it: "Convenzioni nei luoghi dei tuoi viaggi", en: "Partner deals in the places you’re visiting" },
  dealsIntro: { it: "Vantaggi con i partner della tua agenzia sul posto.", en: "Perks from your agency’s local partners." },
  allTrips: { it: "Tutti i viaggi", en: "All trips" },
  refer: { it: "Presenta un amico", en: "Refer a friend" },
  referText: {
    it: "Manda il tuo link a chi vuole partire: lascia i suoi contatti e {agency} lo richiama.",
    en: "Send your link to someone who wants to travel: they leave their contact details and {agency} will call them back.",
  },
  theAgency: { it: "l'agenzia", en: "the agency" },
  referBonus: { it: "Se diventa cliente ricevi {n} punti.", en: "If they become a client, you receive {n} points." },
  myAgency: { it: "la mia agenzia", en: "my agency" },
  levels: { it: "I livelli", en: "Levels" },
  fromPoints: { it: "· da {n} punti", en: "· from {n} points" },
  bonus: { it: "Bonus e premi", en: "Bonuses and rewards" },
});

// Invito a un amico (link personale)
export const SHARE_INVITE_TEXTS = defineTexts({
  message: {
    it: "Ti consiglio {agency} per il tuo prossimo viaggio: lascia qui i tuoi contatti e ti richiamano loro.",
    en: "I recommend {agency} for your next trip: leave your contact details here and they’ll call you back.",
  },
  copied: { it: "Link copiato: incollalo su WhatsApp o dove preferisci.", en: "Link copied: paste it into WhatsApp or wherever you like." },
  invite: { it: "Invita un amico", en: "Invite a friend" },
  copy: { it: "Copia il link", en: "Copy the link" },
});

// Foto di oggi, nella pagina del diario
export const DIARY_PHOTO_TEXTS = defineTexts({
  uploading: { it: "Carico la foto {n} di {total}…", en: "Uploading photo {n} of {total}…" },
  notPhoto: { it: "Questo file non è una foto.", en: "This file isn’t a photo." },
  uploadFailed: { it: "Caricamento non riuscito. Controlla la connessione e riprova.", en: "Upload failed. Check your connection and try again." },
  unreadable: { it: "Non riesco a leggere questa foto: prova con un'altra.", en: "This photo can’t be read: try another one." },
  someFailed: { it: "{n} foto su {total} non sono state caricate.", en: "{n} of {total} photos could not be uploaded." },
  add: { it: "Aggiungi le foto di oggi", en: "Add today’s photos" },
  private: { it: "Le foto restano private e le ritrovi nella bacheca dei ricordi.", en: "Your photos stay private, and you’ll find them on your memory board." },
  privatePlace: {
    it: "Le foto restano private e le ritrovi nella bacheca dei ricordi, con «{place}» come didascalia.",
    en: "Your photos stay private, and you’ll find them on your memory board with “{place}” as the caption.",
  },
  one: { it: "1 foto aggiunta oggi", en: "1 photo added today" },
  many: { it: "{n} foto aggiunte oggi", en: "{n} photos added today" },
  alt: { it: "Foto di oggi", en: "Today’s photo" },
});
