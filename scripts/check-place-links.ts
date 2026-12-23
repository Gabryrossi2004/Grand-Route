// Controlli sui luoghi del programma (Google Maps, Google Earth) e sulle risposte di Zefiro: npx tsx scripts/check-place-links.ts
import { activityPlaces, tripPlaces, type PlaceContext } from "../src/lib/placeLinks";
import { mapsGoUrl, mapsRouteUrl } from "../src/lib/placeUrls";
import { answerFromTrip } from "../src/lib/zefiroLocal";
import { placeAnswer, placesInAnswer } from "../src/lib/zefiroPlaces";
import type { Activity, ActivityType, Trip, TripDay } from "../src/lib/types";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};

let id = 0;
const act = (activity_type: ActivityType, title: string, location = "", details: Record<string, string> = {}, start_time: string | null = null) =>
  ({ id: `a${++id}`, activity_type, title, location, details, start_time, activity_order: id }) as unknown as Activity;
const short = (a: Activity, ctx: PlaceContext = {}) => {
  const r = activityPlaces(a, ctx);
  return [...r.places.map((p) => `${p.role}${p.exact ? "" : "~"}:${p.query}`), ...(r.route ? [`route:${r.route.from}>${r.route.to}`] : [])];
};
const JP = { countries: ["JP"], destination: "Giappone" };
const IT = { countries: ["IT"], destination: "Roma" };

// Punti precisi e zone
check("città sola = zona", short(act("attivita", "Giardini", "Kyoto"), JP), ["place~:Kyoto, Giappone"]);
check("centro = zona", short(act("ristorante", "Cena", "Centro, Roma"), IT), ["place~:Centro, Roma"]);
check("luogo con città", short(act("attivita", "Giardini", "Giardini Majorelle, Marrakech")), ["place:Giardini Majorelle, Marrakech"]);
check("indirizzo", short(act("attivita", "Visita", "Via dei Fori Imperiali 1, Roma"), IT), ["place:Via dei Fori Imperiali 1, Roma"]);
check("luogo noto nel titolo", short(act("attivita", "Visita ai Musei Vaticani", "Roma"), IT), ["place:Musei Vaticani e Cappella Sistina, Roma"]);
// Punto di incontro
check("ritrovo con indicazioni", short(act("attivita", "Colosseo", "Roma", { punto_incontro: "Largo Gaetana Agnesi, davanti alla metro, alle 9:15" }), IT), ["meet:Largo Gaetana Agnesi, Roma"]);
check("ritrovo davanti a", short(act("attivita", "Colosseo", "Roma", { punto_incontro: "Davanti all'Arco di Costantino (cercare la guida)" }), IT), ["meet:Arco di Costantino, Roma"]);
check("coordinate", short(act("attivita", "Tour", "Roma", { punto_incontro: "Obelisco 41.9109, 12.4763" }), IT), ["meet:41.9109,12.4763"]);
check("link dell'agenzia", activityPlaces(act("attivita", "Tour", "Roma", { punto_incontro: "https://maps.app.goo.gl/abc123" }), IT).places[0]?.url, "https://maps.app.goo.gl/abc123");
check("link non di mappe ignorato", activityPlaces(act("attivita", "Tour", "Roma", { punto_incontro: "Piazza Navona https://esempio.it/x" }), IT).places[0]?.url, undefined);
check("hotel sconosciuto", short(act("attivita", "Tour", "Roma", { punto_incontro: "Reception del vostro hotel" }), IT), ["place~:Roma, Italia"]);
// Alloggi
check("hotel nel titolo", short(act("alloggio", "Check-in Hotel Avenida Palace", "Lisbona")), ["stay:Hotel Avenida Palace, Lisbona"]);
check("descrizione, non un nome", short(act("alloggio", "Hotel di charme a Paro", "Paro")), ["stay~:Paro"]);
// Spostamenti
check("solo città = percorso", short(act("treno", "Treno", "Tokyo - Nikko"), JP), ["route:Tokyo, Giappone>Nikko, Giappone"]);
check("volo tra città = niente", short(act("volo", "Volo", "Bangkok - Chiang Rai")), []);
check("codici aeroporto", short(act("volo", "Volo", "", { aeroporto_partenza: "FCO", aeroporto_arrivo: "Tokyo Narita (NRT)" }), JP), ["from:FCO airport", "to:Aeroporto Tokyo Narita (NRT)"]);
check("porti", short(act("crociera", "Crociera", "", { porto_partenza: "Civitavecchia", porto_arrivo: "Porto di Barcellona" }), IT), ["from:Porto di Civitavecchia", "to:Porto di Barcellona"]);
// Link
check("portami lì", mapsGoUrl("Arco di Costantino, Roma"), "https://www.google.com/maps/dir/?api=1&destination=Arco%20di%20Costantino%2C%20Roma");
check("percorso in treno", mapsRouteUrl({ from: "A", to: "B", transit: true }), "https://www.google.com/maps/dir/?api=1&origin=A&destination=B&travelmode=transit");

