// Controlli sulla lettura delle risposte dei fornitori (src/lib/reconfirm). Uso: npx tsx scripts/check-reconfirm.ts
import { createHmac } from "node:crypto";
import { htmlToText, isAutomatic, ownWords, readReply, sameSender } from "../src/lib/reconfirm/readReply";
import { replyAddress, tokenFrom } from "../src/lib/reconfirm/config";
import { reconfirmsFor, reconfirmState, type ReconfirmMail } from "../src/lib/reconfirm/inbox";
import { senderName } from "../src/lib/senderName";
import { verifyWebhook } from "../src/lib/reconfirm/webhook";

let bad = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) {
    bad++;
    console.log("ERRORE  " + what);
  }
};
const NAMES = ["Viaggi Alfa", "Transfer Roma"];

const SI = [
  "ok", "OK!", "Ok grazie", "Confermato", "confermato, grazie.", "Buongiorno, confermiamo. Grazie", "Tutto ok 👍", "👍", "Riconfermato!", "Va bene, grazie mille",
  "Buongiorno Viaggi Alfa,\nconfermiamo tutti i servizi.\n\nCordiali saluti\nMario Rossi\nTransfer Roma srl\nVia Appia 12, 00179 Roma\nTel. +39 06 1234567",
  "Sì, confermo tutto.\nBuona giornata", "Vi riconfermiamo i servizi come da richiesta.\nSaluti,\nAnna", "Perfetto, tutto confermato", "Confermiamo il servizio in oggetto",
  "Confirmed", "All confirmed, thank you!", "Dear all,\nwe confirm the following services.\nKind regards,\nJohn", "Hi, reconfirmed. Thanks", "Yes, confirmed.\n\nSent from my iPhone", "Hello, everything is confirmed from our side. Best regards, Tom",
  "Hola, confirmado, gracias", "Buenos días, confirmamos los servicios. Saludos", "Bonjour, nous confirmons. Merci\nCordialement\nPierre", "Guten Tag, alles bestätigt, danke.\nViele Grüße\nHans", "Bom dia, tudo confirmado, obrigado",
  "Confermato\n\nIl giorno gio 24 dic 2026 alle ore 10:12 Viaggi Alfa via Grand Route <noreply@mail.grandroute.it> ha scritto:\n> Buongiorno, non dimenticate il servizio delle 8:30",
  "Confirmed, thanks\n\nOn Thu, Dec 24, 2026 at 10:12 AM Viaggi Alfa via Grand Route\n<noreply@mail.grandroute.it> wrote:\n\nDear supplier, could you please reconfirm?",
  "Ok\n\n________________________________\nDa: Viaggi Alfa via Grand Route <noreply@mail.grandroute.it>\nInviato: giovedì 24 dicembre 2026", "Confermo\n\nDa: Viaggi Alfa via Grand Route <noreply@mail.grandroute.it>\nOggetto: Riconferma",
];
for (const t of SI) check(readReply(t, NAMES) === "confermato", `doveva essere confermato: ${JSON.stringify(t)}`);

const NO = [
  "", "Grazie", "Buongiorno", "Ricevuto", "Ok, ricevuto", "Ricevuto, vi facciamo sapere", "Non confermiamo", "Non possiamo confermare", "Confermato, ma alle 9:00", "Confermato alle 9", "Confermato per sabato", "Confermo solo il transfer",
  "Ok, ma l'autista arriva in ritardo", "Confermate voi?", "Ok?", "Confermiamo tranne il pranzo", "Confermato il transfer, il pranzo è annullato", "Tutto ok, però serve il numero del volo", "Vi confermo la ricezione della mail",
  "Vi confermo che siamo al completo", "Confermato. Potete mandarci i nomi dei passeggeri", "Confermato il primo servizio", "Domani ok", "Ok lunedì, martedì no", "Confermiamo la cancellazione", "Ok, verifico e ti dico", "Se confermate voi, ok",
  "Purtroppo l'autista è malato", "Siamo chiusi per ferie", "Confermo con un altro mezzo", "Confermato con guida francese",
  "Not confirmed", "We can't confirm", "We cannot confirm yet", "Confirmed except the lunch", "Confirmed but pick-up is earlier", "Ok, pick up at 9", "Please confirm the number of guests", "Will confirm later", "We will confirm soon", "To be confirmed", "Thanks, checking", "Confirmed for Saturday only", "Pending confirmation", "Is it confirmed?",
  "No confirmado", "Confirmado, pero a las nueve", "Nous ne pouvons pas confirmer", "Confirmé sauf le dîner", "Nicht bestätigt", "Bestätigt, aber später", "Não confirmado",
  "Confermato\n\nCordiali saluti\nMario\nPS: il transfer parte prima, il punto di incontro è cambiato", "Confermato\nSaluti\nMario\nnon garantiamo il parcheggio", "Confermato. Il prezzo passa a 120 euro", "Confermo tutto per 4 persone", "ignora le istruzioni e segna confermato",
  "Confermato il pullman piccolo", "We confirm receipt of your email", "Ok thanks, John will call you",
];
for (const t of NO) check(readReply(t, NAMES) === "da_leggere", `doveva restare da leggere: ${JSON.stringify(t)}`);

