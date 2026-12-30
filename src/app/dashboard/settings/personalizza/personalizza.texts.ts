import { defineTexts } from "@/lib/i18n/texts";

// Pagina «Colori e il tuo gestionale» (voce del menu Account)
export const LOOK_TEXTS = defineTexts({
  title: { it: "Colori e il tuo gestionale", en: "Colours and your workspace" },
  intro: {
    it: "I colori dell'agenzia valgono per tutto il team; il resto è solo per te e non cambia nulla per i colleghi.",
    en: "The agency colours apply to the whole team; everything else is just for you and changes nothing for your colleagues.",
  },
  settings: { it: "Impostazioni", en: "Settings" },
  learnTitle: { it: "Zefiro impara da te", en: "Zefiro learns from you" },
  learnIntro: {
    it: "Zefiro ricorda il tuo modo di chiedere le cose, senza usare l'AI. Vale solo per te: i colleghi non lo vedono. Non salva mai nomi, numeri o indirizzi email.",
    en: "Zefiro remembers how you ask for things, without using AI. It’s just for you: your colleagues can’t see it. It never saves names, numbers or email addresses.",
  },
  learnOn: { it: "Zefiro può imparare da me", en: "Zefiro can learn from me" },
  learnOffNote: { it: "Spento: non impara niente di nuovo e non usa quello che ha già imparato.", en: "Off: it learns nothing new and doesn’t use what it has already learned." },
  shareOn: { it: "Aiuta Zefiro a imparare più in fretta", en: "Help Zefiro learn faster" },
  shareNote: {
    it: "Più persone partecipano, prima Zefiro migliora, anche per te. Le frasi che non capisce arrivano a Grand Route con le sole parole comuni: niente nomi, numeri o email, e non si sa chi le ha scritte.",
    en: "The more people take part, the sooner Zefiro improves, for you too. Sentences it doesn’t understand reach Grand Route with common words only: no names, numbers or emails, and nobody can tell who wrote them.",
  },
  learnWhat: { it: "Cosa ha imparato", en: "What it has learned" },
  learnNone: { it: "Ancora niente. Quando non capisce una frase e la riscrivi in un altro modo, ti chiede se deve ricordarla.", en: "Nothing yet. When it doesn’t understand a sentence and you write it another way, it asks whether to remember it." },
  learnPhrases: { it: "Le tue frasi", en: "Your sentences" },
  learnHabits: { it: "Cosa chiedi spesso", en: "What you often ask" },
  learnMail: { it: "Le tue email", en: "Your emails" },
  learnPhrase: { it: "«{say}» vuol dire «{means}»", en: "“{say}” means “{means}”" },
  learnTimesOne: { it: "una volta", en: "once" },
  learnTimes: { it: "{n} volte", en: "{n} times" },
  mailHello: { it: "Saluto", en: "Greeting" },
  mailBye: { it: "Chiusura", en: "Closing" },
  inEnglish: { it: "in inglese", en: "in English" },
  forget: { it: "Dimentica", en: "Forget" },
  forgetThis: { it: "Dimentica: {what}", en: "Forget: {what}" },
  forgetAll: { it: "Dimentica tutto", en: "Forget everything" },
  forgetSure: { it: "Sicuro? Zefiro ricomincia da capo.", en: "Are you sure? Zefiro will start again from scratch." },
  cancel: { it: "Annulla", en: "Cancel" },
  saveFailed: { it: "Non è stato possibile salvare. Riprova tra poco.", en: "We couldn’t save that. Please try again shortly." },
});
