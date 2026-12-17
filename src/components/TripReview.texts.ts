import { defineTexts } from "@/lib/i18n/texts";

// Testi di «Controlla il viaggio» (TripReview). Inglese: docs/i18n/GLOSSARIO-EN.md
export const REVIEW_TEXTS = defineTexts({
  cat_errore: { it: "Errore", en: "Error" },
  cat_logistica: { it: "Logistica", en: "Logistics" },
  cat_orari: { it: "Orari", en: "Timings" },
  cat_ritmo: { it: "Ritmo", en: "Pace" },
  cat_completezza: { it: "Completezza", en: "Completeness" },
  cat_esperienza: { it: "Esperienza", en: "Experience" },
  cat_stile: { it: "Stile", en: "Style" },
  pri_alta: { it: "Da sistemare", en: "To fix" },
  pri_media: { it: "Consigliato", en: "Recommended" },
  pri_bassa: { it: "Facoltativo", en: "Optional" },
  connectionLost: { it: "Connessione interrotta. Riprova.", en: "Connection lost. Please try again." },
  title: { it: "I suggerimenti di {name}", en: "{name}'s suggestions" },
  introA: {
    it: "{name} rilegge l'itinerario e propone correzioni e miglioramenti: orari che non tornano, tappe troppo ravvicinate, giorni troppo pieni o vuoti, descrizioni mancanti, idee per migliorare l'esperienza.",
    en: "{name} reads through the itinerary and suggests fixes and improvements: timings that don't add up, stops too close together, days that are too full or too empty, missing descriptions, ideas to improve the experience.",
  },
  introB1: { it: "Prima potrebbe farti ", en: "First it may ask you " },
  introB2: { it: "qualche domanda", en: "a few questions" },
  introB3: {
    it: " per capire meglio il contesto (chi viaggia, ritmo, budget). Puoi rispondere o saltarle. ",
    en: " to understand the context better (who's travelling, pace, budget). You can answer or skip them. ",
  },
  introB4: { it: "Non modifica nulla", en: "It doesn't change anything" },
  introB5: { it: ": sono proposte, decidi tu.", en: ": they're suggestions, and you decide." },
  autoChecksTitle: { it: "Controlli automatici (gratis, senza AI):", en: "Automatic checks (free, no AI):" },
  cancel: { it: "Annulla", en: "Cancel" },
  analyse: { it: "Analizza il viaggio", en: "Analyse the trip" },
  rereading: { it: "{name} sta rileggendo il viaggio…", en: "{name} is reading through the trip…" },
  preparing: { it: "{name} sta preparando i suggerimenti…", en: "{name} is preparing the suggestions…" },
  waitHint: { it: "Può richiedere qualche decina di secondi.", en: "This can take a few tens of seconds." },
  questionsIntro: {
    it: "Per consigliarti meglio, qualche domanda. Rispondi a quelle che vuoi, anche in poche parole.",
    en: "A few questions so I can advise you better. Answer the ones you like, even in just a few words.",
  },
  skip: { it: "Salta le domande", en: "Skip the questions" },
  getSuggestions: { it: "Ottieni i suggerimenti", en: "Get suggestions" },
  noSuggestions: { it: "Nessun suggerimento: l'itinerario mi sembra a posto così.", en: "No suggestions: the itinerary looks fine to me as it is." },
  dayN: { it: "Giorno {n}", en: "Day {n}" },
  disclaimer: {
    it: "Sono proposte di {name}, non verificate: controllale prima di applicarle. Dopo aver fatto modifiche puoi rianalizzare il viaggio.",
    en: "These are {name}'s suggestions and haven't been checked: review them before applying them. Once you've made changes, you can analyse the trip again.",
  },
  reanalyse: { it: "Rianalizza", en: "Analyse again" },
  close: { it: "Chiudi", en: "Close" },
});
