// Le frasi di benvenuto di Zefiro. In un file a parte perché le scelgono anche le pagine disegnate dal server
// (una funzione dentro un componente «use client» da lì non si può chiamare: la pagina si romperebbe).
export type WelcomeLabels = {
  hello: string; // saluto (già con il nome)
  intro: string; // «Sono Zefiro…»
  explain: string; // spiega il pulsante
  cta: string; // testo del pulsante
  listDone: string; // dopo il clic sul pulsante
  listAgain: string; // lista riaperta dal menu
  skip: string;
  close: string;
};

export const defaultWelcomeLabels = (name?: string): WelcomeLabels => ({
  hello: name ? `Ciao ${name}!` : "Ciao!",
  intro: "Sono Zefiro, il tuo assistente di viaggio.",
  explain: "Premi il pulsante: ti faccio vedere i primi passi uno alla volta, e li spunto io appena li hai fatti.",
  cta: "Per iniziare",
  listDone: "Da qui si parte. Tocca un passo e ti porto nel posto giusto.",
  listAgain: "Ecco i tuoi primi passi. Tocca un passo per andarci.",
  skip: "Più tardi",
  close: "Chiudi",
});

export const englishWelcomeLabels = (name?: string): WelcomeLabels => ({
  hello: name ? `Hi ${name}!` : "Hi!",
  intro: "I’m Zefiro, your assistant.",
  explain: "Press the button: I’ll show you the first steps one at a time, and tick them off as soon as you’ve done them.",
  cta: "Get started",
  listDone: "This is where you start. Tap a step and I’ll take you to the right place.",
  listAgain: "Here are your first steps. Tap one to go there.",
  skip: "Later",
  close: "Close",
});
