// Consigli sui voli: npx tsx scripts/check-flights.ts
import { AIRLINES, type Alliance } from "../src/data/airlines";
import { BAGS } from "../src/data/airlineBags";
import { parseCommand } from "../src/lib/zefiroCommand";
import { AIRPORTS, LEGS, directs, flightAnswer, oneStops } from "../src/lib/zefiroFlights";

let bad = 0;
let done = 0;
const ok = (what: string, good: boolean, more = "") => {
  done++;
  if (!good) {
    bad++;
    console.log(`✗ ${what}${more ? ` → ${more}` : ""}`);
  }
};

// ——— i dati ———
for (const leg of LEGS) ok(`tratta ${leg.airline} ${leg.a}-${leg.b}`, !!AIRLINES[leg.airline] && AIRPORTS.has(leg.a) && AIRPORTS.has(leg.b) && leg.a !== leg.b);
for (const code of Object.keys(BAGS)) ok(`bagagli ${code}`, !!AIRLINES[code] && (BAGS[code].cabin !== "" || !!BAGS[code].hold));
const count = (a: Alliance) => Object.values(AIRLINES).filter((x) => x.ally === a).length;
ok("compagnie per alleanza", count("star") === 25 && count("sky") === 18 && count("one") === 16, `${count("star")} ${count("sky")} ${count("one")}`);
ok("ITA è in Star Alliance", AIRLINES.AZ.ally === "star");

// ——— la regola di Gabriele, su TUTTE le combinazioni possibili: mai due alleanze diverse ———
const home = ["FCO", "MXP", "LIN", "VCE", "BLQ", "NAP", "TRN", "VRN", "FLR", "PSA", "GOA", "BRI", "BDS", "CTA", "PMO", "CAG", "TRS", "SUF", "REG", "AHO"];
let tried = 0;
for (const from of home)
  for (const to of AIRPORTS.keys())
    for (const s of oneStops([from], to)) {
      tried++;
      const second = AIRLINES[s.airline].ally;
      for (const f of s.first) if (f !== s.airline && (!second || AIRLINES[f].ally !== second)) ok(`${from}-${s.hub}-${to}: ${f} + ${s.airline}`, false);
      if (s.detour > 1.4) ok(`${from}-${s.hub}-${to}: giro lungo`, false);
    }
ok("combinazioni provate", tried > 3000, String(tried));

