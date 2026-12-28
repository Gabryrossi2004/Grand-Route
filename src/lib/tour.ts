// Giro guidato di Zefiro per le agenzie: le tappe, i dati di esempio e quando parte da solo.
import { DEMO_CLIENT_SUFFIX_EN, DEMO_TRIP_PREFIX_EN, tourStepsEn } from "./tour.en";

export { DEMO_CLIENT_SUFFIX_EN, DEMO_TRIP_PREFIX_EN };

// Il giro parte da solo per chi si registra dopo questa data (la vecchia lista «Per iniziare» per le agenzie non c'è più).
// (Si può rifare in ogni momento da Account → «Rifai il giro con Zefiro».)
export const TOUR_FROM = "2026-11-30T00:00:00Z";

export function tourStartsAutomatically(createdAt: string | null | undefined, seen: boolean | null | undefined): boolean {
  if (seen) return false;
  if (!createdAt) return false;
  return new Date(createdAt).getTime() >= new Date(TOUR_FROM).getTime();
}

// I dati di esempio si riconoscono dal nome, così alla fine si possono cancellare senza toccare quelli veri
export const DEMO_CLIENT_SUFFIX = " (esempio)";
export const DEMO_TRIP_PREFIX = "Esempio: ";

export type TourStep = {
  id: string;
  title: string;
  text: string;
  // Punti di approfondimento, mostrati come elenco sotto il testo
  points?: string[];
  // Pagina in cui avviene la tappa: un percorso, oppure ":trip" / ":client" per il viaggio o il cliente creati nel giro
  route?: string;
  // Elemento da mettere in evidenza (selettore CSS); se non si trova, Zefiro parla al centro dello schermo
  target?: string;
  // info: «Avanti»; submit: l'utente compila e preme il pulsante vero, la tappa finisce quando la pagina cambia
  // click: l'utente preme un pulsante della pagina (o lo preme Zefiro); la tappa va avanti quando compare l'elemento `done`
  kind?: "info" | "submit" | "click";
  done?: string;
  clickLabel?: string;
  fill?: { selector: string; value: string }[];
  // Versione breve del testo per il telefono (il fumetto deve lasciare spazio al modulo)
  shortText?: string;
  // Testo del pulsante «invia» dentro il fumetto di Zefiro (nel caso il pulsante vero fosse coperto o fuori vista)
  submitLabel?: string;
  // La tappa ha senso solo se nel giro è stato creato un viaggio (o un cliente)
  needs?: "trip" | "client";
  // Solo per i titolari di un account aziendale
  only?: "titolare-azienda";
  // Tappa finale: scelta sui dati di esempio
  final?: boolean;
  mood?: "idle" | "happy" | "thinking";
};

// hiddenRoutes: pagine delle funzioni spente in Impostazioni → Funzioni del gestionale (le loro tappe si saltano)
export type TourOptions = { titolareAzienda: boolean; hiddenRoutes?: string[] };

