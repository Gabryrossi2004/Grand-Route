// Controlli sui file Word ed Excel: npx tsx scripts/check-office.ts [cartella dove lasciare i file da guardare]
import { mkdirSync, writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import sharp from "sharp";
import { QUICK_TEXTS } from "../src/components/sales/quickQuote.texts";
import { makeT } from "../src/lib/i18n/texts";
import { followUpMessage, quoteMessage } from "../src/lib/followUp";
import { oneAddress, outlookDraft } from "../src/lib/office/eml";
import { fileName } from "../src/lib/office/answer";
import { buildList, type ListInput, type ListName } from "../src/lib/office/lists";
import { excelFile } from "../src/lib/office/excel";
import { OFFICE_TEXTS } from "../src/lib/office/office.texts";
import { allowedPicture, shapedLogo, wordHead } from "../src/lib/office/pictures";
import { quoteWord } from "../src/lib/office/quoteWord";
import { tripWord, type WordDay } from "../src/lib/office/tripWord";
import { parseCommand } from "../src/lib/zefiroCommand";
import type { Trip } from "../src/lib/types";

const dir = process.argv[2];
if (dir) mkdirSync(dir, { recursive: true });
let failed = 0, done = 0;
const check = (name: string, got: unknown, want: unknown = true) => {
  done++;
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};
const keep = (name: string, data: Buffer) => dir && writeFileSync(`${dir}/${name}`, data);
async function wordText(file: Buffer) {
  const zip = await JSZip.loadAsync(file);
  const xml = async (n: RegExp) => (await Promise.all(Object.keys(zip.files).filter((f) => n.test(f)).map((f) => zip.file(f)!.async("string")))).join("\n");
  const plain = (s: string) => s.replace(/<w:tab\/>/g, "\t").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  const body = await xml(/^word\/document\.xml$/);
  return { body, text: plain(body), header: plain(await xml(/^word\/header\d+\.xml$/)), footer: plain(await xml(/^word\/footer\d+\.xml$/)), links: await xml(/^word\/_rels\/document\.xml\.rels$/), images: Object.keys(zip.files).filter((f) => /^word\/media\//.test(f)).length };
}

async function main() {
  const colour = (width: number, height: number, background: string) => sharp({ create: { width, height, channels: 3, background } }).jpeg().toBuffer();
  const picture = async (background: string) => ({ data: await colour(420, 420, background), type: "jpg" as const, width: 420, height: 420 });
  const head = await wordHead({ name: "Viaggi Alfa", logoUrl: null, logoShape: "smussato", contacts: "Via di Esempio 12, 20100 Milano\n02 0000 0000\ninfo@example.com" });
  check("senza logo c'è la mongolfiera", head.logo?.type, "png");

  // ——— Itinerario ———
  const trip = {
    id: "t", owner_id: "o", title: "Giappone & isole <segrete>", destination: "Tokyo, Kyoto, Okinawa", start_date: "2027-04-02", end_date: "2027-04-05", itinerary_stage: "preliminare", itinerary_mode: "activities",
    price_mode: "lordo", price_amount: 4250.5, price_net: 3000, price_commission: 1250.5, show_rate_block: true, rate_includes: "Voli\nHotel 4 stelle\n", rate_excludes: "Mance", ai_notes: "NOTA INTERNA", client_request_notes: "RICHIESTA INTERNA",
  } as unknown as Trip;
  const act = (n: number, o: Record<string, unknown>) => ({ id: `a${n}`, trip_day_id: "d", activity_type: "attivita", title: `Attività ${n}`, start_time: null, location: null, description: null, details: {}, activity_order: n, photos: [], ...o });
  const days = [
    { id: "d1", trip_id: "t", day_date: "2027-04-02", day_order: 0, notes: "APPUNTO INTERNO", title: "Arrivo a Tokyo", activities: [
      act(1, { activity_type: "volo", title: "Milano Malpensa → Tokyo Haneda", start_time: "10:35:00", details: { numero_volo: "XX 123", _interno: "NASCOSTO" } }),
      act(2, { title: "Tempio Senso-ji", start_time: "16:00:00", location: "Asakusa, Tokyo", description: '<p>Il tempio <strong>più antico</strong> della città, con la <em>porta del tuono</em>.</p><ul><li>Ingresso gratuito</li><li><p>Bancarelle:</p><ul><li>dolci</li><li>ventagli</li></ul></li></ul><ol><li>Prima</li><li>Dopo</li></ol><p>Sito: <a href="https://www.senso-ji.jp/">senso-ji.jp</a> <a href="javascript:alert(1)">cattivo</a></p><script>alert(1)</script>', photos: [{ picture: await picture("#c58f2d"), credit: "Anna Neri · Unsplash" }, { picture: await picture("#233c5e"), credit: null }, { picture: await picture("#8a5a12"), credit: null }, { picture: await picture("#77aa99"), credit: null }, { picture: await picture("#cc7766"), credit: null }] }),
    ] },
    { id: "d2", trip_id: "t", day_date: "2027-04-03", day_order: 1, notes: null, title: null, activities: [act(3, { activity_type: "alloggio", title: "Ryokan", description: "Testo semplice\ncon due righe & un segno < 5", details: { indirizzo: "Kyoto https://example.com/ryokan" } }), act(4, { title: "Orari dei treni", description: "<table><tbody><tr><th>Ora</th><th>Treno</th></tr><tr><td>9:00</td><td>Nozomi</td></tr></tbody></table>" })] },
    { id: "d3", trip_id: "t", day_date: null, day_order: 2, notes: null, title: null, activities: [] },
  ] as unknown as WordDay[];
  const cover = { data: await colour(1400, 480, "#335577"), type: "jpg" as const, width: 1400, height: 480 };
  const file = await tripWord({ trip, days, cover, head, terms: "Condizioni di vendita.\nSeconda riga.", lang: "it" });
  keep("itinerario.docx", file);
  const w = await wordText(file);
  for (const s of ["Giappone & isole <segrete>", "Itinerario di viaggio · 02/04/2027 – 05/04/2027", "Venerdì 2 aprile — Arrivo a Tokyo", "10:35", "Itinerario preliminare.", "senso-ji.jp", "Ora", "Nozomi", "con due righe & un segno < 5", "Giornata libera", "Nessuna attività pianificata.", "Hotel 4 stelle", "Mance", "Seconda riga.", "Foto: Anna Neri · Unsplash", "Giorno 3"]) check(`itinerario: c'è «${s}»`, w.text.includes(s));
  check("itinerario: prezzo", /4\.?250,50/.test(w.text));
  for (const s of ["INTERN", "NASCOSTO", "alert", "3000", "1250"]) check(`itinerario: non c'è «${s}»`, w.text.includes(s), false);
  check("itinerario: collegamenti", [w.links.includes("https://www.senso-ji.jp/"), w.links.includes("https://example.com/ryokan"), w.links.includes("javascript")], [true, true, false]);
  check("itinerario: foto e copertina", w.images, 7);
  check("itinerario: carta intestata", ["Viaggi Alfa", "Via di Esempio 12, 20100 Milano", "info@example.com"].every((s) => w.header.includes(s)));
  check("itinerario: piè di pagina", w.footer.includes("Viaggi Alfa") && w.footer.includes("Pagina "));
  const en = await wordText(await tripWord({ trip: { ...trip, itinerary_stage: "finale", price_mode: "nessuno", show_rate_block: false }, days, cover: null, head: { ...head, contacts: "", logo: null }, terms: "Condizioni", lang: "en" }));
  check("in inglese", ["Friday, 2 April", "Friday 2 April"].some((s) => en.text.includes(s)) && en.text.includes("Itinerary verified by Viaggi Alfa.") && en.footer.includes("Page "));
  check("prezzo e termini nascosti restano nascosti", /250|Condizioni/.test(en.text), false);
  const byDay = await tripWord({ trip: { ...trip, itinerary_mode: "days", start_date: null }, days, cover: null, head, terms: null, lang: "it" });
  keep("a-giornate.docx", byDay);
  check("a giornate intere: solo i testi", [/Milano Malpensa/.test((await wordText(byDay)).text), /più antico/.test((await wordText(byDay)).text)], [false, true]);

  // ——— Preventivo rapido ———
  const t = makeT(QUICK_TEXTS, "it");
  const quote = { title: "Weekend a Parigi", client_name: "Mario Rossi", notes: "Margine basso", lines: [
    { id: "1", label: "Hotel a notte", qty: 3, net: 80, gross: 100, pct: 20, calc: "pct" as const },
    { id: "2", label: "Volo andata e ritorno con una descrizione molto lunga che deve andare a capo da sola", qty: 1, net: 1200, gross: null, pct: null, calc: "pct" as const },
    { id: "3", label: "", qty: 1, net: null, gross: null, pct: null, calc: "pct" as const },
  ] };
  const make = (forClient: boolean, withNotes = false) => quoteWord({ quote, head, lang: "it", t, forClient, withNotes, today: "2026-12-30" });
  const [internal, client, noted] = await Promise.all([make(false), make(true), make(true, true)]);
  keep("preventivo-interno.docx", internal);
  keep("preventivo-cliente.docx", client);
  const [i, c, n] = await Promise.all([wordText(internal), wordText(client), wordText(noted)]);
  check("preventivo interno: tutto", ["240,00", "60,00", "20%", "300,00", "Margine basso", "Mario Rossi", "30 dicembre 2026"].every((s) => i.text.includes(s)));
  check("preventivo per il cliente: prezzo", c.text.includes("300,00") && /3 × 100,00/.test(c.text));
  check("preventivo per il cliente: niente margini", /netto|lordo|commission|interno|240,00|60,00|20%|Margine|1\.?200/i.test(c.text), false);
  check("preventivo per il cliente con le note", n.text.includes("Margine basso"));

  // ——— Excel ———
  const sheet = async (file: Buffer) => {
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(file as unknown as Parameters<typeof book.xlsx.load>[0]);
    return book.worksheets[0];
  };
  const x = await sheet(await excelFile({
    name: "Prova", agency: "A", lang: "it", totalLabel: "Totale",
    rows: [{ a: "=1+1", m: 10.1, d: "2027-01-05" }, { a: "+39\u0007 02", m: 20.2, d: null }],
    columns: [{ title: "Nome", value: (r) => r.a }, { title: "Importo", kind: "money", sum: true, value: (r) => r.m }, { title: "Data", kind: "date", value: (r) => r.d }],
  }));
  check("Excel: un testo con «=» resta testo", [x.getCell("A2").value, x.getCell("A3").value], ["=1+1", "+39 02"]);
  check("Excel: numeri e date veri", [x.getCell("B2").value, x.getCell("C2").value], [10.1, "2027-01-05T00:00:00.000Z"]);
  check("Excel: totale delle righe visibili", x.getCell("B5").value, { formula: "SUBTOTAL(109,B2:B3)", result: 30.3 });

  // gli elenchi con un database finto: risponde sempre con le righe della tabella chiesta
  const tables: Record<string, unknown[]> = {
    clients: [{ id: "c1", full_name: "Anna Bianchi", email: "anna@example.com", phone: "+39 333 0000000", created_at: "2026-01-31T23:30:00Z", passport_number: "SEGRETO" }],
    trips: [
      { ...trip, id: "t1", client_id: "c1", code: "GR-1", is_published: true, created_at: "2026-12-01T10:00:00Z", trip_days: [{ count: 4 }], assigned_to: "u2" },
      { ...trip, id: "t2", title: "Vecchio", client_id: "c1", start_date: "2026-05-01", end_date: "2026-05-04", price_mode: "nessuno", created_at: "2026-04-01T10:00:00Z", itinerary_stage: "finale" },
    ],
    trip_money: [{ trip_id: "t2", budget: 500, budget_people: 2, net: 800, gross: 1000, pct: 20, calc: "pct" }],
    trip_payments: [
      { id: "p1", trip_id: "t1", direction: "incasso", amount: 1000, due_date: "2026-12-01", paid_date: null, notes: "Acconto", trips: { title: trip.title, client_id: "c1" } },
      { id: "p2", trip_id: "t1", direction: "pagamento", amount: 700, due_date: "2027-02-01", paid_date: "2026-12-29", notes: null, trips: { title: trip.title, client_id: "c1" } },
    ],
    trip_sales: [], trip_callbacks: [],
  };
  const fake = (broken = false) => ({ from: (table: string) => {
    const filters: ((r: Record<string, unknown>) => boolean)[] = [];
    const q: Record<string, unknown> = {};
    for (const m of ["select", "order", "range"]) q[m] = () => q;
    q.eq = (k: string, v: unknown) => { if (k === "direction") filters.push((r) => r[k] === v); return q; };
    q.not = (k: string) => { filters.push((r) => r[k] != null); return q; };
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(broken ? { data: null, error: { message: "rotto" } } : { data: (tables[table] as Record<string, unknown>[]).filter((r) => filters.every((f) => f(r))), error: null }).then(ok);
    return q;
  } }) as unknown as ListInput["supabase"];
  const input: ListInput = { supabase: fake(), companyId: "o", agency: "Viaggi Alfa", people: new Map([["u2", "Carla Verdi"]]), today: "2026-12-30", lang: "it", t: makeT(OFFICE_TEXTS, "it") };
  const list = async (name: ListName) => {
    const data = await buildList(name, input);
    keep(`${name}.xlsx`, data);
    const s = await sheet(data);
    const heads = (s.getRow(1).values as string[]).slice(1);
    return { heads, cell: (row: number, title: string) => { const v = s.getRow(row).getCell(heads.indexOf(title) + 1).value; return v instanceof Date ? v.toISOString().slice(0, 10) : v; }, all: JSON.stringify(s.getSheetValues()) };
  };
  const clients = await list("clienti");
  check("clienti", ["Nome", "Viaggi", "Prossima partenza", "Ultima partenza", "Cliente dal"].map((h) => clients.cell(2, h)), ["Anna Bianchi", 2, "2027-04-02", "2026-05-01", "2026-02-01"]);
  check("clienti: niente dati dei documenti", clients.all.includes("SEGRETO"), false);
  const trips = await list("viaggi");
  check("viaggi: prezzo mostrato e totale interno", [trips.cell(2, "Totale pratica"), trips.cell(3, "Totale pratica"), trips.cell(3, "Commissione"), trips.cell(3, "Budget del cliente")], [4250.5, 1000, 200, 1000]);
  check("viaggi: chi, quando, fase", [trips.cell(2, "Seguito da"), trips.cell(2, "Partenza"), trips.cell(2, "Itinerario"), trips.cell(2, "Pubblicato"), trips.cell(2, "Giorni")], ["Carla Verdi", "2027-04-02", "Preliminare", "Sì", 4]);
  const quotes = await list("preventivi");
  check("preventivi", [quotes.cell(2, "Fase"), quotes.cell(2, "Cliente"), quotes.cell(3, "Fase")], ["Da inviare", "Anna Bianchi", "Confermato"]);
  const pays = await list("pagamenti");
  check("pagamenti", [pays.cell(2, "Dal cliente"), pays.cell(2, "Al fornitore"), pays.cell(2, "Stato"), pays.cell(3, "Al fornitore"), pays.cell(3, "Stato")], [1000, null, "Scaduto", 700, "Saldato"]);
  for (const name of ["clienti", "viaggi", "preventivi", "pagamenti"] as const) check(`${name}: con il database fermo non esce un file vuoto`, await buildList(name, { ...input, supabase: fake(true) }).then(() => "file", () => "errore"), "errore");

  // ——— Le frasi per Zefiro ———
  const ask = (text: string) => { const { kind, ...rest } = parseCommand(text) as { kind: string } & Record<string, unknown>; return [kind, ...(kind === "word" ? [rest.what, rest.query, rest.internal] : kind === "outlook" ? [rest.what, rest.query] : kind === "excel" ? [rest.list] : [])]; };
  const asks: [string, unknown[]][] = [
    ["fammi il Word del viaggio in Giappone", ["word", "trip", "giappone", false]],
    ["Scarica in word l'itinerario di Mario Rossi", ["word", "trip", "mario rossi", false]],
    ["word", ["word", "trip", "", false]],
    ["creami un file Word del viaggio di nozze in Polinesia per favore", ["word", "trip", "nozze polinesia", false]],
    ["preventivo Weekend a Parigi in Word", ["word", "quote", "weekend parigi", false]],
    ["Word interno del preventivo Parigi", ["word", "quote", "parigi", true]],
    ["word del preventivo parigi con la commissione", ["word", "quote", "parigi", true]],
    ["make a Word document of the Japan trip", ["word", "trip", "japan", false]],
    ["internal Word of the quote Paris", ["word", "quote", "paris", true]],
    ["excel dei clienti", ["excel", "clienti"]],
    ["prepara l'email a Rossi con l'itinerario in Outlook", ["outlook", "trip", "rossi"]],
    ["scrivi un'email a Mario Rossi con l'itinerario allegato", ["outlook", "trip", "mario rossi"]],
    ["manda il preventivo Parigi via mail", ["outlook", "quote", "parigi"]],
    ["outlook viaggio in Giappone", ["outlook", "trip", "giappone"]],
    ["email Rossi with the itinerary", ["outlook", "trip", "rossi"]],
    ["send the Paris quote by email", ["outlook", "quote", "paris"]],
    ["mi serve l'elenco dei viaggi in Excel", ["excel", "viaggi"]],
    ["esporta i pagamenti in excel", ["excel", "pagamenti"]],
    ["quotes in Excel", ["excel", "preventivi"]],
    ["excel", ["excel", null]],
    ["excel del viaggio in Giappone", ["excel", null]],
  ];
  for (const [text, want] of asks) check(`«${text}»`, ask(text), want);
  for (const text of ["importa clienti da excel", "carica l'excel dei clienti", "come si importa da excel?"]) check(`«${text}» non scarica niente`, ["word", "excel"].includes(parseCommand(text).kind), false);

  for (const text of ["email di Rossi", "dammi la mail di Mario Rossi", "posta", "nuovo cliente Anna Neri anna@example.com", "come mando il preventivo per email?"]) check(`«${text}» non è un'email per Outlook`, parseCommand(text).kind === "outlook", false);

  // ——— Email per Outlook ———
  const who = { name: "Nicolò D'Amico", agency: "Viaggi Alfa", place: "Perù", start: "2027-04-02", end: "2027-04-05" };
  const ready = followUpMessage(who, "itinerario", "it");
  check("email: testo", ready.text, "Buongiorno Nicolò D'Amico,\nin allegato trova l'itinerario del suo viaggio (Perù, 2 aprile – 5 aprile 2027). Se ha domande o vuole cambiare qualcosa, siamo a disposizione.\n\nUn cordiale saluto\nViaggi Alfa");
  check("email del preventivo in inglese", quoteMessage({ name: "", agency: "Viaggi Alfa", title: "Paris" }, "en"), { subject: "Your quote: Paris", text: "Hello,\nplease find attached the quote we have prepared for you. If you have any questions or would like to change something, we are happy to help.\n\nKind regards\nViaggi Alfa" });
  const long = `${ready.subject} ${"è così € 🎈 ".repeat(12)}\r\nBcc: spia@example.com`;
  const draft = outlookDraft({ to: " nicolo@example.com ", subject: long, text: `${ready.text}\n<b>&`, attachment: { name: 'Itinerario - Perù "costa".docx', type: "application/x", data: file } });
  keep("email.eml", draft);
  const raw = draft.toString("latin1");
  check("email: solo ASCII, righe corte e a capo di Windows", [/^[\x20-\x7e\r\n]*$/.test(raw), raw.split("\r\n").every((l) => l.length <= 78 && !/[\r\n]/.test(l))], [true, true]);
  const headers = raw.slice(0, raw.indexOf("\r\n\r\n"));
  check("email: bozza con destinatario, senza mittente", [/^To: nicolo@example\.com\r$/m.test(headers), /^X-Unsent: 1\r$/m.test(headers), /^(From|Message-ID|Bcc|Date):/im.test(headers)], [true, true, false]);
  const subject = [...headers.matchAll(/=\?utf-8\?B\?([^?]+)\?=/g)].map((m) => Buffer.from(m[1], "base64").toString()).join("");
  check("email: oggetto intero", subject, long.replace(/\s+/g, " ").trim());
  const parts = raw.split("--=_grandroute_bozza").slice(1, -1).map((p) => { const at = p.indexOf("\r\n\r\n"); return { head: p.slice(0, at), data: Buffer.from(p.slice(at), "base64") }; });
  check("email: il testo scritto non diventa codice", [parts[0].data.toString().includes("&#60;b&#62;&#38;"), parts[0].data.toString().includes("Nicol&#242; D'Amico")], [true, true]);
  check("email: allegato identico, nome senza accenti", [parts.length, parts[1].data.equals(file), parts[1].head.includes('filename="Itinerario - Peru costa.docx"')], [2, true, true]);
  check("email: solo un indirizzo vero", ["a@b.it", "a@b.it, c@d.it", "a@b.it\r\nBcc: x@y.it", "Anna <a@b.it>", "", null].map(oneAddress), ["a@b.it", null, null, null, null, null]);
  check("email senza indirizzo", outlookDraft({ to: "", subject: "x", text: "y" }).toString().startsWith("Subject:"));

  // ——— Nomi e immagini ———
  check("nome del file", fileName(["Itinerario", 'Perù: "costa/monti"? ', null], "docx"), "Itinerario - Perù costa monti.docx");
  check("nome vuoto", fileName(["", " . "], "xlsx"), "Grand Route.xlsx");
  const store = "https://abc.supabase.co";
  check("immagini: solo dai posti noti", ["https://abc.supabase.co/storage/v1/object/public/a.jpg", "https://images.unsplash.com/x", "https://abc.supabase.co/auth/v1/x", "https://abc.supabase.co.evil.com/storage/v1/object/public/a", "http://169.254.169.254/", "file:///etc/passwd", "no"].map((u) => allowedPicture(u, store)), [true, true, false, false, false, false, false]);
  const logo = await shapedLogo(await colour(800, 200, "#aa3344"), "tondo");
  check("logo tondo", [logo?.width, logo?.height, logo?.type], [320, 320, "png"]);
  check("logo illeggibile: si va avanti senza", await shapedLogo(Buffer.from("ciao"), "tondo"), null);

  console.log(failed ? `${failed} controlli falliti su ${done}` : `Tutto a posto: ${done} controlli.`);
  process.exit(failed ? 1 : 0);
}
void main();
