// Notifiche automatiche ed email del viaggio nelle due lingue: npx tsx scripts/check-client-push.ts
import { agencyDeparturePush, anniversaryPush, birthdayPush, dealsPush, diaryPush, newOfferPush, tripMomentPush } from "../src/lib/clientPush";
import { pushLangs } from "../src/lib/i18n/recipientLang";
import { buildTripEmail } from "../src/lib/tripEmail";

let failed = 0;
const fail = (msg: string) => {
  failed++;
  console.log(`✗ ${msg}`);
};
const equal = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};

const all = (lang: "it" | "en") => [
  agencyDeparturePush(lang, "Tokyo"),
  ...["partenza", "benvenuto", "rientro"].map((k) => tripMomentPush(lang, k, "Tokyo", "Alfa")),
  birthdayPush(lang, "Alfa"),
  anniversaryPush(lang, "Tokyo", null),
  dealsPush(lang, "Kyoto", ["-10% Ryokan"]),
  dealsPush(lang, null, ["-10% Ryokan", "Tour"]),
  diaryPush(lang, "Kyoto"),
  diaryPush(lang, null),
  newOfferPush(lang, "convenzione", "-10%"),
  newOfferPush(lang, "offerta", "-10%"),
];

equal("partenza", tripMomentPush("it", "partenza", "Tokyo", "Alfa"), {
  title: "Domani si parte! ✈️",
  body: "Il viaggio «Tokyo» inizia domani: nella tua area trovi programma, voli e documenti. — Alfa",
});
equal("anniversario senza nome dell'agenzia", anniversaryPush("it", "Tokyo", null).body, "Oggi è l'anniversario del rientro da «Tokyo». Rivivi i ricordi nel tuo mappamondo.");
equal("diario con il luogo", diaryPush("en", "Kyoto").body, "A day in Kyoto: write a few lines and add some photos to your travel diary while it’s all still fresh.");
equal("diario senza luogo", diaryPush("en", null).body, "Write a few lines and add some photos to your travel diary while it’s all still fresh.");

const trip = { clientName: "Anna <b>Bianchi", agencyName: "Alfa & Co", title: "Tokyo", destination: null, startDate: "2027-05-01", endDate: "2027-05-10", link: "https://x.it/t/1", clientAreaLink: "https://x.it/clienti" };
const mail = { it: buildTripEmail(trip), en: buildTripEmail({ ...trip, lang: "en" }) };
equal("oggetto dell'email", [mail.it.subject, mail.en.subject], ['Il tuo viaggio "Tokyo" è pronto', "Your trip “Tokyo” is ready"]);
if (!mail.en.text.includes("1 May 2027 – 10 May 2027") || !mail.it.text.includes("1 maggio 2027 – 10 maggio 2027")) fail("email: date nella lingua sbagliata");
if (!mail.en.html.includes('<a href="https://x.it/clienti" style="color:#233c5e">client area</a>') || !mail.en.html.includes("Alfa &amp; Co")) fail("email: link o nome dell'agenzia sbagliati");

const ITALIAN = /(?<!\p{L})(il|lo|la|di|del|della|che|con|sono|viaggio|oggi|domani|tuo|tua|agenzia|ciao|presto|giorni|convenzione|anniversario)(?!\p{L})/iu;
for (const text of [...all("en").flatMap((m) => [m.title, m.body]), mail.en.subject, mail.en.text, mail.en.html.replace(/<[^>]+>|area clienti|x\.it\/clienti/g, " ")])
  if (ITALIAN.test(text.replace(/https?:\S+/g, ""))) fail(`italiano in un testo inglese: ${text.slice(0, 160)}`);
for (const text of [...all("it"), ...all("en")].flatMap((m) => [m.title, m.body])) if (/[{}]|undefined|null/.test(text)) fail(`segnaposto rimasto: ${text}`);

// La lingua dei dispositivi: senza la migrazione 0109 (o con un errore) tutti in italiano
async function devices() {
  const db = (rpc: (args: { p_endpoints: string[] }) => unknown) => ({ rpc: async (_: string, args: { p_endpoints: string[] }) => rpc(args) }) as never;
  const list = Array.from({ length: 700 }, (_, i) => ({ endpoint: `d${i}` }));
  let calls = 0;
  const some = await pushLangs(db(({ p_endpoints }) => (calls++, { data: p_endpoints.filter((e) => e === "d3" || e === "d650").map((endpoint) => ({ endpoint, lang: "en" })), error: null })), list);
  equal("dispositivi in inglese", list.filter((d) => some(d) === "en").map((d) => d.endpoint), ["d3", "d650"]);
  equal("elenco lungo a gruppi di 500", calls, 2);
  const none = await pushLangs(db(() => ({ data: null, error: { message: "manca la funzione" } })), list);
  equal("senza migrazione tutti in italiano", list.some((d) => none(d) === "en"), false);
}

devices().then(() => {
  if (failed) process.exit(1);
  console.log("Notifiche ed email del viaggio: testi a posto nelle due lingue");
});