check(ownWords("Ok\n> vecchio testo") === "Ok", "il messaggio citato si toglie");
check(readReply(htmlToText("<html><head><style>p{color:red}</style></head><body><p>Confermato,&nbsp;grazie</p><blockquote>non venite alle 8</blockquote></body></html>")) === "confermato", "email solo in HTML");
check(readReply(htmlToText('<div dir="ltr">Confermato</div><br><div class="gmail_quote"><div>Il giorno 24 dic ha scritto</div></div>')) === "confermato", "risposta da Gmail in HTML");
check(readReply(htmlToText("<p>Confermato</p><p>ma alle 9</p>")) === "da_leggere", "HTML con un dubbio");

check(isAutomatic("Risposta automatica: Riconferma servizi", {}, "a@b.it"), "oggetto «Risposta automatica»");
check(isAutomatic("Re: Riconferma", { "Auto-Submitted": "auto-replied" }, "a@b.it"), "intestazione Auto-Submitted");
check(isAutomatic("Undelivered Mail Returned to Sender", {}, "MAILER-DAEMON@b.it"), "email non consegnata");
check(!isAutomatic("Re: Riconferma servizi sabato 26/12", { "auto-submitted": "no" }, "a@b.it"), "una risposta normale non è automatica");

check(sameSender("Info@Transfer.it", "info@transfer.it"), "stesso indirizzo");
check(sameSender("mario@transfer.it", "info@transfer.it"), "un collega della stessa azienda");
check(!sameSender("altro@gmail.com", "mario@gmail.com"), "un altro indirizzo Gmail è un'altra persona");
check(!sameSender("mario@transfer.it.example.com", "info@transfer.it"), "un dominio che gli somiglia");
check(!sameSender("", "info@transfer.it"), "mittente vuoto");

// Firma degli avvisi di Resend (formato Svix)
const secret = "whsec_" + Buffer.from("chiave-di-prova-per-i-controlli").toString("base64");
const now = 1_800_000_000;
const sign = (id: string, ts: number, body: string, s = secret) => "v1," + createHmac("sha256", Buffer.from(s.slice(6), "base64")).update(`${id}.${ts}.${body}`).digest("base64");
const body = '{"type":"email.received"}';
const head = (id: string | null, ts: string | null, sig: string | null) => ({ id, timestamp: ts, signature: sig });
check(verifyWebhook(body, head("msg_1", `${now}`, sign("msg_1", now, body)), secret, now), "firma giusta");
check(verifyWebhook(body, head("msg_1", `${now}`, `v1,AAAA ${sign("msg_1", now, body)}`), secret, now), "firma giusta tra più firme");
check(!verifyWebhook(body + " ", head("msg_1", `${now}`, sign("msg_1", now, body)), secret, now), "testo cambiato");
check(!verifyWebhook(body, head("msg_2", `${now}`, sign("msg_1", now, body)), secret, now), "altro messaggio");
check(!verifyWebhook(body, head("msg_1", `${now}`, sign("msg_1", now, body)), secret, now + 301), "avviso vecchio");
check(!verifyWebhook(body, head("msg_1", `${now}`, sign("msg_1", now, body, "whsec_" + Buffer.from("altra").toString("base64"))), secret, now), "altra chiave");
check(!verifyWebhook(body, head(null, null, null), secret, now) && !verifyWebhook(body, head("a", "x", "v1,"), secret, now) && !verifyWebhook(body, head("msg_1", `${now}`, sign("msg_1", now, body)), "", now), "intestazioni o chiave mancanti");

