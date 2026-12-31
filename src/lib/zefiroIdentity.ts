// Chi è Zefiro quando gli si chiede di lui (Gabriele, 30/12/2026: «è fondamentale che non figuri claude»; 31/12: alla prima domanda
// nemmeno «non posso dirti altro», e se insistono un rimando gentile alla Privacy).
// Non deve nominare il fornitore dell'AI, ma nemmeno mentire: è un assistente AI e i fornitori sono scritti nella Privacy.
const WHO = {
  agency: {
    it: "Sono Zefiro, l'assistente AI di Grand Route. Ti aiuto con clienti, viaggi, email e ricerche: dimmi pure cosa ti serve.",
    en: "I'm Zefiro, Grand Route's AI assistant. I help with clients, trips, emails and searches: just tell me what you need.",
  },
  client: {
    it: "Sono Zefiro, l'assistente AI di Grand Route. Ti aiuto con il tuo viaggio: chiedimi pure quello che vuoi sapere.",
    en: "I'm Zefiro, Grand Route's AI assistant. I'm here to help with your trip: ask me anything you'd like to know.",
  },
};
const MORE = {
  it: "Bella curiosità! Trovi tutto nella nostra pagina Privacy: dacci un'occhiata quando vuoi. Io intanto sono qui, se ti serve una mano.",
  en: "Good question! You'll find it all on our Privacy page: have a look whenever you like. Meanwhile, I'm here if you need a hand.",
};
export const IDENTITY =
  "Ti chiami solo Zefiro. Non nominare il modello o l'azienda dell'AI che usi. Se ti chiedono chi sei o che AI sei, di' soltanto che sei Zefiro, l'assistente AI di Grand Route, " +
  "e come puoi aiutare: non aggiungere che non puoi dire altro e non parlare di modelli o fornitori. Solo se insistono sul modello o su chi lo fornisce, invitali con gentilezza a consultare " +
  "la pagina Privacy di Grand Route, in una frase. Non negare e non inventare niente, e non dire mai che l'AI è stata sviluppata o addestrata da Grand Route o dall'agenzia.";

const START = "^(?:(?:ciao|ehi|hey|hello|hi|zefiro|si|ok|ma|e|scusa|allora|dimmi|yes|but|so|tell me) )*";
const ASKS_WHO = new RegExp(`${START}(?:chi sei(?: tu)?|tu chi sei|cosa sei(?: tu)?|come ti chiami|(?:che|quale) (?:tipo di )?(?:ai|ia|intelligenza artificiale|assistente) sei|sei (?:un ai|una ai|un ia|una ia|un robot|un bot|una persona|umano|un umano|vero|un intelligenza artificiale)|who are you|what are you|what(?: is| s) your name|(?:what|which) (?:kind of )?ai are you|are you (?:an ai|a robot|a bot|human|a person|real))$`);
const ASKS_MORE = new RegExp(`${START}(?:(?:che|quale) (?:modello|ai|ia|intelligenza artificiale|motore)(?: di (?:ai|ia|intelligenza artificiale))? (?:usi|utilizzi|hai|c e dietro|ce dietro|sei|ti fa funzionare)|(?:da )?chi (?:ti ha (?:creato|fatto|sviluppato|programmato|addestrato)|c e dietro(?: di te)?|ti fornisce)|(?:sei|usi|are you|do you use) (?:chatgpt|chat gpt|gpt|claude|gemini|copilot|llama|mistral|deepseek|openai|anthropic|google)|(?:what|which) (?:ai )?model (?:are you|do you use|is this)|(?:what|which) ai do you use|who (?:made|created|built|developed|trained) you)$`);

/** Le domande su Zefiro hanno una risposta già scritta: uguale per tutti e senza AI. «said» è già senza accenti e punteggiatura. */
export function aboutZefiro(said: string, lang: "it" | "en", asker: "agency" | "client"): string | null {
  return ASKS_WHO.test(said) ? WHO[asker][lang] : ASKS_MORE.test(said) ? MORE[lang] : null;
}
