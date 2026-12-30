// Controlli sulle email scritte da Zefiro senza AI (src/lib/zefiroMail.ts). Uso: npx tsx scripts/check-mail.ts
import { parseCommand } from "../src/lib/zefiroCommand";
import { addresses, mailText, mailtoHref, parseMail } from "../src/lib/zefiroMail";

let done = 0, bad = 0;
const check = (name: string, got: unknown, want: unknown) => {
  done++;
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  bad++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};
const A = "esempio@esempio.it";
// frase, destinatario, oggetto, messaggio
const said: [string, string, string, string][] = [
  [`invia una mail a "${A}" chiedendo quando verranno inviati i cataloghi invernali`, A, "Cataloghi invernali", "vorrei sapere quando verranno inviati i cataloghi invernali."],
  [`Zefiro, puoi inviare una email a ${A}, chiedendogli se è possibile avere il listino 2027?`, A, "Listino 2027", "vorrei sapere se è possibile avere il listino 2027."],
  [`manda un'email a ${A} chiedendo di confermare la prenotazione del 3 marzo per Rossi`, A, "Prenotazione del 3 marzo", "chiedo cortesemente di confermare la prenotazione del 3 marzo per Rossi."],
  [`scrivi una mail a ${A} per chiedere un preventivo per 4 persone a Kyoto`, A, "Preventivo", "vorrei chiedere un preventivo per 4 persone a Kyoto."],
  [`scrivi a ${A} chiedendo informazioni su tour in Perù`, A, "Informazioni su tour in Perù", "vorrei ricevere informazioni su tour in Perù."],
  [`invia una mail a ${A} per sapere quanto costa il transfer da Narita`, A, "Transfer da Narita", "vorrei sapere quanto costa il transfer da Narita."],
  [`invia una mail a ${A} dicendo che l'ufficio sarà chiuso venerdì`, A, "L'ufficio sarà chiuso venerdì", "comunico che l'ufficio sarà chiuso venerdì."],
  [`invia una mail a ${A} e digli di mandarmi la fattura`, A, "Fattura", "chiedo cortesemente di mandarmi la fattura."],
  [`manda una mail a ${A} per avvisarli che arriviamo alle 18`, A, "Arriviamo alle 18", "comunico che arriviamo alle 18."],
  [`invia una mail a ${A} ringraziando per la disponibilità`, A, "Grazie", "grazie per la disponibilità."],
  [`invia una mail a ${A} confermando la camera doppia dal 3 al 5 maggio`, A, "Conferma: camera doppia dal 3 al 5 maggio", "confermo la camera doppia dal 3 al 5 maggio."],
  [`invia una mail a ${A} per annullare la prenotazione 8812`, A, "Prenotazione 8812", "vorrei annullare la prenotazione 8812."],
  [`invia una mail a ${A}: Ci vediamo domani alle 10. Porto io i documenti!`, A, "Ci vediamo domani alle 10. Porto io i documenti", "Ci vediamo domani alle 10. Porto io i documenti!"],
  [`invia una mail a ${A} con oggetto "Gruppo di maggio" chiedendo se siete aperti`, A, "Gruppo di maggio", "vorrei sapere se siete aperti."],
  [`invia una mail a ${A}, oggetto: Listino, testo: mi mandate il listino?`, A, "Listino", "Mi mandate il listino?"],
  [`invia una mail a ${A} e b@c.com chiedendo quando arrivate`, `${A},b@c.com`, "Richiesta di informazioni", "vorrei sapere quando arrivate."],
  [`invia una mail a ${A}`, A, "", ""],
  [`send an email to ${A} asking when the winter catalogues will be sent`, A, "Winter catalogues", "I would like to know when the winter catalogues will be sent."],
  [`email ${A} asking them to confirm the booking for Rossi`, A, "Booking for Rossi", "Could you please confirm the booking for Rossi?"],
  [`send an email to ${A} saying that we arrive at 6 pm`, A, "We arrive at 6 pm", "I would like to let you know that we arrive at 6 pm."],
  [`send an email to ${A} thanking them for the visit`, A, "Thank you", "Thank you for the visit."],
];
for (const [text, to, subject, body] of said) {
  const m = parseMail(text);
  check(`«${text}»`, m && [m.to.join(","), m.subject, m.body], [to, subject, body]);
  check(`«${text}»: è un'email`, parseCommand(text).kind, "mail");
}
for (const [text, who, body] of [
  ["invia una mail a Mario Rossi chiedendo quando vuole partire", "Mario Rossi", "vorrei sapere quando vuole partire."],
  ["scrivi una mail all'Hotel Perla per disdire la camera", "Hotel Perla", "vorrei disdire la camera."],
  ["manda una mail alla Kyoto Transfer: arriviamo tardi", "Kyoto Transfer", "Arriviamo tardi."],
  ["send an email to Mario Rossi asking if he is happy with the hotel", "Mario Rossi", "I would like to know if he is happy with the hotel."],
  ["invia una mail a Rossi", "Rossi", ""],
]) {
  const m = parseMail(text);
  check(`«${text}»`, m && [m.who, m.body], [who, body]);
}
for (const text of ["email di Rossi", "dammi la mail di Mario Rossi", "mandami la mail di Rossi", "posta", "nuovo cliente Anna Neri anna@example.com", "word del preventivo Parigi", "come invio una mail a un cliente?", "ricordami di inviare una mail a Rossi", "scrivi a Rossi", "invia il viaggio a Rossi", "apri la posta"]) check(`«${text}» non è un'email da scrivere`, parseCommand(text).kind === "mail", false);

check("testo intero", mailText({ lang: "it", body: "vorrei sapere quando partite." }, { client: "Mario Rossi", signature: ["Anna Neri", "Viaggi Alfa", "Viaggi Alfa", ""] }), "Buongiorno Mario Rossi,\nvorrei sapere quando partite.\n\nUn cordiale saluto\nAnna Neri\nViaggi Alfa");
check("indirizzi", ["a@b.it", "a@b.it; c@d.com", "a@b.it, x", "", "a@b", "a@b.it\nBcc: x@y.it"].map(addresses), [["a@b.it"], ["a@b.it", "c@d.com"], null, null, null, null]);
check("programma di posta", mailtoHref(["a+b@c.it", "d@e.it"], "Perù & co", "Uno\nDue?"), "mailto:a%2Bb@c.it,d@e.it?subject=Per%C3%B9%20%26%20co&body=Uno%0D%0ADue%3F");
console.log(bad ? `${bad} controlli falliti su ${done}` : `Email di Zefiro: ${done} controlli superati.`);
process.exit(bad ? 1 : 0);
