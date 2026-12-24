import { defineTexts } from "@/lib/i18n/texts";

// «Il tuo prossimo viaggio» nell'area clienti: schede delle mete, esploratore, gioco e richiesta di preventivo.
export const NEXT_TRIP_TEXTS = defineTexts({
  // Foto
  close: { it: "Chiudi", en: "Close" },
  prevPhoto: { it: "Foto precedente", en: "Previous photo" },
  nextPhoto: { it: "Foto successiva", en: "Next photo" },
  credit: { it: "Foto: {credit} · Wikimedia Commons", en: "Photo: {credit} · Wikimedia Commons" },
  zoom: { it: "Guarda la foto a tutto schermo", en: "View the photo full screen" },
  tapToZoom: { it: " · tocca la foto per ingrandirla", en: " · tap the photo to enlarge it" },

  // Scheda di una meta
  dreamed: { it: "Nei tuoi sogni", en: "On your dream list" },
  dream: { it: "Lo sogno", en: "I dream of this" },
  inspired: { it: "Ispirata al tuo viaggio: {country}", en: "Inspired by your trip: {country}" },
  didYouKnow: { it: "Lo sapevi?", en: "Did you know?" },
  atTable: { it: "A tavola", en: "On the table" },
  anotherFact: { it: "Un'altra curiosità", en: "Another fun fact" },
  toDo: { it: "Da vivere", en: "Experiences" },
  whenToGo: { it: "Quando andare", en: "When to go" },
  flight: { it: "Volo dall'Italia", en: "Flight from Italy" },
  starter: { it: "Un itinerario per iniziare", en: "An itinerary to start from" },
  days: { it: "{n} giorni", en: "{n} days" },
  seasonNow: { it: "Stagione perfetta adesso", en: "Perfect season right now" },
  seasonFrom: { it: "Il meglio da {month}", en: "Best from {month}" },

  // Gioco
  game: { it: "Gioco", en: "Game" },
  guess: { it: "Indovina la meta", en: "Guess the destination" },
  streak: { it: "serie {n}", en: "streak {n}" },
  best: { it: "Record {n}", en: "Best {n}" },
  gameIntro: {
    it: "Ti mostriamo una foto: riconosci il paese? Ogni risposta svela una curiosità.",
    en: "We show you a photo: do you recognise the country? Every answer reveals a fun fact.",
  },
  play: { it: "Gioca", en: "Play" },
  right: { it: "Esatto! 🎉", en: "Correct! 🎉" },
  wrong: { it: "Era {name}!", en: "It was {name}!" },
  nextRound: { it: "Prossima foto", en: "Next photo" },
  discover: { it: "Scopri {name}", en: "Discover {name}" },

  // Sezione
  ideas: { it: "Idee per te", en: "Ideas for you" },
  title: { it: "Il tuo prossimo viaggio", en: "Your next trip" },
  introVisited: {
    it: "Scelto in base ai paesi che hai già visitato. La tua agenzia lo prepara su misura per te.",
    en: "Chosen from the countries you have already visited. Your agency will tailor it to you.",
  },
  introNew: {
    it: "Qualche idea per la prossima partenza. La tua agenzia lo prepara su misura per te.",
    en: "A few ideas for your next departure. Your agency will tailor it to you.",
  },
  explore: { it: "Esplora il mondo", en: "Explore the world" },
  whatTrip: { it: "Che viaggio sogni?", en: "What trip are you dreaming of?" },
  surprise: { it: "Sorprendimi", en: "Surprise me" },
  explored: { it: "Hai scoperto <b>{n}</b> mete su {total}", en: "You've discovered <b>{n}</b> of {total} destinations" },
  globetrotter: { it: "Giramondo! 🌍", en: "Globetrotter! 🌍" },
  all: { it: "Tutte", en: "All" },
  perfectNow: { it: "☀️ Perfette adesso", en: "☀️ Perfect right now" },
  seen: { it: "Scoperta", en: "Discovered" },
  removeDream: { it: "Togli dai sogni", en: "Remove from your dream list" },
  addDream: { it: "Aggiungi ai sogni", en: "Add to your dream list" },
  noResults: { it: "Nessuna meta con questo filtro: prova un'altra atmosfera.", en: "No destinations with this filter: try another mood." },
  showMore: { it: "Mostrane altre ({n})", en: "Show more ({n})" },
  dreams: { it: "I tuoi sogni di viaggio", en: "Your dream trips" },
  remove: { it: "Togli {name}", en: "Remove {name}" },
  dreamsNote: {
    it: "I sogni restano solo per te: non li vede nessuno. Quando hai una data e un'idea di spesa, apri la meta e chiedi un preventivo.",
    en: "Your dream list is just for you: nobody else sees it. When you have a date and a budget in mind, open the destination and ask for a quote.",
  },
  back: { it: "Torna alle mete", en: "Back to destinations" },

  // Atmosfere
  mare: { it: "Mare e isole", en: "Sea and islands" },
  natura: { it: "Natura", en: "Nature" },
  cultura: { it: "Arte e storia", en: "Art and history" },
  avventura: { it: "Avventura", en: "Adventure" },
  citta: { it: "Città", en: "Cities" },
  safari: { it: "Animali e safari", en: "Wildlife and safaris" },
  nord: { it: "Neve e aurore", en: "Snow and northern lights" },
});

export const REQUEST_QUOTE_TEXTS = defineTexts({
  go: { it: "Voglio partire!", en: "I want to go!" },
  ask: { it: "Chiedi un preventivo", en: "Ask for a quote" },
  intro: { it: "Tre informazioni, così la tua agenzia ti prepara una proposta che ha senso.", en: "Three details, so your agency can prepare a proposal that makes sense." },
  when: { it: "Quando vorresti partire?", en: "When would you like to leave?" },
  choose: { it: "Scegli…", en: "Choose…" },
  when3: { it: "Entro 3 mesi", en: "Within 3 months" },
  when6: { it: "Tra 3 e 6 mesi", en: "In 3 to 6 months" },
  when12: { it: "Tra 6 e 12 mesi", en: "In 6 to 12 months" },
  whenLater: { it: "Più avanti / non lo so ancora", en: "Later / I don't know yet" },
  noRush: {
    it: "Nessuna fretta: tieni la meta tra i tuoi sogni (il cuore) e torna qui quando hai un periodo in mente.",
    en: "No rush: keep the destination on your dream list (the heart) and come back when you have a period in mind.",
  },
  people: { it: "In quanti siete?", en: "How many of you are there?" },
  budget: { it: "Spesa indicativa a persona", en: "Approximate budget per person" },
  budget1: { it: "fino a 1.500 €", en: "up to €1,500" },
  budget2: { it: "1.500 – 3.000 €", en: "€1,500 – €3,000" },
  budget3: { it: "3.000 – 5.000 €", en: "€3,000 – €5,000" },
  budget4: { it: "oltre 5.000 €", en: "over €5,000" },
  other: { it: "Altro da dire (facoltativo)", en: "Anything else to add (optional)" },
  sent: { it: "Richiesta inviata: la tua agenzia ti contatterà presto.", en: "Request sent: your agency will contact you soon." },
  error: { it: "Errore", en: "Something went wrong" },
  sending: { it: "Invio…", en: "Sending…" },
  send: { it: "Invia la richiesta", en: "Send the request" },
});
