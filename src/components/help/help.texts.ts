import { defineTexts } from "@/lib/i18n/texts";

// «Hai un dubbio? Chiedi a Zefiro» e la pagina «Le mie domande»
export const HELP_TEXTS = defineTexts({
  openIdea: { it: "Hai un'idea o manca qualcosa?", en: "Got an idea, or is something missing?" },
  openAsk: { it: "Hai un dubbio? Chiedi a Zefiro", en: "Not sure? Ask Zefiro" },
  ideaThanks: {
    it: "Grazie! L’idea è arrivata al team di Grand Route: ci aiuta a capire cosa migliorare.",
    en: "Thank you! Your idea has reached the Grand Route team: it helps us understand what to improve.",
  },
  ideaLabel: { it: "Cosa vorresti trovare, o cosa miglioreresti?", en: "What would you like to find, or what would you improve?" },
  askLabel: { it: "Cosa vuoi sapere?", en: "What would you like to know?" },
  ideaPh: { it: "Es. mi servirebbe esportare i clienti in Excel", en: "E.g. I’d like to export my clients to Excel" },
  askPh: { it: "Es. come mando il viaggio a due clienti?", en: "E.g. how do I send the trip to two clients?" },
  sendIdea: { it: "Invia l'idea", en: "Send the idea" },
  ask: { it: "Chiedi", en: "Ask" },
  thinking: { it: "Zefiro ci pensa…", en: "Zefiro is thinking…" },
  askHint: {
    it: "Se Zefiro non lo sa, la domanda arriva al team di Grand Route e ti rispondiamo noi.",
    en: "If Zefiro doesn’t know, your question goes to the Grand Route team and we’ll answer you.",
  },
  notSure: { it: "Questa non la so con certezza: ", en: "I’m not sure about this one: " },
  forwardedA: {
    it: "ho girato la domanda al team di Grand Route. Ti risponderanno presto: trovi la risposta in",
    en: "I’ve passed your question to the Grand Route team. They’ll reply soon: you’ll find the answer in",
  },
  forwardedLink: { it: "Account → Le mie domande", en: "Account → My questions" },
  forwardedB: { it: "e ti arriva un avviso.", en: "and you’ll get an alert." },
  forwardedAUpper: {
    it: "Ho girato la domanda al team di Grand Route. Ti risponderanno presto: trovi la risposta in",
    en: "I’ve passed your question to the Grand Route team. They’ll reply soon: you’ll find the answer in",
  },
  thanks: { it: "Grazie!", en: "Thank you!" },
  helpful: { it: "Mi è stato utile", en: "That helped" },
  notEnough: { it: "Non basta: chiedi al team", en: "Not enough: ask the team" },
  again: { it: "Fai un’altra domanda", en: "Ask another question" },
  // pagina Le mie domande
  metaTitle: { it: "Le mie domande", en: "My questions" },
  account: { it: "Account", en: "Account" },
  title: { it: "Le mie domande", en: "My questions" },
  intro: {
    it: "Un dubbio su come funziona il sito? Chiedi a Zefiro. Se non lo sa, la domanda arriva al team di Grand Route e la risposta compare qui, con un avviso.",
    en: "Not sure how something works? Ask Zefiro. If it doesn’t know, your question goes to the Grand Route team and the answer appears here, with an alert.",
  },
  needsDb: {
    it: "Questa pagina ha bisogno dell’aggiornamento del database (migrazione 0081).",
    en: "This page needs the database update (migration 0081).",
  },
  st_new: { it: "Nuova risposta", en: "New answer" },
  st_team: { it: "Risposta del team", en: "Team answer" },
  st_ideaSent: { it: "Idea inviata", en: "Idea sent" },
  st_toTeam: { it: "Al team", en: "Sent to the team" },
  st_closed: { it: "Archiviata", en: "Archived" },
  st_zefiro: { it: "Ha risposto Zefiro", en: "Answered by Zefiro" },
  teamName: { it: "Il team di Grand Route", en: "The Grand Route team" },
  willReply: { it: "Il team ti risponderà presto.", en: "The team will reply soon." },
});
