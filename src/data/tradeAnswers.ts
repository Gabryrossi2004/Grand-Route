import type { TradeId } from "@/lib/zefiroTrade";
import { TRADE_1 } from "./tradeAnswers1";
import { TRADE_2 } from "./tradeAnswers2";
import { TRADE_3 } from "./tradeAnswers3";

// Le risposte del mestiere (solo server, in italiano): scritte da noi, senza AI. Nate dalle 1000 domande di Gabriele (31/12/2026).
// Regole: docs/ZEFIRO-MESTIERE.md. In breve: Zefiro consiglia e l'agenzia decide; mai prezzi, disponibilità, orari o regole di ingresso
// inventati; dove una cosa può cambiare si dice dove verificarla; niente consigli medici, legali o fiscali; sul passaporto nessun giudizio.

/** Argomenti delle nostre schede paese che si aggiungono da soli quando la domanda nomina un posto. */
export type FactId = "clima" | "sicurezza" | "valigia" | "usanze" | "divieti" | "acqua" | "salute" | "emergenze" | "moneta" | "mance" | "prese" | "frasi" | "prenotare" | "cucina" | "vedere" | "trasporti" | "bambini" | "orari" | "documenti" | "errori" | "acquisti";
export type TradePage = "nuovo" | "preventivi" | "rapidi" | "home" | "viaggi" | "clienti";
export type TradeAnswer = {
  /** risposta breve, quella che si legge con il cliente davanti */
  s: string;
  /** «Approfondisci»: una riga per punto */
  m: string;
  /** dalla scheda del paese: c = subito, cm = sotto «Approfondisci» */
  c?: FactId[];
  cm?: FactId[];
  /** testo pronto da copiare. {p} = il posto con l'articolo («la Thailandia»); tra parentesi quadre quello che completa l'agente */
  copy?: string;
  go?: TradePage[];
};

/** Queste non hanno un testo fisso: la risposta la compone src/lib/zefiroTradeAnswer.ts con i dati dei paesi. */
export type ComposedId = "richiesta" | "idee" | "dove_mando" | "meta_economica" | "weekend" | "senza_folla" | "confronto_mete" | "glossario";

export const TRADE_ANSWERS: Record<Exclude<TradeId, ComposedId>, TradeAnswer> = { ...TRADE_1, ...TRADE_2, ...TRADE_3 };