// ——— le risposte ———
const today = "2026-12-31";
const says = (q: string, want: RegExp[], not: RegExp[] = [], lang: "it" | "en" = "it") => {
  const intent = parseCommand(q);
  const text = intent.kind === "flight" ? flightAnswer(intent.question, lang, today)?.text ?? "(niente)" : `(${intent.kind})`;
  ok(q, want.every((r) => r.test(text)) && !not.some((r) => r.test(text)), text.slice(0, 260).replace(/\n/g, " / "));
};
says("voli da Roma a Bangkok", [/Senza scalo: ITA Airways \(Star Alliance\)/, /Star Alliance: .*Turkish/, /oneworld: .*Qatar/, /biglietto unico/, /vanno verificati/], [/€/, /El Al/]);
says("che volo consigli da Napoli per Tokyo?", [/^Da Napoli a Tokyo/, /ITA Airways via Roma/]);
says("quale compagnia per le Maldive", [/Da Roma a Malé/, /Da Milano a Malé/, /Neos/, /se il cliente parte da un'altra città/]);
says("chi vola diretto a Hanoi da Milano?", [/Senza scalo: Vietnam Airlines \(SkyTeam\)/]);
says("con Air France per Lima da Bologna, che volo?", [/Air France via Parigi/], [/Iberia/, /Star Alliance/]);
says("voli con SkyTeam da Milano per Buenos Aires", [/SkyTeam/], [/Star Alliance/, /oneworld/, /non trovo un collegamento/]);
says("voli con oneworld da Roma per Bangkok", [/oneworld: .*Qatar/], [/Turkish/, /Lufthansa/]);
says("il cliente vuole volare a Città del Capo da Venezia, che compagnia consigli?", [/Da Venezia a Città del Capo/, /Lufthansa|Turkish/]);
says("voli per gli Stati Uniti da Milano, quali compagnie?", [/New York/, /Miami/, /scrivimi la città/]);
says("voli diretti per il Giappone da Roma", [/ITA Airways/]);
says("volo diretto Milano New York, chi lo fa? che compagnie volano a New York", [/Da Milano a New York/, /Delta \(SkyTeam\)/, /United \(Star Alliance\)/]);
says("quale compagnia per Milano da Perugia a Bangkok", [/Bangkok/]);
says("quale volo da Perugia per Bangkok", [/Per questa città non ho l'elenco/]);
says("posso combinare ITA e Air France?", [/^No, /, /Star Alliance/, /SkyTeam/]);
says("combinare Lufthansa e Thai", [/^Sì: .*Star Alliance/]);
says("ITA e Delta sono nella stessa alleanza?", [/^No, /]);
says("Emirates e Qatar si possono abbinare?", [/^No, /, /Emirates non fa parte/]);
says("in che alleanza è ITA Airways", [/fa parte di Star Alliance/]);
says("chi fa parte di Star Alliance", [/Lufthansa/, /ITA Airways/], [/Asiana/, /SAS/]);
says("compagnie dello sky tea", [/Air France/, /KLM/, /SAS/], [/ITA/]);
says("quali sono le alleanze aeree", [/Star Alliance/, /SkyTeam/, /oneworld/]);
says("bagaglio a mano Ryanair", [/40×30×20/, /si paga a parte/]);
says("quanti kg in stiva con Emirates", [/Special 20/, /Flex 30/]);
says("valigia Lufthansa economy light", [/nessuna valigia/]);
says("bagaglio Qatar Airways", [/50×37×25/, /Lite 20/]);
says("da dove vola Qatar Airways", [/Venezia/, /Roma/, /Milano/]);
says("dove vola Neos dall'Italia", [/Zanzibar/, /Malé/]);
says("which airline from Naples to New York", [/From Naples to New York/, /single ticket/], [/scalo/], "en");
says("Ryanair cabin bag", [/40×30×20/, /costs extra/], [/borsa/], "en");
says("are Iberia and Finnair in the same alliance", [/^Yes: .*oneworld/], [], "en");

// ——— quello che NON deve finire qui: i viaggi dell'agenzia, i prezzi, i problemi, le valigie ———
const elsewhere = (q: string) => {
  const intent = parseCommand(q);
  const found = intent.kind === "flight" ? flightAnswer(intent.question, "it", today) : null;
  ok(`altrove: ${q}`, !found, found?.text.slice(0, 120));
};
for (const q of [
  "che volo ha Rossi", "a che ora è il volo di Kowalski", "voli di Kowalski", "volo per Bangkok di Rossi", "voli da prenotare", "quanto costa un volo per Bangkok", "voli low cost per Londra", "voli da Roma a Londra", "voli economici per Tokyo",
  "volo cancellato a Bangkok, che faccio?", "la valigia non è arrivata, volo Emirates", "cosa metto in valigia per il Qatar", "valigia per la Thailandia", "viaggio in Giappone", "documenti per il Qatar", "quando andare in Thailandia", "il cliente ha perso il volo per New York",
  "traghetti da Phuket a Krabi", "come posso arrivare da Ao Nang a Railay", "orario volo Milano New York", "alleanza con un altro tour operator", "invia una mail a a@b.it chiedendo quale compagnia vola a Bangkok da Roma", "preventivo Emirates Dubai", "swiss", "delta del Mekong", "level", "viaggio di Delta Rossi", "al volo vogliono Maldive ma senza folla, alternative simili",
]) elsewhere(q);

console.log(bad ? `${bad} da sistemare su ${done}` : `Voli: ${done} controlli a posto (${LEGS.length} tratte, ${tried} combinazioni con uno scalo, tutte nella stessa alleanza)`);
process.exit(bad ? 1 : 0);
