import { defineTexts } from "@/lib/i18n/texts";

// Vetrina delle agenzie per i viaggiatori: schede, richiesta di preventivo e richieste mandate.
export const SHOWCASE_TEXTS = defineTexts({
  specialist: { it: "Specialista {country}", en: "{country} specialist" },
  discover: { it: "Scopri e chiedi un preventivo →", en: "Find out more and ask for a quote →" },
  directions: { it: "Come arrivare", en: "Get directions" },
  specialisesIn: { it: "Specializzata in", en: "Specialises in" },
  photos: { it: "Foto", en: "Photos" },
});

export const REQUEST_FORM_TEXTS = defineTexts({
  errTrip: { it: "Scegli il viaggio da mandare.", en: "Choose the trip to send." },
  errIdea: {
    it: "Scegli il paese e scrivi periodo, persone e budget: servono all'agenzia per prepararti una proposta.",
    en: "Choose the country and fill in when, how many people and your budget: the agency needs them to prepare a proposal.",
  },
  sent: {
    it: "Richiesta mandata a <b>{name}</b>. Ti risponderà al contatto che hai indicato. Trovi le tue richieste nella pagina «Agenzie».",
    en: "Request sent to <b>{name}</b>. They’ll reply to the contact details you gave. You’ll find your requests on the “Agencies” page.",
  },
  sentExclusive: {
    it: "Richiesta mandata a <b>{name}</b>, in esclusiva per 7 giorni. Ti risponderà al contatto che hai indicato. Trovi le tue richieste nella pagina «Agenzie».",
    en: "Request sent to <b>{name}</b>, exclusively for 7 days. They’ll reply to the contact details you gave. You’ll find your requests on the “Agencies” page.",
  },
  whatSend: { it: "Cosa mandi all'agenzia?", en: "What are you sending the agency?" },
  justIdea: { it: "Solo l'idea", en: "Just the idea" },
  justIdeaText: { it: "Il paese, quando e con chi: l'agenzia ti propone il viaggio.", en: "Where, when and who with: the agency suggests a trip." },
  myTrip: { it: "Un mio viaggio", en: "One of my trips" },
  noTrips: { it: "Non hai ancora viaggi preparati.", en: "You haven’t planned any trips yet." },
  myTripText: { it: "L'agenzia riceve una copia del tuo itinerario.", en: "The agency receives a copy of your itinerary." },
  whichTrip: { it: "Quale viaggio", en: "Which trip" },
  where: { it: "Dove vorresti andare", en: "Where would you like to go" },
  chooseCountry: { it: "Scegli il paese…", en: "Choose a country…" },
  when: { it: "Quando, per quanto", en: "When, and for how long" },
  whenPh: { it: "Es. agosto 2027, 10 giorni", en: "E.g. August 2027, 10 days" },
  people: { it: "Quante persone", en: "How many people" },
  budget: { it: "Budget indicativo", en: "Approximate budget" },
  budgetPh: { it: "Es. 3.000 € in tutto, voli compresi", en: "E.g. €3,000 in total, flights included" },
  preference: { it: "Come preferisci?", en: "Which do you prefer?" },
  onlyTo: { it: "Solo a {name}, in esclusiva", en: "Only {name}, exclusively" },
  recommended: { it: "Consigliato", en: "Recommended" },
  exclusiveText: {
    it: "L'agenzia sa di essere l'unica e si dedica al tuo viaggio. Per 7 giorni non scrivi ad altre agenzie per questa destinazione: se l'agenzia non può seguirti o cambi idea, puoi ritirare la richiesta.",
    en: "The agency knows it’s the only one and can focus on your trip. For 7 days you don’t write to other agencies about this destination: if the agency can’t help or you change your mind, you can withdraw the request.",
  },
  compare: { it: "Voglio confrontare più agenzie", en: "I want to compare several agencies" },
  compareText: {
    it: "Al massimo 3 per la stessa destinazione. Ogni agenzia vede a quante altre hai scritto, non quali.",
    en: "Up to 3 for the same destination. Each agency sees how many others you’ve written to, but not which ones.",
  },
  contact: { it: "Come ti contattano (email o telefono)", en: "How they can reach you (email or phone)" },
  message: { it: "Messaggio (facoltativo): cosa ti piacerebbe, esigenze particolari…", en: "Message (optional): what you’d love to do, any special needs…" },
  consent: {
    it: "Acconsento a mandare a {name} il mio nome, il contatto indicato e i dati del viaggio, per ricevere una proposta. L'agenzia vede anche se la richiesta è in esclusiva o a quante altre agenzie l'ho mandata (non quali). L'agenzia tratta i dati come titolare, secondo la sua informativa.",
    en: "I agree to send {name} my name, the contact details above and the trip details, so I can receive a proposal. The agency also sees whether the request is exclusive or how many other agencies I’ve sent it to (not which ones). The agency processes the data as controller, under its own privacy policy.",
  },
  consentTrip: {
    it: "Acconsento a mandare a {name} il mio nome, il contatto indicato e i dati del viaggio (con una copia dell'itinerario), per ricevere una proposta. L'agenzia vede anche se la richiesta è in esclusiva o a quante altre agenzie l'ho mandata (non quali). L'agenzia tratta i dati come titolare, secondo la sua informativa.",
    en: "I agree to send {name} my name, the contact details above and the trip details (with a copy of the itinerary), so I can receive a proposal. The agency also sees whether the request is exclusive or how many other agencies I’ve sent it to (not which ones). The agency processes the data as controller, under its own privacy policy.",
  },
  sending: { it: "Invio…", en: "Sending…" },
  sendExclusive: { it: "Manda in esclusiva", en: "Send exclusively" },
  send: { it: "Manda la richiesta", en: "Send request" },
});

export const MY_REQUESTS_TEXTS = defineTexts({
  title: { it: "Le tue richieste", en: "Your requests" },
  confirm: { it: "Ritirare la richiesta a «{name}»?", en: "Withdraw your request to “{name}”?" },
  confirmExclusive: {
    it: "Ritirare la richiesta a «{name}»? L'esclusiva finisce e potrai scrivere ad altre agenzie.",
    en: "Withdraw your request to “{name}”? Exclusivity ends and you’ll be able to write to other agencies.",
  },
  "status.nuova": { it: "Inviata, in attesa di risposta", en: "Sent, waiting for a reply" },
  "status.contattata": { it: "L'agenzia ti ha contattato", en: "The agency has contacted you" },
  "status.cliente": { it: "Sei diventato cliente", en: "You’ve become a client" },
  "status.archiviata": { it: "Chiusa dall'agenzia", en: "Closed by the agency" },
  "status.ritirata": { it: "Ritirata da te", en: "Withdrawn by you" },
  exclusiveUntil: { it: "In esclusiva fino al {date}", en: "Exclusive until {date}" },
  canWrite: { it: "Puoi scrivere ad altre agenzie per questa destinazione.", en: "You can write to other agencies about this destination." },
  withdrawing: { it: "Ritiro…", en: "Withdrawing…" },
  withdraw: { it: "Ritira", en: "Withdraw" },
});