export const agencyTourSteps = (name?: string): TourStep[] => [
  {
    id: "welcome",
    mood: "happy",
    title: name ? `Ciao ${name}, sono Zefiro` : "Ciao, sono Zefiro",
    text: "Sono l'assistente di Grand Route. In una decina di minuti ti mostro il gestionale pagina per pagina e proviamo insieme le cose principali: creiamo un cliente e un viaggio di esempio, lo pubblichiamo e vediamo cosa riceve il cliente.",
    points: [
      "I dati di esempio, alla fine, li cancelli con un clic.",
      "Puoi saltare quando vuoi e rifare il giro da Account → «Rifai il giro con Zefiro».",
      "Mi puoi trascinare dove preferisci; il fumetto si sposta dalla riga in alto.",
    ],
  },
  {
    id: "briefing",
    route: "/dashboard",
    target: '[data-tour="briefing"]',
    title: "Il briefing di ogni giorno",
    text: "Ogni giorno qui ti preparo il riassunto di cosa merita attenzione, così non devi aprire i viaggi uno per uno.",
    points: [
      "Viaggi: partenze vicine, itinerari ancora preliminari, documenti e visti che mancano, riconferme ai fornitori.",
      "Contabilità: incassi da ricevere, pagamenti ai fornitori, fatture da pagare o da emettere.",
      "Le cose urgenti sono in rosso: tocca una riga e ti porto dove serve.",
    ],
  },
  {
    id: "departures",
    route: "/dashboard",
    target: '[data-tour="departures"]',
    title: "Prossime partenze",
    text: "Qui vedi i viaggi che partono a breve, con i giorni che mancano: toccane uno per aprirne la scheda.",
    points: [
      "Accanto ci sono i promemoria segnati nei viaggi, con la scadenza.",
      "In cima alla Home, «Statistiche» mostra partenze e incassi mese per mese, destinazioni più vendute e clienti più fedeli.",
    ],
  },
  {
    id: "calendar",
    route: "/dashboard",
    target: '[data-tour="calendar"]',
    title: "Il calendario delle partenze",
    text: "Tutti i viaggi del mese a colpo d'occhio, ognuno dalla partenza al rientro. Ti aiuta a vedere i periodi pieni e a non sovrapporre partenze seguite dalla stessa persona.",
  },
  {
    id: "menu",
    route: "/dashboard",
    target: '[data-tour="nav"]',
    title: "Il menu in alto",
    text: "Da qui raggiungi ogni parte del gestionale. Tra poco le visitiamo una per una.",
    points: [
      "Home, Viaggi e Operativo: il lavoro di tutti i giorni.",
      "Messaggi: la chat con i clienti e la Posta con i partner.",
      "Anagrafiche: clienti, fornitori, ordini e fatture dei fornitori.",
      "Risorse: l'Atlante dei paesi e la tua Libreria.",
      "Community: la bacheca tra agenzie e i Partner verificati.",
      "Account: impostazioni, team, guida e questo giro.",
    ],
  },
  {
    id: "client-new",
    route: "/dashboard/clients/new",
    target: "main form",
    kind: "submit",
    mood: "thinking",
    title: "Creiamo un cliente",
    text: "Ogni cliente ha la sua scheda con contatti, documenti e viaggi. Bastano nome ed email: il resto (passaporto, residenza, codice fiscale) lo completi quando serve, per esempio per un visto.",
    points: [
      "Con l'email il cliente potrà entrare nell'area clienti e vedere da solo i suoi viaggi.",
      "Premi «Compila per me» per un cliente di fantasia (o scrivi tu), poi «Crea cliente».",
    ],
    submitLabel: "Crea cliente",
    shortText: "Bastano nome ed email. Premi «Compila per me» (o scrivi tu) e poi «Crea cliente».",
    fill: [
      { selector: "#full_name", value: "Anna Verdi (esempio)" },
      { selector: "#email", value: "anna.verdi@esempio.it" },
      { selector: "#phone", value: "333 123 4567" },
    ],
  },
  {
    id: "client-card",
    route: ":client",
    needs: "client",
    target: '[data-tour="client-form"]',
    mood: "happy",
    title: "La scheda del cliente",
    text: "Il cliente è creato. Qui modifichi i suoi dati quando vuoi; più sotto trovi il programma fedeltà e tutti i viaggi di questa persona.",
    points: [
      "Passaporto con la scadenza: ti avviso io se scade prima del rientro.",
      "I dati dei documenti sono protetti: li vedete solo tu e il tuo team.",
      "«Vedi come questo cliente», in alto, ti mostra la sua area riservata così come la vede lui.",
    ],
  },
  {
    id: "trip-new",
    route: "/dashboard/trips/new",
    target: "main form",
    kind: "submit",
    mood: "thinking",
    title: "Ora un viaggio",
    text: "Il viaggio contiene tutto: itinerario, servizi, pagamenti e il link per il cliente. Basta un titolo; se metti le date, preparo già tutti i giorni dell'itinerario.",
    points: [
      "Lo colleghi al cliente dal campo «Cliente»: per l'esempio scelgo Anna.",
      "Più in alto puoi farlo scrivere a me: incolli la richiesta del cliente, oppure parti da una proposta pronta della Libreria.",
      "Premi «Compila per me» e poi «Crea viaggio».",
    ],
    submitLabel: "Crea viaggio",
    shortText: "Basta un titolo. Premi «Compila per me» e poi «Crea viaggio».",
    fill: [
      { selector: "#title", value: "Esempio: Roma in 4 giorni" },
      { selector: "#destination", value: "Roma" },
      { selector: "#client_id", value: "(esempio)" },
    ],
  },
  {
    id: "trip-cover",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="trip-cover"]',
    mood: "happy",
    title: "La scheda del viaggio",
    text: "Ecco il viaggio. In alto hai titolo, destinazione, date, il cliente e lo stato: «Bozza» finché non lo pubblichi, poi «preliminare» o «finale».",
    points: [
      "Doppio clic sul titolo per cambiarlo; la foto di copertina si cambia dal pulsante sulla foto.",
      "Il codice del viaggio porta dritto alle sue righe nell'Operativo.",
    ],
  },
  {
    id: "trip-actions",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="trip-actions"]',
    title: "I pulsanti del viaggio",
    text: "Questa barra è il centro di comando del viaggio.",
    points: [
      "Pubblica: rende il viaggio visibile al cliente (lo proviamo tra poco).",
      "Preview: vedi la pagina esattamente come la vedrà il cliente.",
      "Servizi e fornitori: il pannello interno, mai visibile al cliente, con servizi da prenotare, costi, margini e pagamenti.",
      "I tre puntini: «Segna come finale», «Crea variante», «Salva come proposta in Libreria».",
    ],
  },
  {
    id: "trip-details",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="trip-details"]',
    title: "Le sezioni del viaggio",
    text: "Queste sezioni si aprono con un clic e completano il viaggio.",
    points: [
      "Informazioni viaggio: date e uno dei 10 stili grafici.",
      "Budget e totale: il budget del cliente, il netto e il lordo della pratica, e cosa vede il cliente (nessun prezzo, il totale, o costo e commissione).",
      "Chat con il cliente: i suoi messaggi su questo viaggio.",
      "Tariffa & Termini: cosa include e non include la quota; i termini arrivano dalle Impostazioni.",
      "Emergenza: il tasto SOS con il tuo numero, nell'area del cliente. Promemoria: le cose da fare, che ritrovi in Home.",
    ],
  },
  {
    id: "trip-itinerary",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="itinerary-days"]',
    title: "L'itinerario giorno per giorno",
    text: "Il cuore del viaggio, quello che il cliente legge davvero: a sinistra i giorni, accanto le attività di ogni giorno.",
    points: [
      "Aggiungi voli, hotel, transfer, treni, visite, ristoranti e info: ogni tipo ha i suoi campi (numero di volo, conferma dell'hotel…).",
      "Per un volo bastano numero e data: orari e aeroporti li cerco io.",
      "Trascini attività e giorni per riordinarli; doppio clic su un'attività per modificarla.",
      "La Libreria qui accanto conserva le attività che riusi: un clic e sono già scritte.",
    ],
  },
  {
    id: "trip-zefiro",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="itinerary-zefiro"]',
    title: "Io, dentro l'itinerario",
    text: "In questa barra blu ci sono io, con gli strumenti che usano l'intelligenza artificiale.",
    points: [
      "Scrivo l'itinerario da una descrizione o dalla richiesta del cliente.",
      "Controllo il viaggio e segnalo dimenticanze e incoerenze.",
      "Suggerisco attività, scrivo le descrizioni che mancano, traduco in un'altra lingua.",
      "C'è un tetto di spesa al giorno: lo vedi in Impostazioni → Archivio di Zefiro.",
    ],
  },
  {
    id: "trip-docs",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="trip-docs"]',
    title: "Documenti del viaggio",
    text: "Biglietti, voucher, assicurazioni: li carichi qui trascinandoli o scegliendoli dal computer. Il cliente li ritrova nella sua area, sempre a portata di mano anche durante il viaggio.",
  },
  {
    id: "trip-publish",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="publish"]',
    kind: "click",
    done: '[data-tour="public-link"][data-published]',
    clickLabel: "Pubblica per me",
    mood: "thinking",
    title: "Come si manda al cliente",
    text: "Quando l'itinerario è pronto premi questo pulsante verde, «Pubblica»: il viaggio diventa visibile al cliente e compare il suo link. Provaci adesso, oppure lo faccio io.",
    shortText: "Premi «Pubblica»: il viaggio diventa visibile al cliente e compare il suo link.",
  },
  {
    id: "trip-share",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="public-link"]',
    mood: "happy",
    title: "Il link per il cliente",
    text: "Questo è il link da mandare: il cliente vede una pagina con il tuo logo e i tuoi colori, può chiederti modifiche e approvare il viaggio.",
    points: [
      "«Copia link» per mandarlo come preferisci (WhatsApp, email…), oppure «Invia al cliente» e gli scrivo io.",
      "Ogni viaggio nasce «preliminare»: il cliente vede che è una proposta. Quando hai confermato i servizi, dai tre puntini scegli «Segna come finale».",
    ],
    shortText: "Questo è il link da mandare al cliente: lo copi con «Copia link» o premi «Invia al cliente».",
  },
  {
    id: "operativo",
    route: "/dashboard/operativo",
    target: "main h1",
    title: "Operativo",
    text: "La scheda di lavoro di chi segue le partenze: giorno per giorno ogni servizio dei viaggi, con fornitore, responsabile e stato della riconferma.",
    points: [
      "Quando un itinerario diventa «finale», i suoi servizi entrano qui da soli.",
      "Filtri per date o per un solo viaggio, e un calendario.",
      "Colori per stato: nessuna riconferma resta indietro.",
    ],
  },
  {
    id: "suppliers",
    route: "/dashboard/suppliers",
    target: "main h1",
    title: "I tuoi fornitori",
    text: "La rubrica di alberghi, guide, autisti e agenzie locali: li registri una volta e li colleghi ai servizi dei viaggi.",
    points: [
      "Sono divisi per paese e regione: nella scheda di un paese dell'Atlante vedi chi hai in quella zona.",
      "Con l'email del fornitore prepari richieste di disponibilità già scritte.",
      "Quando un Partner di Grand Route accetta una collaborazione, entra qui da solo.",
    ],
  },
  {
    id: "orders",
    route: "/dashboard/ordini",
    target: "main h1",
    title: "Ordini e fatture dei fornitori",
    text: "Con i Partner di Grand Route si lavora con gli ordini di servizio: tu ordini, il fornitore conferma, e ogni cambio di data o prezzo va riconfermato.",
    points: [
      "Il giorno dopo il servizio risulta svolto da solo.",
      "La fattura del fornitore arriva già compilata e collegata all'ordine.",
      "Se hai già un'email di richiesta, la incolli: data, persone e percorso si compilano da soli.",
    ],
  },
  {
    id: "messages",
    route: "/dashboard/messages",
    target: "main h1",
    title: "Messaggi dei clienti",
    text: "Qui leggi e rispondi alla chat dei clienti, viaggio per viaggio, con il contatore dei messaggi non letti.",
    points: [
      "Il cliente ti scrive dalla sua area, anche durante il viaggio.",
      "In Impostazioni attivi le notifiche automatiche della vigilia, del primo giorno e del rientro.",
    ],
  },
  {
    id: "mail",
    route: "/dashboard/posta",
    target: "main h1",
    title: "Posta con i partner",
    text: "Funziona come un'email, ma resta tutta dentro Grand Route: scrivi ai tuoi partner e ogni ordine di servizio ha la sua conversazione.",
    points: [
      "Allegati, inoltro e la cartella Preferiti.",
      "Posso riassumere una conversazione lunga o preparare una risposta.",
      "Con un team, ogni messaggio ha chi lo segue e si può passare a un collega o a un reparto.",
    ],
  },
  {
    id: "atlante",
    route: "/dashboard/mappamondo",
    target: "main h1",
    title: "L'Atlante",
    text: "Una guida a 215 paesi e alle regioni italiane, per proporre bene anche le mete che conosci meno.",
    points: [
      "Documenti e visti, moneta, fuso e il clima zona per zona, mese per mese.",
      "Luoghi, esperienze, piatti tipici e itinerari consigliati.",
      "Fai una domanda («Quando conviene andare a Phuket?»): rispondo dalle schede, gratis quando possibile.",
      "Ogni scheda si può condividere con il cliente.",
    ],
  },
  {
    id: "library",
    route: "/dashboard/library",
    target: "main h1",
    title: "La tua Libreria",
    text: "Tutto quello che riusi, diviso in tre schede.",
    points: [
      "Blocchi: le attività salvate, come un hotel o una visita guidata.",
      "Itinerari: i tuoi programmi completi, per paese. Da uno nasce un nuovo viaggio con un clic.",
      "Stili: il tuo modo di scrivere, che seguo quando preparo un itinerario.",
    ],
  },
  {
    id: "community",
    route: "/dashboard/community",
    target: "main h1",
    title: "Community e Partner",
    text: "La bacheca tra agenzie: domande, recensioni di fornitori e chat, in gruppi aperti o su invito. I clienti non la vedono.",
    points: [
      "Da Community → Partner trovi guide, autisti, strutture e agenzie locali verificati in ogni paese.",
      "Scrivi come parli («guida Kyoto», «transfer Sicilia») e trovi chi fa al caso tuo.",
      "Proponi una collaborazione: i dati entrano nelle rubriche di entrambi.",
    ],
  },
  {
    id: "team",
    only: "titolare-azienda",
    route: "/dashboard/team",
    target: "main h1",
    title: "Il tuo team",
    text: "Se lavori con dei colleghi li inviti da qui, ognuno con un ruolo: Operativo, Contabilità o Booking.",
    points: [
      "Ognuno vede il suo lavoro; tu, da titolare, vedi tutto.",
      "In «Interni e smistamento» decidi chi segue la posta, chi riceve le riconferme e chi sostituisce chi in ferie.",
      "Il «Registro delle modifiche» dice chi ha cambiato cosa e quando.",
    ],
  },
  {
    id: "settings",
    route: "/dashboard/settings",
    target: "main h1",
    title: "Le tue impostazioni",
    text: "Le scelte da fare una volta sola, che poi valgono per tutti i viaggi.",
    points: [
      "Logo, colori e nome dell'agenzia: il cliente li vede nelle sue pagine.",
      "Termini e Condizioni standard e il numero di emergenza per il tasto SOS.",
      "Messaggi automatici ai clienti e programma fedeltà con offerte riservate.",
      "Le scelte su di me: costume, dimensioni e quanto posso lavorare ogni giorno.",
      "Da Account: le funzioni che usi (agenzia o tour operator), il tema dei colori e, solo per te, vista compatta, menu, pagina di partenza e lingua.",
    ],
  },
  {
    id: "help",
    mood: "happy",
    title: "Quando ti serve aiuto",
    text: "Finito il giro torno piccolo, nel punto in cui mi lasci. Cliccami da qualsiasi pagina e ti aiuto proprio su quella.",
    points: [
      "In Account → «Guida all'uso» ogni funzione è spiegata con le immagini.",
      "Il giro lo rifai quando vuoi: Account → «Rifai il giro con Zefiro».",
    ],
  },
  {
    id: "finish",
    final: true,
    mood: "happy",
    title: "Il giro è finito",
    text: "Adesso tocca a te. Se vuoi, tengo il cliente e il viaggio di esempio per fare pratica, oppure li cancello subito. Se il viaggio di esempio è pubblicato, cancellandolo sparisce anche il suo link.",
  },
];

