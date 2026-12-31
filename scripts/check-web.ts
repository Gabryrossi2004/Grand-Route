// Ricerche su internet di Zefiro: npx tsx scripts/check-web.ts   (nessuna rete e nessuna AI vera: risponde un finto servizio locale)
import { aboutZefiro } from "../src/lib/zefiroIdentity";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { costInEuro } from "../src/lib/aiPricing";
import { askKey, checkItems, explicitWebAsk, howMany, inQuestion, isAbout, nearAsk, previewPhoto, urlKey, wantsHotels, type WebSource } from "../src/lib/webAsk";
import { norm, parseCommand } from "../src/lib/zefiroCommand";
import { isPublicAddress, isPublicUrl, safeFetch } from "../src/lib/safeFetch";

let n = 0;
const errors: string[] = [];
const same = (what: string, got: unknown, want: unknown) => {
  n++;
  if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: ${JSON.stringify(got)} invece di ${JSON.stringify(want)}`);
};

// — chi fa l'AI non si nomina mai nell'interfaccia, solo nell'elenco dei fornitori della Privacy (Gabriele, 30/12/2026)
const shown = (readdirSync("src", { recursive: true }) as string[]).filter((f) => /\.tsx$|\.texts\.ts$|helpGuideText\.ts$|i18n\/.*\.ts$/.test(f) && !f.startsWith("app/privacy/"));
same("nomi del fornitore dell'AI nelle schermate", shown.filter((f) => /claude|anthropic/i.test(readFileSync(`src/${f}`, "utf8"))), []);
same("file guardati", shown.length > 200, true);

// — quando si cerca su internet
for (const [said, want] of [
  ["cerca su internet il traghetto per Capri", "il traghetto per Capri"],
  ["Zefiro, cercami sul web hotel a Osaka", "hotel a Osaka"],
  ["cerca hotel a Osaka su internet", "hotel a Osaka"],
  ["Cerca online: orari del Louvre", "orari del Louvre"],
  ["è possibile? cerca online", null],
  ["google orari Louvre", "orari Louvre"],
  ["look up the Capri ferry online", "the Capri ferry"],
  ["cerca Rossi", null],
  ["fornitori online", null],
  ["cerca il viaggio di Rossi", null],
] as const) same(`«${said}»`, explicitWebAsk(said), want);
for (const said of ["i 5 migliori hotel 5 stelle a Sukumvit in Thailandia", "hotel di lusso a Dubai", "voli low cost per Londra", "consigliami un ristorante a Lisbona", "best restaurants in Lisbon"]) same(`«${said}» va su internet`, parseCommand(said).kind, "web");
for (const said of ["come posso arrivare da Ao nang a railay bech ?", "come si arriva a Railay Beach", "come arrivare a Capri da Napoli", "come raggiungere Capri", "come mi sposto a Bali", "come si va da Ao Nang a Railay", "quanto dista Krabi da Phuket", "distanza tra Osaka e Kyoto", "quanto ci vuole da Roma a Firenze in treno", "c'è un treno da Bangkok a Chiang Mai?", "cosa vedere a Lisbona", "dove mangiare a Lisbona", "cosa fare a Bangkok in 3 giorni", "how do I get from Ao Nang to Railay Beach", "how far is Krabi from Phuket", "what to see in Lisbon"]) same(`«${said}» va su internet`, parseCommand(said).kind, "web");
for (const said of ["come posso arrivare alla pagina clienti", "come faccio a creare un viaggio", "come vado alle impostazioni", "come arrivo ai preventivi", "cosa devo fare oggi", "cosa fare domani", "come si aggiunge un fornitore", "how do I get to the settings", "come posso mandare un preventivo a Rossi", "come contatto Rossi"]) same(`«${said}» resta nel gestionale`, parseCommand(said).kind === "web", false);
same("il verso conta", askKey("come arrivare da Napoli a Capri", "it") === askKey("come arrivare da Capri a Napoli", "it"), false);
same("ma non come è scritta", askKey("come posso arrivare da Napoli a Capri?", "it"), askKey("come posso arrivare a Capri da Napoli", "it"));
for (const said of ["chi sono i migliori clienti", "il viaggio più economico", "fornitori economici a Roma", "viaggio di Rossi", "preventivi aperti"]) same(`«${said}» resta nel gestionale`, parseCommand(said).kind === "web", false);

// — la stessa domanda scritta in modi diversi
const near = (a: string, b: string) => nearAsk(askKey(a, "it"), askKey(b, "it"));
same("simile: scritta male", near("come posso arrivare da Ao nang a railay bech ?", "come arrivare da Ao Nang a Railay Beach"), true);
same("simile: una parola in più", near("come si va da Ao Nang a Railay", "come arrivare da Ao Nang a Railay Beach"), true);
for (const [a, b] of [["come arrivare da Napoli a Capri", "come arrivare da Capri a Napoli"], ["come arrivare a Capri da Napoli", "come arrivare a Capri da Sorrento"], ["cosa vedere a Lisbona", "dove mangiare a Lisbona"], ["cosa vedere a Lisbona", "cosa vedere a Porto"]]) same(`non simile: «${a}» e «${b}»`, near(a, b), false);
same("stessa domanda, altre parole", askKey("come si va da Ao Nang a Railay", "it"), askKey("come posso arrivare da Ao Nang a Railay?", "it"));
same("i giorni contano", askKey("cosa fare a Bangkok in 3 giorni", "it") === askKey("cosa fare a Bangkok in 5 giorni", "it"), false);
same("Haiku lungo costa 5 volte", Math.round(costInEuro({ input_tokens: 200_000 }, "haiku") / costInEuro({ input_tokens: 100_000 }, "haiku")), 10);
const base = askKey("i 5 migliori hotel 5 stelle a Sukumvit in Thailandia", "it");
for (const said of ["migliori 5 hotel a 5 stelle Sukumvit Thailandia", "alberghi 5 stelle a Sukumvit, Thailandia", "dammi i 5 migliori hotel a Sukumvit (Thailandia) 5 stelle"]) same(`uguale: «${said}»`, askKey(said, "it"), base);
for (const said of ["i 5 migliori hotel 4 stelle a Sukumvit in Thailandia", "i 10 migliori hotel 5 stelle a Sukumvit in Thailandia", "i 5 migliori hotel 5 stelle a Silom in Thailandia"]) same(`diversa: «${said}»`, askKey(said, "it") === base, false);
for (const said of ["le mie ricerche", "Zefiro, mostrami le mie ultime ricerche", "cronologia", "cronologia delle ricerche", "ricerche recenti", "my searches", "show me my recent searches", "search history"]) same(`«${said}» è la cronologia`, parseCommand(said).kind, "searches");
for (const said of ["ricerche di Rossi", "ricerca hotel a Roma"]) same(`«${said}» non è la cronologia`, parseCommand(said).kind === "searches", false);
// chi è Zefiro: risposta già scritta, senza AI; se insistono, la Privacy; mai il nome del fornitore né «non posso dirti altro»
const self = (said: string, lang: "it" | "en" = "it") => aboutZefiro(norm(said), lang, "agency") ?? "";
for (const said of ["che AI sei?", "Chi sei?", "ciao Zefiro, che intelligenza artificiale sei?", "sei un robot?"]) same(`«${said}»`, /^Sono Zefiro/.test(self(said)) && !/privacy/i.test(self(said)), true);
for (const said of ["che modello usi?", "sì ma quale AI usi?", "sei ChatGPT?", "sei Claude?", "chi ti ha creato?"]) same(`«${said}»`, /pagina Privacy/.test(self(said)) && !/non posso|fornitor|modello|claude|anthropic/i.test(self(said)), true);
same("in inglese", [/^I'm Zefiro/.test(self("which AI are you?", "en")), /Privacy page/.test(self("what model do you use?", "en"))], [true, true]);
for (const said of ["chi segue il viaggio di Rossi", "chi parte domani", "che voli usi per Tokyo"]) same(`«${said}» non riguarda Zefiro`, self(said), "");
same("lingua", askKey("hotel a Roma", "en") === askKey("hotel a Roma", "it"), false);
same("quanti", [howMany("i 5 migliori hotel 5 stelle"), howMany("hotel 5 stelle"), howMany("3 ristoranti"), howMany("cosa fare in 3 giorni"), howMany("50 hotel")], [5, null, 3, null, 10]);
same("vuole dormire", [wantsHotels("alberghi a Roma"), wantsHotels("ristoranti a Roma")], [true, false]);
same("in archivio", [inQuestion("hotel a Bangkok", ["Bangkok, Thailandia"]), inQuestion("hotel a Sukumvit", ["Bangkok, Thailandia", "Sukumvit, Bangkok"]), inQuestion("hotel a Romagna", ["Roma, Italia"])], [true, true, false]);

// — solo indirizzi visti, solo hotel sopra soglia
const seen = new Map<string, WebSource>();
const see = (url: string, title: string) => seen.set(urlKey(url)!, { url, title });
see("https://www.hotelaurora.example/", "Hotel Aurora Sukumvit");
see("https://www.booking.com/hotel/th/aurora-sukumvit.it.html", "Hotel Aurora, Bangkok");
see("https://www.guidabella.example/best-hotels-sukumvit", "The 10 best hotels in Sukumvit: Zenith Palace");
const items = checkItems(
  [
    { name: "Hotel Aurora", area: "Sukumvit, Bangkok", why: "Vicino  allo\nSkytrain", url: "https://hotelaurora.example", booking_url: "https://www.booking.com/hotel/th/aurora-sukumvit.it.html", booking_score: 8.9, tripadvisor_score: 4.5 },
    { name: "Hotel Aurora", booking_score: 9 },
    { name: "Zenith Palace", url: "https://www.guidabella.example/best-hotels-sukumvit", booking_url: "https://www.booking.com/hotel/th/inventato.html", booking_score: 9.1, tripadvisor_score: null },
    { name: "Sotto Soglia", booking_score: 7.4 },
    { name: "Senza Voto", booking_score: null },
    { name: "Bocciato", booking_score: 8.5, tripadvisor_score: 3.5 },
  ],
  { hotels: true, place: "Bangkok, Thailandia", seen, max: 5, lang: "it" },
);
same("hotel tenuti", items.map((i) => i.name), ["Hotel Aurora", "Zenith Palace"]);
same("sito e Booking visti", [items[0].site, items[0].booking, items[0].score, items[0].why], ["https://www.hotelaurora.example/", "https://www.booking.com/hotel/th/aurora-sukumvit.it.html", "Booking 8,9 · Tripadvisor 4,5", "Vicino allo Skytrain"]);
same("né classifiche né indirizzi inventati", [items[1].site, items[1].booking, items[1].page], [null, null, null]);
same("parla di quello", [isAbout("Trattoria da Enzo", "https://daenzo.example", "Trattoria da Enzo al 29", "Roma"), isAbout("Museo Egizio", "https://x.example/roma", "Cosa vedere a Roma", "Torino")], [true, false]);

// — foto della pagina
same("foto", previewPhoto(`<html><head><meta content='/img/a.jpg?x=1&amp;y=2' property="og:image"></head>`, "https://a.example/b/"), "https://a.example/img/a.jpg?x=1&y=2");
same("foto senza virgolette", previewPhoto(`<meta property=og:image content=http://a.example/h.png>`, "https://a.example/"), "https://a.example/h.png");
same("il logo non è una foto", previewPhoto(`<meta property="og:image" content="https://a.example/logo.png"><meta name="twitter:image" content="https://a.example/hall.jpg">`, "https://a.example/"), "https://a.example/hall.jpg");
same("niente foto", previewPhoto("<html></html>", "https://a.example/"), null);
same("non javascript", previewPhoto(`<meta property="og:image" content="javascript:alert(1)">`, "https://a.example/"), null);

// — solo siti pubblici
for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "::ffff:127.0.0.1", "::ffff:8.8.8.8", "fd00::1", "fe80::1", "64:ff9b::7f00:1", "2002:7f00:1::", "nonunindirizzo"]) same(`privato ${ip}`, isPublicAddress(ip), false);
for (const ip of ["8.8.8.8", "93.184.216.34", "2606:4700::1111"]) same(`pubblico ${ip}`, isPublicAddress(ip), true);
for (const url of ["http://a.example/", "https://localhost/", "https://127.0.0.1/", "https://2130706433/", "https://[::1]/", "https://[::ffff:7f00:1]/", "https://a.example:8443/", "https://u:p@a.example/", "https://srv.internal/", "file:///etc/passwd", "ftp://a.example"]) same(`rifiutato ${url}`, isPublicUrl(url), null);
same("accettato", isPublicUrl("https://a.example/x")?.href, "https://a.example/x");

