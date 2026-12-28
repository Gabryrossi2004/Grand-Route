// Controlli sulle fasi di vendita dei preventivi e sulle domande a Zefiro: npx tsx scripts/check-sales.ts
import { callText } from "../src/components/sales/whyText";
import { SALES_TEXTS } from "../src/components/sales/sales.texts";
import { makeT } from "../src/lib/i18n/texts";
import { followUpMessage } from "../src/lib/followUp";
import { quotesBriefing } from "../src/lib/quotesBriefing";
import { autoKey, autoPhase, buildQuotes, closedLastYear, phaseNow, salesTotals, sortQuotes, type CallbackRow, type SalesRow, type SalesTrip } from "../src/lib/salesPhase";
import { parseCommand } from "../src/lib/zefiroCommand";

let failed = 0;
const check = (name: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) === JSON.stringify(want)) return;
  failed++;
  console.log(`✗ ${name}\n   avuto:  ${JSON.stringify(got)}\n   atteso: ${JSON.stringify(want)}`);
};

const TODAY = "2026-12-23";
let id = 0;
const trip = (over: Partial<SalesTrip> = {}): SalesTrip => ({
  id: `t${++id}`, title: `Viaggio ${id}`, destination: null, client_id: "c1", group_id: null, start_date: "2027-05-01", end_date: "2027-05-10",
  created_at: "2026-12-01T09:00:00+00:00", assigned_to: null, price_mode: "lordo", price_amount: 1000, price_net: null, price_commission: null,
  itinerary_stage: "preliminare", approval_status: "none", approval_updated_at: null, client_notified_at: null, ...over,
});
const at = (day: number, hour = 10) => `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00+00:00`;
const row = (t: SalesTrip, phase: SalesRow["phase"], over: Partial<SalesRow> = {}): SalesRow => ({ trip_id: t.id, phase, lost_reason: null, note: null, auto_key: autoKey(autoPhase(t)), set_at: at(20), ...over });
const auto = (over: Partial<SalesTrip>, income: string | null = null) => {
  const a = autoPhase(trip(over), income);
  return `${a.phase} ${a.why}`;
};

// La fase che cambia da sola
check("nuovo con cliente", auto({}), "da_inviare niente");
check("senza cliente non è un preventivo", auto({ client_id: null }), "null niente");
check("inviato per email", auto({ client_notified_at: at(10) }), "inviato email");
check("in approvazione", auto({ approval_status: "pending", approval_updated_at: at(10) }), "inviato in_approvazione");
check("modifiche chieste dopo l'invio", auto({ client_notified_at: at(10), approval_status: "changes_requested", approval_updated_at: at(12) }), "trattativa modifiche");
check("rimandato dopo le modifiche", auto({ client_notified_at: at(14), approval_status: "changes_requested", approval_updated_at: at(12) }), "inviato email");
check("approvato", auto({ approval_status: "approved", approval_updated_at: at(12) }), "vinto approvato");
check("approvato e poi rimandato resta vinto", auto({ client_notified_at: at(14), approval_status: "approved", approval_updated_at: at(12) }), "vinto approvato");
check("primo incasso", auto({ client_notified_at: at(14) }, "2026-12-15"), "vinto incasso");
check("itinerario finale", auto({ itinerary_stage: "finale" }), "vinto finale");
check("viaggio importato già partito: storico", auto({ start_date: "2025-05-01", end_date: "2025-05-10", itinerary_stage: "finale" }), "null niente");

// La scelta a mano vale finché non succede altro
const now = (t: SalesTrip, r: SalesRow | null, income: string | null = null) => {
  const n = phaseNow(t, r, income);
  return `${n.phase}${n.manual ? " a mano" : ""}`;
};
const a = trip();
check("a mano: inviato con WhatsApp", now(a, row(a, "inviato")), "inviato a mano");
check("poi il cliente approva", now({ ...a, approval_status: "approved", approval_updated_at: at(21) }, row(a, "inviato")), "vinto");
check("perso, poi gli si rimanda il viaggio", now({ ...a, client_notified_at: at(22) }, row(a, "perso")), "inviato");
check("vinto a mano resta anche se poi si invia", now({ ...a, client_notified_at: at(22) }, row(a, "vinto")), "vinto a mano");
check("collegare un cliente non cambia la scelta", now(a, row({ ...a, client_id: null }, "trattativa")), "trattativa a mano");
check("passata la partenza la scelta resta", now({ ...a, start_date: "2026-12-10" }, row(a, "inviato")), "inviato a mano");
const paid = trip();
check("a mano dopo un incasso", now(paid, row(paid, "perso", { auto_key: autoKey(autoPhase(paid, "2026-12-15")) }), "2026-12-15"), "perso a mano");

// L'elenco: varianti, giorni, prezzi
const build = (trips: SalesTrip[], sales: SalesRow[] = [], income: { trip_id: string; paid_date: string }[] = []) =>
  buildQuotes({ trips, sales, income, clients: new Map([["c1", "Mario Rossi"]]), today: TODAY });