// Stesse tappe con i testi inglesi (tour.en.ts); i valori di esempio inglesi usano « (sample)» / «Sample: »
export function localizedTourSteps(name: string | undefined, lang: "it" | "en"): TourStep[] {
  const steps = agencyTourSteps(name);
  if (lang !== "en") return steps;
  const en = tourStepsEn(name);
  return steps.map((s) => {
    const e = en[s.id];
    if (!e) return s;
    return {
      ...s,
      title: e.title,
      text: e.text,
      points: e.points ?? s.points,
      shortText: e.shortText ?? s.shortText,
      submitLabel: e.submitLabel ?? s.submitLabel,
      clickLabel: e.clickLabel ?? s.clickLabel,
      fill: s.fill && e.fill ? s.fill.map((f, i) => ({ ...f, value: e.fill?.[i] ?? f.value })) : s.fill,
    };
  });
}

export const isDemoClientName = (n: string) => n.endsWith(DEMO_CLIENT_SUFFIX) || n.endsWith(DEMO_CLIENT_SUFFIX_EN);
export const isDemoTripTitle = (t: string) => t.startsWith(DEMO_TRIP_PREFIX) || t.startsWith(DEMO_TRIP_PREFIX_EN);

export function buildTourSteps(opts: TourOptions, name?: string, lang: "it" | "en" = "it"): TourStep[] {
  const hidden = opts.hiddenRoutes ?? [];
  const isHidden = (route?: string) => !!route && hidden.some((h) => route === h || route.startsWith(`${h}/`));
  return localizedTourSteps(name, lang).filter((s) => (!s.only || opts.titolareAzienda) && !isHidden(s.route));
}