async function main() {
  // nomi che portano a questo computer
  same("nome che porta a un indirizzo privato", await safeFetch("https://localtest.me/", { accept: /html/, max: 1000, until: Date.now() + 3000 }), null);

  // — la ricerca, con un finto servizio AI
  const answers: object[] = [];
  const asked: { messages: { role: string; content: unknown }[]; tools: { type: string }[]; system: string }[] = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      asked.push(JSON.parse(raw));
      const next = answers.shift() as { status?: number };
      res.writeHead(next?.status ?? 200, { "content-type": "application/json" });
      res.end(JSON.stringify(next ?? {}));
    });
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "finta";
  const quiet = console.error;
  console.error = () => {}; // fuori dal sito il costo non si può registrare: è atteso
  const { searchWeb, checkWeb } = await import("../src/lib/webSearchAi");
  const message = (content: object[], stop = "end_turn") => ({ id: "m", type: "message", role: "assistant", model: "x", content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
  const results = { type: "web_search_tool_result", tool_use_id: "s", content: [{ type: "web_search_result", url: "https://www.hotelaurora.example/", title: "Hotel Aurora", encrypted_content: "x", page_age: null }] };
  const said = (o: object) => ({ type: "text", text: `Ecco:\n${JSON.stringify(o)}`, citations: null });
  const good = { hotels: true, place: "Bangkok, Thailandia", answer: "Ecco cosa ho trovato.", items: [{ name: "Hotel Aurora", area: "Sukumvit", why: "Bello", url: "https://hotelaurora.example/", booking_url: null, booking_score: "8,7", tripadvisor_score: null }], sources: ["https://hotelaurora.example/", "https://inventato.example/"] };

  answers.push({ status: 400, type: "error", error: { type: "invalid_request_error", message: "versione" } }, message([results], "pause_turn"), message([{ type: "text", text: "Ho finito." }]), message([said(good)]));
  const found = await searchWeb("i 3 migliori hotel a Sukumvit", "it", "30 dicembre 2026");
  same("trovato, anche dopo una pausa", [found?.items[0]?.name, found?.items[0]?.score, found?.items[0]?.site], ["Hotel Aurora", "Booking 8,7", "https://www.hotelaurora.example/"]);
  same("solo fonti vere", found?.sources.map((s) => s.url), ["https://www.hotelaurora.example/"]);
  same("versione di riserva", asked.map((a) => a.tools[0].type), ["web_search_20260318", "web_search_20250305", "web_search_20250305", "web_search_20250305"]);
  same("quanti nella richiesta", asked[0].system.includes("fino a 3 posti"), true);
  same("parte solo la domanda", asked[0].messages, [{ role: "user", content: "DOMANDA DELL'AGENTE:\ni 3 migliori hotel a Sukumvit" }]);

  answers.push(message([said({ ...good, sources: [] })])); // nessuna ricerca fatta: a memoria non vale
  same("senza ricerca non si risponde", await searchWeb("hotel a Sukumvit", "it", "oggi"), null);
  answers.push(message([results, said({ hotels: false, place: "", answer: "Apre alle 9.", items: [], sources: ["https://inventato.example/"] })]));
  same("senza fonte vera non si risponde", await searchWeb("orari", "it", "oggi"), null);
  answers.push(message([results, said({ hotels: false, place: "", answer: "Apre alle 9.", items: [], sources: ["https://hotelaurora.example"] })]));
  same("risposta con fonte", (await searchWeb("orari", "it", "oggi"))?.answer, "Apre alle 9.");
  same("poche ricerche se non sono hotel", (asked.at(-1)!.tools[0] as { max_uses?: number }).max_uses, 3);
  // — il ricontrollo di una risposta approvata
  const old = { on: "2026-11-01", hotels: false, place: "", answer: "Barca ogni ora, 100 baht.", items: [], sources: [] };
  const checked = (o: object) => message([results, said({ changed: false, what: "", answer: "", gone: [], sources: ["https://hotelaurora.example"], ...o })]);
  answers.push(checked({}));
  same("ricontrollata: uguale", (await checkWeb("barca per Railay", old, "it", "oggi"))?.same, true);
  same("con il modello leggero e 2 ricerche", [(asked.at(-1) as unknown as { model: string }).model, (asked.at(-1)!.tools[0] as { max_uses?: number }).max_uses], ["claude-haiku-5-5", 2]);
  answers.push(checked({ changed: true, what: "Il prezzo è salito.", answer: "Barca ogni ora, 150 baht." }));
  const now = await checkWeb("barca per Railay", old, "it", "oggi");
  same("ricontrollata: cambiata", [now?.same, now?.what, now?.answer], [false, "Il prezzo è salito.", "Barca ogni ora, 150 baht."]);
  answers.push(checked({ changed: true, what: "Boh", answer: "", sources: [] }));
  same("senza fonte non si dice che è cambiata", await checkWeb("barca per Railay", old, "it", "oggi"), null);
  console.error = quiet;
  server.close();

  if (errors.length) {
    console.error(errors.join("\n"));
    console.error(`Ricerche su internet: ${errors.length} errori su ${n}`);
    process.exit(1);
  }
  console.log(`Ricerche su internet: ${n} controlli superati.`);
}
void main();