const v1 = trip({ group_id: "g", price_amount: 1000, created_at: at(1) });
const v2 = trip({ group_id: "g", price_amount: 2000, created_at: at(2), approval_status: "approved", approval_updated_at: at(20) });
const v3 = trip({ group_id: "g", price_amount: 3000, created_at: at(3) });
check("varianti = un preventivo, con il prezzo di quella scelta", build([v1, v2, v3]).quotes.map((q) => [q.id, q.phase, q.price, q.variants]), [[v2.id, "vinto", 2000, 3]]);
check("varianti tutte perse", build([v1, v3], [row(v1, "perso"), row(v3, "perso")]).quotes.map((q) => [q.id, q.phase]), [[v1.id, "perso"]]);
check("una variante persa, l'altra no", build([v1, v3], [row(v1, "perso")]).quotes.map((q) => [q.id, q.phase]), [[v3.id, "da_inviare"]]);
check("senza cliente", build([trip({ client_id: null })]), { quotes: [], withoutClient: 1 });
const sent = (day: number) => trip({ client_notified_at: at(day) });
check("fermo da 5 giorni", build([sent(18), sent(19)]).quotes.map((q) => [q.days, q.stale]), [[5, true], [4, false]]);
check("il giorno è quello italiano", build([trip({ client_notified_at: "2026-12-22T23:30:00+00:00" })]).quotes[0].days, 0);
check("da inviare non è «da richiamare»", build([trip()]).quotes[0].stale, false);
const gone = build([trip({ client_notified_at: at(2), start_date: "2026-12-20", end_date: "2026-12-22" })]).quotes[0];
check("partenza passata senza esito", [gone.departed, gone.stale], [true, false]);
check("ordine: chi aspetta da più tempo", sortQuotes("inviato", build([sent(18), sent(5), sent(12)]).quotes).map((q) => q.days), [18, 11, 5]);

// Il giorno scelto per richiamare: vale al posto dei 5 giorni
const call = (t: SalesTrip, call_on: string, set = at(20)): CallbackRow => ({ trip_id: t.id, call_on, set_at: set });
const called = (t: SalesTrip, callbacks: CallbackRow[], sales: SalesRow[] = [], more: SalesTrip[] = []) => {
  const [q] = buildQuotes({ trips: [t, ...more], sales, income: [], clients: new Map(), today: TODAY, callbacks }).quotes;
  return [q.callOn, q.stale];
};
const longAgo = sent(2);
check("data futura: non è da richiamare, anche se fermo da 21 giorni", called(longAgo, [call(longAgo, "2026-12-30")]), ["2026-12-30", false]);
check("è arrivato il giorno", called(longAgo, [call(longAgo, TODAY)]), [TODAY, true]);
check("il giorno è passato: resta da richiamare", called(longAgo, [call(longAgo, "2026-12-21")]), ["2026-12-21", true]);
const draft = trip();
check("vale anche per uno da inviare", called(draft, [call(draft, TODAY)]), [TODAY, true]);
const resent = sent(22);
check("richiamato e rimandato quel giorno: data usata", called(resent, [call(resent, "2026-12-22")]), [null, false]);
check("una novità prima del giorno scelto non la cancella", called(resent, [call(resent, "2026-12-30")]), ["2026-12-30", false]);
const sentToday = trip({ client_notified_at: at(23, 9) });
check("data di oggi scelta dopo l'invio di oggi", called(sentToday, [call(sentToday, TODAY, at(23, 11))]), [TODAY, true]);
check("fase cambiata dopo la telefonata: data usata", called(longAgo, [call(longAgo, "2026-12-22")], [row(longAgo, "trattativa", { set_at: at(22, 15) })]), [null, false]);
check("chiuso: nessuna data", called(longAgo, [call(longAgo, TODAY)], [row(longAgo, "perso")]), [null, false]);
const past = trip({ client_notified_at: at(2), start_date: "2026-12-20", end_date: "2026-12-22" });
check("partenza passata: nessuna data", called(past, [call(past, TODAY)]), [null, false]);
const w1 = trip({ group_id: "w", client_notified_at: at(2) });
const w2 = trip({ group_id: "w" });
check("varianti: vale la data scelta per ultima", called(w1, [call(w1, TODAY, at(10)), call(w2, "2026-12-30", at(12))], [], [w2]), ["2026-12-30", false]);
const say = (iso: string, lang: "it" | "en" = "it") => callText(makeT(SALES_TEXTS, lang), iso, TODAY, lang === "it" ? "it-IT" : "en-GB");
check("testo", [say("2026-12-30"), say(TODAY), say("2026-12-21"), say("2027-01-12", "en")], ["Da richiamare il 30 dicembre", "Da richiamare oggi", "Da richiamare, era per il 21 dicembre", "Follow up on 12 January 2027"]);
const home = (iso: string, n = 1) => quotesBriefing(buildQuotes({ trips: [longAgo, ...(n > 1 ? [sent(1)] : [])], sales: [], income: [], clients: new Map(), today: TODAY, callbacks: [call(longAgo, iso)] }).quotes, "it", TODAY)[0].text.replace(/«.*?»/, "«X»");
check("Home: il giorno scelto è oggi", home(TODAY), "Oggi è il giorno scelto per richiamare il cliente del preventivo «X».");
check("Home: il giorno scelto è passato", home("2026-12-21"), "Il cliente del preventivo «X» era da richiamare il 21 dicembre.");
check("Home: prima quello con il giorno scelto", home("2026-12-21", 2), "2 preventivi da richiamare. Comincia da «X», il giorno scelto è il 21 dicembre.");