// Un viaggio intero
const day = (n: number, activities: Activity[]) => ({ id: `d${n}`, day_order: n, day_date: `2027-04-${String(9 + n).padStart(2, "0")}`, title: null, activities }) as unknown as TripDay & { activities: Activity[] };
const hotelTour = act("attivita", "Tour in Vespa", "Roma", { punto_incontro: "Reception del vostro hotel" }, "10:00:00");
const days = [
  day(1, [act("volo", "Volo per Roma", "", { aeroporto_partenza: "Milano Linate (LIN)", aeroporto_arrivo: "Roma Fiumicino (FCO)" }, "08:10:00"), act("alloggio", "Check-in Hotel Artemide", "Via Nazionale 22, Roma", { data_check_out: "2027-04-13" })]),
  day(2, [act("attivita", "Visita al Colosseo", "Roma", { punto_incontro: "Largo Gaetana Agnesi, davanti alla metro" }, "09:15:00"), act("ristorante", "Cena a Trastevere", "Trastevere, Roma", {}, "20:00:00")]),
  day(3, [hotelTour, act("attivita", "Passeggiata a Villa Borghese", "Roma")]),
  day(4, [act("alloggio", "Check-out", "Roma"), act("treno", "Treno per Napoli", "Roma - Napoli")]),
];
const trip = { title: "Roma", destination: "Roma", countries: ["IT"], itinerary_stage: "finale", itinerary_mode: "activities", start_date: "2027-04-10", end_date: "2027-04-13" } as unknown as Trip;
check("ritrovo in hotel = l'hotel di quel giorno", tripPlaces(days, trip).get(hotelTour.id)?.places.map((p) => `${p.role}:${p.query}`), ["meet:Hotel Artemide, Via Nazionale 22, Roma"]);

const ask = (q: string, today = "2027-04-11", lang: "it" | "en" = "it") => {
  const r = placeAnswer(q, { trip, days, today }, lang);
  return r && { first: r.answer.split("\n")[0], places: r.places.map((p) => p.query), agency: r.needsAgency };
};
const colosseo = { first: "Punto di incontro per «Visita al Colosseo» (domenica 11 aprile, ore 09:15): Largo Gaetana Agnesi, davanti alla metro.", places: ["Largo Gaetana Agnesi, Roma"], agency: false };
check("dov'è il punto di incontro", ask("Dov'è il punto di incontro?"), colosseo);
check("ingresso di un luogo", ask("dov'è l'ingresso del Colosseo?"), colosseo);
check("portami", ask("portami al colosseo con google maps", "2027-03-01"), colosseo);
check("imbarco", ask("Dov'è l'imbarco?", "2027-04-01"), { first: "Partenza di «Volo per Roma» (sabato 10 aprile, ore 08:10): Milano Linate (LIN).", places: ["Aeroporto Milano Linate (LIN)"], agency: false });
check("hotel", ask("come arrivo in hotel?")?.places, ["Hotel Artemide, Via Nazionale 22, Roma"]);
check("punto mancante", ask("Dov'è la stazione?"), { first: "Per «Treno per Napoli» (martedì 13 aprile) nel programma non è indicato il punto preciso.", places: [], agency: true });
check("inglese", ask("Where is the meeting point tomorrow?", "2027-04-10", "en")?.first, "Meeting point for “Visita al Colosseo” (Sunday 11 April at 09:15): Largo Gaetana Agnesi, davanti alla metro.");
// Domande diverse: non le deve prendere
for (const q of ["Dove posso mangiare bene?", "Dov'è la farmacia più vicina?", "Quanto costa il biglietto d'ingresso al Colosseo?", "Dove dormo?", "Che tempo fa a Roma?", "Come arrivo a Pompei?", "Serve il visto per l'ingresso nel paese?", "Cosa faccio oggi?", "come ci arrivo?"]) check(q, ask(q), null);
// «Portami lì» dopo una risposta: riprende il posto di cui si parlava
const after = (q: string, previous?: string, lang: "it" | "en" = "it") => {
  const r = placeAnswer(q, { trip, days, today: "2027-04-11" }, lang, previous);
  return r && { answer: r.answer, places: r.places.map((p) => p.query) };
};
const said = "Il tuo alloggio (sabato 10 aprile): Hotel Artemide.";
const there = { answer: "Ecco Hotel Artemide: tocca «Portami lì» per le indicazioni da dove ti trovi.", places: ["Hotel Artemide, Via Nazionale 22, Roma"] };
for (const q of ["portami lì", "Portami li", "come ci arrivo?", "indicazioni", "apri google maps"]) check(`${q} dopo una risposta`, after(q, said), there);
check("take me there", after("take me there", said, "en")?.places, there.places);
check("portami lì senza un posto prima", after("portami lì", "Oggi è una giornata libera."), null);
check("un posto detto chiaramente vince", after("portami al colosseo", said)?.places, ["Largo Gaetana Agnesi, Roma"]);
check("luoghi nominati nella risposta", placesInAnswer("Dopo la Visita al Colosseo cenate a Trastevere.", { trip, days, today: "2027-04-11" }).map((p) => p.query), ["Largo Gaetana Agnesi, Roma"]);

check("titoli simili: vince il più lungo", placesInAnswer("Punto di incontro per «Visita al tempio Senso-ji»", { trip, today: "2027-04-11", days: [day(1, [act("attivita", "Visita al tempio", "Asakusa, Tokyo"), act("attivita", "Visita al tempio Senso-ji", "Kaminarimon, Tokyo")])] }).map((p) => p.query), ["Kaminarimon, Tokyo"]);
// «Dove dormo?» prima della partenza: tutti gli alloggi, senza AI
const sleep = (today: string) => answerFromTrip("Dove dormo?", { trip, days, payments: [], today, agencyPhone: null, agencyName: "Agenzia" });
check("dove dormo prima di partire", sleep("2027-03-01"), "Il tuo alloggio:\n• dal sabato 10 aprile: Check-in Hotel Artemide, Via Nazionale 22, Roma");
check("dove dormo in viaggio", sleep("2027-04-11")?.split("\n")[0], "Stanotte dormi a: Check-in Hotel Artemide, Via Nazionale 22, Roma.");

console.log(failed ? `${failed} controlli non superati` : "Tutti i controlli superati");
process.exit(failed ? 1 : 0);