/** «cosa vuol dire allotment?»: parole del mestiere. La chiave è come la scrive chi chiede, già ripulita da norm(). */
export const GLOSSARY: [keys: string, text: string][] = [
  ["pax", "Pax: persone, passeggeri. «2 pax» vuol dire due persone."],
  ["allotment", "Allotment: camere o posti che un fornitore tiene riservati per te fino a una data. Entro il «release» li confermi o li restituisci senza penali."],
  ["release", "Release: la data entro cui restituire i posti o le camere che tieni in allotment. Dopo, di solito li paghi."],
  ["open jaw", "Open jaw: si arriva in una città e si riparte da un'altra, con un solo biglietto. Utile per non tornare indietro."],
  ["stopover", "Stopover: una sosta di oltre 24 ore nella città dello scalo. A volte la compagnia la permette senza cambiare tariffa."],
  ["layover", "Layover: lo scalo breve tra due voli, di solito sotto le 24 ore."],
  ["pnr", "PNR: il codice della prenotazione, di solito sei lettere o numeri. Serve per gestire il volo e fare il check-in."],
  ["e ticket|eticket", "E-ticket: il biglietto elettronico. Il suo numero (13 cifre) prova che il biglietto è stato emesso, non solo prenotato."],
  ["voucher", "Voucher: il documento che il cliente presenta per avere un servizio già pagato: hotel, transfer, escursione."],
  ["dmc", "DMC (Destination Management Company): l'agenzia sul posto che organizza hotel, guide, transfer ed escursioni per te. In Italia si dice anche corrispondente."],
  ["tour operator", "Tour operator: chi organizza il viaggio e lo vende con il proprio marchio, da solo o tramite le agenzie. È l'organizzatore responsabile del pacchetto."],
  ["fit", "FIT: viaggiatori individuali, non in gruppo. Un «programma FIT» è su misura o a date libere."],
  ["ro", "RO (room only): solo camera, senza pasti."],
  ["bb", "BB (bed and breakfast): camera e colazione."],
  ["hb|mezza pensione", "HB, mezza pensione: colazione e un pasto, di solito la cena. Bevande da verificare."],
  ["fb|pensione completa", "FB, pensione completa: colazione, pranzo e cena. Bevande da verificare."],
  ["ai|all inclusive", "AI, tutto compreso: pasti, spuntini e bevande secondo le regole dell'hotel. Fatti mandare l'elenco: cambia molto da uno all'altro."],
  ["early check ?in", "Early check-in: entrare in camera prima dell'orario normale. Di solito è su richiesta e non garantito, salvo pagamento."],
  ["late check ?out", "Late check-out: lasciare la camera dopo l'orario normale. Su richiesta, spesso con un supplemento."],
  ["day use", "Day use: camera d'hotel solo per alcune ore del giorno, senza notte. Comoda prima di un volo serale."],
  ["no show", "No show: il cliente non si presenta senza avvisare. In hotel di solito si paga la penale, in aereo si possono perdere anche i voli successivi."],
  ["overbooking", "Overbooking: venduti più posti o camere di quelli che ci sono. In aereo chi resta a terra contro la sua volontà ha diritto a un altro volo e a una compensazione."],
  ["overtourism", "Overtourism: troppi visitatori nello stesso posto e nello stesso momento, con danni per chi ci vive e per chi viaggia."],
  ["codeshare|code share", "Codeshare: compri il volo da una compagnia ma vola un'altra. Guarda «operated by»: spesso check-in e bagaglio seguono chi vola."],
  ["charter", "Charter: volo noleggiato da uno o più tour operator, con orari e regole propri. Le modifiche sono più difficili che su un volo di linea."],
  ["net rate|tariffa netta", "Tariffa netta: il prezzo che paghi tu al fornitore, senza commissione. Il tuo guadagno lo aggiungi sopra."],
  ["markup|mark up", "Markup, o ricarico: la percentuale che aggiungi al netto per arrivare al prezzo di vendita. Attenzione: il 20% di ricarico sul netto non è il 20% di commissione sul lordo."],
  ["rooming list", "Rooming list: l'elenco con nomi, tipo di camera e chi dorme con chi. L'hotel la vuole di solito qualche settimana prima."],
  ["supplemento singola", "Supplemento singola: quanto paga in più chi dorme da solo in una camera calcolata per due."],
  ["dbl", "DBL: camera doppia, di solito con letto matrimoniale."],
  ["twn", "TWN (twin): camera doppia con due letti separati."],
  ["dus", "DUS: camera doppia usata da una persona sola."],
  ["sgl", "SGL: camera singola."],
  ["trp", "TRP: camera tripla. Il terzo letto può essere aggiunto o un divano: chiedi."],
  ["gds", "GDS: i sistemi di prenotazione che usano le agenzie per voli, hotel e auto, come Amadeus, Sabre e Travelport."],
  ["bsp", "BSP: il sistema con cui le agenzie IATA pagano i biglietti alle compagnie aeree, con scadenze fisse."],
  ["iata", "IATA: l'associazione internazionale delle compagnie aeree. Un'agenzia accreditata IATA può emettere direttamente i biglietti. Si chiamano IATA anche i codici degli aeroporti, come FCO."],
  ["low cost", "Low cost: compagnia con tariffa base bassa e quasi tutto il resto a parte: bagaglio, posto, imbarco prioritario."],
  ["opzione", "Opzione: posto o camera bloccati per te fino a una data, senza pagare. Se non confermi in tempo si perde."],
  ["repeater", "Repeater: il cliente che torna nella stessa meta, nello stesso hotel o con la stessa agenzia."],
  ["incentive", "Incentive: viaggio premio che un'azienda offre a dipendenti o clienti."],
  ["fam trip", "Fam trip: viaggio per far conoscere una destinazione agli agenti, organizzato da enti del turismo o tour operator."],
  ["incoming", "Incoming: chi accoglie viaggiatori che arrivano nel paese. Il contrario di outgoing."],
  ["outgoing", "Outgoing: chi vende viaggi verso l'estero o fuori dalla propria zona."],
  ["self drive|fly and drive|fly e drive", "Fly & drive, o self drive: volo e auto a noleggio, con hotel già prenotati lungo il percorso."],
  ["quota gestione pratica", "Quota gestione pratica: la cifra fissa che il tour operator o l'agenzia chiede per aprire la pratica. Di solito non si rimborsa."],
  ["ztl", "ZTL: zona a traffico limitato. Chi entra in auto senza permesso prende la multa, anche con l'auto a noleggio."],
  ["esta", "ESTA: l'autorizzazione elettronica per entrare negli Stati Uniti senza visto, anche solo in transito. Si chiede sul sito ufficiale del governo americano."],
  ["eta", "ETA: autorizzazione elettronica di viaggio che alcuni paesi chiedono a chi non ha bisogno del visto. Attenzione: nei programmi di volo ETA vuol dire anche «ora prevista di arrivo»."],
  ["evisa|e visa", "eVisa: visto vero e proprio, ma chiesto e ricevuto online. Non è la stessa cosa di una semplice autorizzazione elettronica."],
];