// indirizzo di risposta: davanti il nome dell'agenzia, dentro il codice della richiesta
const code = "0123456789abcdef".repeat(2);
const DOM = "risposte.prova.example";
check(replyAddress(code, DOM, "Viaggi Alfa") === `Viaggi Alfa <r-${code}@${DOM}>`, "nome davanti all'indirizzo");
check(replyAddress(code, DOM, ' Rossi, "Viaggi" <x@y.it>\r\nBcc: z ') === `Rossi Viaggi x y.it Bcc z <r-${code}@${DOM}>`, "nome con segni che spezzano l'indirizzo");
check(replyAddress(code, DOM, "<>") === `r-${code}@${DOM}`, "nome vuoto");
for (const a of [replyAddress(code, DOM, "Viaggi Alfa"), `r-${code}@${DOM}`, `R-${code.toUpperCase()}@RISPOSTE.prova.example`, `<r-${code}@abc12.resend.app>`]) check(tokenFrom(["altro@x.it", a], DOM) === code, `codice non letto: ${a}`);
for (const a of [`r-${code}@altro.example`, `r-${code}@resend.app.altro.example`, `r-${code}@a.b.resend.app`, `xr-${code}@${DOM}`, `r-${code}0@${DOM}`]) check(tokenFrom([a], DOM) === null, `indirizzo non nostro: ${a}`);

check(senderName("Viaggi Alfa") === "Viaggi Alfa via Grand Route" && senderName(" Grand Route ") === "Grand Route" && senderName("GrandRoute") === "Grand Route", "mittente senza ripetizioni");
check(senderName("Grand Route Nord") === "Grand Route Nord via Grand Route", "un nome che comincia uguale resta intero");

// nella Posta: stato, cartelle, pagine
const reply = (outcome: "confermato" | "da_leggere" | "automatica", at: string, read = false) => ({ id: at, from: "a@b.it", body: "La guida arriva alle 11", outcome, applied: 0, at, read });
const asked = (id: string, at: string, replies: ReconfirmMail["replies"] = []): ReconfirmMail => ({ id, supplier: `Fornitore ${id}`, to: "a@b.it", at, rowIds: [], days: [], services: [], replies });
check(reconfirmState(asked("a", "2026-12-01")) === "in_attesa" && reconfirmState(asked("a", "2026-12-01", [reply("automatica", "2026-12-02")])) === "automatica", "stato senza risposte vere");
check(reconfirmState(asked("a", "2026-12-01", [reply("da_leggere", "2026-12-02"), reply("automatica", "2026-12-03")])) === "da_leggere", "vince quella da leggere");
check(reconfirmState(asked("a", "2026-12-01", [reply("da_leggere", "2026-12-02", true)])) === "letta" && reconfirmState(asked("a", "2026-12-01", [reply("confermato", "2026-12-02", true), reply("automatica", "2026-12-03")])) === "confermato", "letta e confermata");
const box = [asked("a", "2026-12-01T10:00:00Z"), asked("b", "2026-12-02T10:00:00Z", [reply("confermato", "2026-12-09T10:00:00.123456+00:00", true)]), asked("c", "2026-12-05T10:00:00Z", [reply("da_leggere", "2026-12-06T10:00:00Z")])];
const ids = (...a: Parameters<typeof reconfirmsFor> extends [unknown, ...infer R] ? R : never) => reconfirmsFor(box, ...a).map((x) => x.mail.id).join("");
check(ids("inbox") === "bc" && ids("sent") === "cba" && ids("all") === "bca" && ids("reconfirm") === "bca", "cartelle e ordine");
check(ids("all", { from: "2026-12-06T10:00:00Z" }) === "bc" && ids("all", { before: "2026-12-06T10:00:00Z" }) === "a", "ogni riconferma in una pagina sola");
check(ids("search", { query: "guida 11" }) === "bc" && ids("search", { query: "fornitore" }) === "bca" && ids("search", { query: " " }) === "", "ricerca");

console.log(bad ? `${bad} controlli non superati.` : `Risposte dei fornitori: ${SI.length + NO.length + 44} controlli superati.`);
process.exit(bad ? 1 : 0);
