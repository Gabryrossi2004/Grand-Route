// Controlli sulla guida pratica dei paesi e sulle risposte di Zefiro senza AI: npx tsx scripts/check-practical.ts
import { PRACTICAL, PRACTICAL_TOPICS } from "../src/data/practical";
import { LIBRARY_CODES, librarySheet } from "../src/lib/countrySheetLibrary";
import { answerAgencyQuestion, countryAnswer } from "../src/lib/mappamondoAnswer";
import { answerFromCountries, answerFromTrip } from "../src/lib/zefiroLocal";
import type { Trip } from "../src/lib/types";

let failed = 0;
const fail = (text: string) => {
  failed++;
  console.log(`✗ ${text}`);
};

// ── I testi ─────────────────────────────────────────────────────────────────
// Un paese sconsigliato ha una scheda corta: l'avviso e solo gli argomenti che servono a decidere e a stare al sicuro
const SHORT = ["avviso", "usanze", "divieti", "acqua", "salute", "sicurezza", "emergenze", "internet", "acquisti"];
const seen = new Map<string, string>();
for (const [code, sheet] of Object.entries(PRACTICAL)) {
  if (!/^[A-Z]{2}$/.test(code)) fail(`${code}: codice paese non valido`);
  for (const key of Object.keys(sheet)) if (!(PRACTICAL_TOPICS as readonly string[]).includes(key)) fail(`${code}: argomento sconosciuto «${key}»`);
  if (sheet.avviso && sheet.zone) fail(`${code}: avviso e zone insieme`);
  for (const topic of PRACTICAL_TOPICS) {
    const text = sheet[topic];
    if (!text) {
      if (topic === "avviso" || topic === "zone" || (sheet.avviso && !SHORT.includes(topic))) continue;
      fail(`${code} ${topic}: manca`);
      continue;
    }
    for (const lang of ["it", "en"] as const) {
      const t = text[lang] ?? "";
      const where = `${code} ${topic} ${lang}`;
      if (t.length < 15) fail(`${where}: troppo corto`);
      if (t.length > 520) fail(`${where}: troppo lungo (${t.length})`);
      if (!/[.!?»")]$/.test(t)) fail(`${where}: non finisce con un punto`);
      if (/\s{2,}|\||undefined|TODO|—/.test(t)) fail(`${where}: caratteri da sistemare`);
      if (t.length > 60) {
        if (seen.has(t)) fail(`${where}: uguale a ${seen.get(t)}`);
        seen.set(t, where);
      }
    }
    if (topic === "emergenze" && !/\d{2,}/.test(text.it)) fail(`${code} emergenze: senza numeri`);
    // gli stessi numeri nelle due lingue
    const digits = (s: string) => [...new Set((s.match(/\d+/g) ?? []).filter((n) => n.length > 1))].sort().join(",");
    if (topic === "emergenze" && digits(text.it) !== digits(text.en)) fail(`${code} emergenze: numeri diversi tra italiano e inglese`);
  }
}

// ── Le didascalie delle foto nella versione inglese ──────────────────────────
const ITALIAN = /(?<![\p{L}’'-])(il|lo|la|gli|di|del|della|dei|delle|dell|dall?|e|isola|isole|lago|monte|monti|spiaggia|città|costa|valle|castello|cascate|parco|vulcano|laguna|palazzo|ponte|torre|tempio|moschea)(?![\p{L}-])/iu;
const PROPER = new Set(["Andorra la Vella", "Palazzo Pubblico", "La Paz", "Colonia del Sacramento", "San Juan del Sur", "Torres del Paine", "San Juan La Laguna", "Laguna Colorada", "Serra da Leba"]);
for (const code of LIBRARY_CODES) {
  for (const { title } of librarySheet(code, "en")?.photos ?? []) if (ITALIAN.test(title) && !PROPER.has(title)) fail(`${code} foto: didascalia rimasta in italiano «${title}»`);
}

// ── Le risposte ─────────────────────────────────────────────────────────────
const has = (name: string, got: string | null | undefined, ...parts: string[]) => {
  for (const p of parts) if (!got?.toLowerCase().includes(p.toLowerCase())) return fail(`${name}\n   avuto: ${got?.slice(0, 160) ?? got}\n   atteso: ${p}`);
};
const none = (name: string, got: string | null | undefined) => {
  if (got) fail(`${name}: doveva passare all'AI, avuto: ${got.slice(0, 160)}`);
};
const ask = (q: string, ...codes: string[]) => answerFromCountries(q, codes);

has("valigia", ask("Cosa metto in valigia?", "JP"), "Scarpe comode");
has("cosa mi porto", ask("Cosa mi devo portare?", "TZ"), "Borsa morbida");
has("vestiti", ask("Come mi devo vestire?", "EG"), "spalle");
has("rubinetto", ask("L'acqua del rubinetto è potabile?", "TH"), "bottiglia");
has("assicurazione Georgia", ask("Serve l'assicurazione sanitaria?", "GE"), "30.000 lari");
has("emergenze Panama", ask("Qual è il numero di emergenza?", "PA"), "911");
has("terme Budapest", ask("Cosa fare con i bambini?", "HU"), "14 anni");
has("svapo", ask("Posso portare la sigaretta elettronica?", "TH"), "vietate");
has("alcol", ask("Si può bere alcol?", "MV"), "resort");
has("vaccini", ask("Servono vaccini?", "KE"), "Malaria");
has("sicurezza", ask("È sicuro viaggiare da soli?", "ZA"), "bancomat");
has("truffe", ask("Quali truffe ci sono?", "TR"), "lustrascarpe");
has("emergenza", ask("Qual è il numero di emergenza?", "TH"), "1155");
has("internet", ask("Come faccio con internet?", "US"), "eSIM");
has("roaming", ask("Funziona il roaming?", "GR"), "roaming europeo");
has("souvenir", ask("Che souvenir posso comprare?", "MA"), "argan");
has("orari", ask("A che ora si cena?", "ES"), "21");
has("bambini", ask("È adatto ai bambini?", "PT"), "Oceanario");
has("frasi", ask("Come si dice grazie?", "JP"), "arigat");
has("errori", ask("Quali errori devo evitare?", "PE"), "Cusco");
has("prenotare", ask("Cosa conviene prenotare in anticipo?", "FR"), "Torre Eiffel");
has("mance", ask("Quanto lascio di mancia?", "US"), "18-20%");
has("due argomenti", ask("Che moneta c'è e si lasciano le mance?", "TH"), "Baht", "massaggi");
has("due paesi", ask("L'acqua del rubinetto si beve?", "KE", "TZ"), "Kenya:", "Tanzania:");
has("inglese", answerFromCountries("Is tap water safe?", ["VN"], undefined, "en"), "Do not drink");
has("inglese valigia", answerFromCountries("What should I pack?", ["JP"], undefined, "en"), "Pack light");

// Un paese sconsigliato: l'avviso apre ogni risposta, una volta sola
const occurrences = (text: string | null | undefined, part: string) => (text ?? "").split(part).length - 1;
for (const [name, got] of [
  ["avviso sicurezza", ask("È sicuro?", "SY")],
  ["avviso cosa vedere", ask("Cosa vedere?", "SY")],
  ["avviso luogo", ask("Cosa vedere a Damasco?", "SY")],
  ["avviso barra", countryAnswer("Quando andare in Siria?")],
  ["avviso barra emergenze", countryAnswer("Qual è il numero di emergenza in Siria?")],
] as const) {
  const n = occurrences(got, PRACTICAL.SY?.avviso?.it ?? "manca l'avviso della Siria");
  if (n !== 1) fail(`${name}: avviso presente ${n} volte\n   avuto: ${got?.slice(0, 200)}`);
}
if (occurrences(ask("Che souvenir posso comprare?", "JO", "SY"), "Siria: ") !== 2) fail("avviso con due paesi: deve dire a quale paese si riferisce");

// Zone sconsigliate: solo a chi chiede della sicurezza o nomina uno di quei posti
for (const [name, q, code, expected] of [
  ["zone, sicurezza", "È sicuro viaggiare da soli?", "TH", 1],
  ["zone, valigia", "Cosa metto in valigia?", "TH", 0],
  ["zone, luogo sicuro", "Cosa vedere a Phuket?", "TH", 0],
  ["zone, luogo sconsigliato", "Cosa vedere a Guayaquil?", "EC", 1],
  ["zone, luogo sicuro nominato", "Cosa vedere a Petra?", "JO", 0],
  ["zone, prima parola", "Cosa vedere a Manipur?", "IN", 1],
  ["zone, paese vicino", "Cosa metto in valigia per Cambogia e Thailandia?", "TH", 0],
  ["zone, inglese", "What to see in Acapulco?", "MX", 1],
] as const) {
  const lang = name.includes("inglese") ? "en" : "it";
  const got = answerFromCountries(q, [code], undefined, lang) ?? answerAgencyQuestion(q, { faqs: [], memory: [] }, lang)?.answer;
  if (!got) console.log(`  (nessuna risposta gratuita: ${name})`);
  else if (occurrences(got, PRACTICAL[code].zone![lang]) !== expected) fail(`${name}: attese ${expected} zone\n   avuto: ${got.slice(0, 200)}`);
}

// Un luogo preciso prima del paese intero
has("città", ask("Cosa vedere a Kyoto?", "JP"), "Kyoto", "•");
has("luogo", ask("Parlami di Fushimi Inari", "JP"), "torii");
has("solo il nome", ask("Shibuya?", "JP"), "Shibuya");
has("vale la pena", ask("Vale la pena andare a Nara?", "JP"), "Nara");
has("cosa fare", ask("Cosa posso fare a Città del Messico?", "MX"), "Zócalo");
has("inglese città", answerFromCountries("What to see in Kyoto?", ["JP"], undefined, "en"), "Kyoto");
has("zona e periodo", ask("Quando andare a Phuket?", "TH"), "Andamane");

// Domande personali o ambigue: non si risponde con la scheda del paese
none("bagaglio del volo", ask("Quanti kg di bagaglio ho nel volo?", "JP"));
none("hotel in città", ask("Com'è l'hotel a Kyoto?", "JP"));
none("passaporto perso", ask("Ho perso il passaporto, cosa faccio?", "JP"));
none("password", ask("Qual è la password del wifi dell'hotel?", "JP"));
none("polizza", ask("La mia assicurazione copre l'annullamento?", "US"));
none("ristorante preciso", ask("Mi consigli un ristorante a Tokyo per stasera?", "JP"));
none("prezzo", ask("Quanto costa l'escursione a Nara?", "JP"));
none("saluto", ask("Ciao, come va?", "JP"));
none("argomento spento", answerFromCountries("Cosa vedere a Kyoto?", ["JP"], ["viaggio", "paese"]));

// Il Mappamondo dell'agenzia
const map = (q: string, lang: "it" | "en" = "it") => answerAgencyQuestion(q, { faqs: [], memory: [] }, lang)?.answer;
has("mappamondo acqua", map("In Egitto si beve l'acqua del rubinetto?"), "Egitto", "bottiglia");
has("mappamondo valigia", map("Cosa mettere in valigia per il Marocco?"), "giacca calda");
has("mappamondo città", map("Cosa vedere a Marrakech?"), "Marrakech");
has("mappamondo periodo", map("Quando andare a Zanzibar?"), "Zanzibar");
has("mappamondo inglese", map("Is it safe in South Africa?", "en"), "South Africa");

// La barra di Zefiro: solo domande sul paese, non sul lavoro dell'agenzia
has("barra valigia", countryAnswer("cosa mettere in valigia per il Marocco"), "giacca calda");
has("barra svapo", countryAnswer("Si può portare la sigaretta elettronica in Thailandia?"), "vietate");
has("barra città", countryAnswer("Cosa vedere a Kyoto?"), "Kyoto");
has("barra città EN", countryAnswer("What to see in Kyoto?", "en"), "Kyoto");
has("barra Bangkok", countryAnswer("Cosa vedere a Bangkok?"), "Thailandia");
has("barra Cusco", countryAnswer("Cosa vedere a Cusco?"), "Perù");
has("barra New York", countryAnswer("Cosa vedere a New York?"), "Stati Uniti");
has("barra Roma EN", countryAnswer("What to see in Rome?", "en"), "Rome");
none("barra nome città", countryAnswer("Bianchi Firenze"));
has("barra apostrofo", countryAnswer("Ho bisogno del visto per l'India?"), "India");
has("barra USA", countryAnswer("mance USA"), "Stati Uniti");
none("barra si usa", countryAnswer("Come si usa la mancia?"));
has("barra EN io", countryAnswer("What should I pack for Morocco?", "en"), "Morocco");
none("barra partenza", countryAnswer("Quando parte Rossi per il Giappone?"));
none("barra clienti", countryAnswer("Quali clienti hanno comprato un tour in Egitto?"));
none("barra incassi", countryAnswer("Quanto abbiamo incassato con il Giappone?"));
none("barra nome", countryAnswer("Rossi Giappone"));

const australia = (q: string, lang: "it" | "en" = "it") => answerFromCountries(q, ["AU"], undefined, lang);
has("dogana cibo", australia("Devo dichiarare il cibo in dogana?"), "Dogana severissima");
has("dogana cibo EN", australia("Can I bring food through customs?", "en"), "strict customs");
has("cucina resta", australia("Cosa si mangia?"), "Da assaggiare");

// Il programma per data o numero di giorno
const act = (title: string, location: string, activity_order: number) => ({ id: title, title, location, activity_order, activity_type: "attivita", start_time: null, details: {} });
const day = (n: number, date: string, title: string, ...activities: unknown[]) => ({ id: `d${n}`, day_order: n, day_date: date, title, activities });
const days = [
  day(1, "2027-04-10", "Arrivo a Tokyo", act("Passeggiata a Shinjuku", "Tokyo", 1)),
  day(2, "2027-04-11", "Tokyo", act("Tempio Senso-ji", "Tokyo", 1)),
  day(3, "2027-04-12", "Kyoto", act("Fushimi Inari", "Kyoto", 1)),
] as unknown as Parameters<typeof answerFromTrip>[1]["days"];
const trip = { start_date: "2027-04-10", end_date: "2027-04-12" } as unknown as Trip;
const mine = (q: string, today = "2027-01-01") => answerFromTrip(q, { trip, days, payments: [], today, agencyPhone: "06 123", agencyName: "Agenzia", emergency: "Polizia 110." });
has("giorno per data", mine("Cosa facciamo il 12 aprile?"), "Fushimi Inari", "12 aprile");
has("giorno per numero", mine("Che programma c'è il terzo giorno?"), "Fushimi Inari");
has("giorno 2", mine("Cosa facciamo il giorno 2?"), "Senso-ji");
has("in una città", mine("Cosa facciamo a Kyoto?"), "Fushimi Inari");
has("domani", mine("Cosa facciamo domani?", "2027-04-10"), "Senso-ji", "domani");
has("emergenza con i numeri", mine("Ho un'emergenza"), "06 123", "Polizia 110");
none("data fuori dal viaggio", mine("Cosa facciamo il 20 aprile?"));

if (failed) {
  console.log(`\n${failed} controlli non passati`);
  process.exit(1);
}
console.log(`Guida pratica: ${Object.keys(PRACTICAL).length} paesi e risposte a posto`);