// Il messaggio pronto per il cliente
const who = { name: "Anna Bianchi", agency: "Agenzia Sole", place: "Norvegia", start: "2027-03-28", end: "2027-04-04" };
check("messaggio per un preventivo inviato", followUpMessage(who, "inviato", "it"), {
  subject: "Il suo viaggio: Norvegia",
  text: "Buongiorno Anna Bianchi,\nha avuto modo di vedere la proposta per il suo viaggio (Norvegia, 28 marzo – 4 aprile 2027)? Se ha domande o vuole cambiare qualcosa, siamo a disposizione.\n\nUn cordiale saluto\nAgenzia Sole",
});
check("messaggio in inglese, senza date né nomi", followUpMessage({ name: "", agency: "", place: "Peru", start: null, end: null }, "trattativa", "en").text, "Hello,\nwe are writing about your trip (Peru). If you like, we can talk to settle the last details: when would suit you?\n\nKind regards");

// I numeri
const lost = trip();
const lost2 = trip();
const old = trip();
const won = trip({ approval_status: "approved", approval_updated_at: at(20), price_amount: 5000 });
const all = build([won, lost, lost2, old, trip(), trip({ price_mode: "nessuno", price_amount: null }), sent(2)], [row(lost, "perso", { lost_reason: "prezzo" }), row(lost2, "perso"), row(old, "perso", { set_at: "2025-11-01T10:00:00+00:00" })]).quotes;
check("numeri", salesTotals(all, TODAY), { open: 3, openValue: 2000, openNoPrice: 1, stale: 1, won: 1, wonValue: 5000, lost: 2, rate: 33, reasons: [{ reason: "prezzo", n: 1 }, { reason: null, n: 1 }] });
check("percentuale solo con almeno 3 chiusi", salesTotals(build([won]).quotes, TODAY).rate, null);
check("chiusi: ultimi 12 mesi", closedLastYear(all, TODAY).length, 3);

// Riepilogo in Home
check("Home: nessuno fermo", quotesBriefing(build([trip()]).quotes, "it", TODAY).length, 0);
check("Home: uno", quotesBriefing(build([sent(12)]).quotes, "it", TODAY)[0].text.replace(/«.*?»/, "«X»"), "Il preventivo «X» (Mario Rossi) è fermo da 11 giorni: è ora di richiamare.");
check("Home: più di uno", quotesBriefing(build([sent(12), sent(2)]).quotes, "en", TODAY)[0].href, "/dashboard/preventivi?vista=richiamare");

// Le domande a Zefiro (senza AI)
const ask = (text: string) => {
  const i = parseCommand(text);
  return i.kind === "query" ? `${i.q}${i.quotes ? `:${i.quotes}` : ""}` : i.kind === "page" ? i.key : i.kind;
};
for (const [text, want] of [
  ["preventivi", "quotes"], ["vai ai preventivi", "quotes"], ["open quotes", "quotes:aperti"], ["preventivi da richiamare", "quotes:richiamare"], ["quali preventivi sono fermi?", "quotes:richiamare"],
  ["preventivi in trattativa", "quotes:trattativa"], ["preventivi in attesa di risposta", "quotes:inviato"], ["preventivi da inviare", "quotes:da_inviare"], ["preventivi confermati", "quotes:vinto"], ["preventivi non confermati", "quotes:perso"], ["quotes not confirmed", "quotes:perso"], ["preventivi persi", "quotes:perso"],
  ["quanti preventivi ho aperti", "quotes:aperti"], ["quotes to follow up", "quotes:richiamare"], ["preventivo rapido", "quickQuotes"], ["apri i preventivi rapidi", "quickQuotes"], ["quick quote", "quickQuotes"], ["viaggi in attesa di approvazione", "tripsPending"], ["viaggi", "trips"],
] as const) check(`Zefiro: «${text}»`, ask(text), want);

console.log(failed ? `${failed} controlli NON superati.` : "Fasi di vendita: tutti i controlli superati.");
process.exit(failed ? 1 : 0);
