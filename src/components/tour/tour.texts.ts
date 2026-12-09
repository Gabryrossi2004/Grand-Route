import { defineTexts } from "@/lib/i18n/texts";

// Pulsanti e scritte del giro guidato di Zefiro (i testi delle tappe sono in lib/tour.ts e lib/tour.en.ts)
export const TOUR_TEXTS = defineTexts({
  goingThere: { it: "Ti porto nella pagina giusta…", en: "Taking you to the right page…" },
  dialog: { it: "Giro guidato di Zefiro", en: "Zefiro’s guided tour" },
  dragBubble: { it: "Trascina per spostare il fumetto", en: "Drag to move the speech bubble" },
  skipTutorial: { it: "Salta il tutorial", en: "Skip the tutorial" },
  more: { it: "Approfondisci ({n})", en: "Tell me more ({n})" },
  ideaLabel: { it: "C’è qualcosa che vorresti trovare e non c’è? Dimmelo", en: "Is there something you’d like to find that isn’t here? Tell me" },
  filled: { it: "Compilato", en: "Filled in" },
  fillForMe: { it: "Compila per me", en: "Fill it in for me" },
  skipStep: { it: "Salta questo passo", en: "Skip this step" },
  deleteSamples: { it: "Cancella gli esempi", en: "Delete the samples" },
  keepSamples: { it: "Tengo gli esempi", en: "Keep the samples" },
  done: { it: "Fine", en: "Done" },
  start: { it: "Iniziamo", en: "Let’s start" },
  next: { it: "Avanti", en: "Next" },
  dragMe: { it: "Trascinami dove vuoi: da questa posizione, a giro finito, resterò piccolo", en: "Drag me wherever you like: when the tour is over, I’ll stay small right here" },
});
