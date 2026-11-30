// Giro guidato di Zefiro per le agenzie: le tappe, i dati di esempio e quando parte da solo.

// Il giro parte da solo per chi si registra dopo questa data; chi c'era già conserva la vecchia lista «Per iniziare».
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
  // Pagina in cui avviene la tappa: un percorso, oppure ":trip" / ":client" per il viaggio o il cliente creati nel giro
  route?: string;
  // Elemento da mettere in evidenza (selettore CSS); se non si trova, Zefiro parla al centro dello schermo
  target?: string;
  // info: «Avanti»; submit: l'utente compila e preme il pulsante vero, la tappa finisce quando la pagina cambia
  kind?: "info" | "submit";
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

export type TourOptions = { titolareAzienda: boolean };

export const agencyTourSteps = (name?: string): TourStep[] => [
  {
    id: "welcome",
    mood: "happy",
    title: name ? `Ciao ${name}, sono Zefiro` : "Ciao, sono Zefiro",
    text: "Ti faccio fare il giro del gestionale e proviamo le cose insieme, con dei dati di esempio che alla fine puoi cancellare con un clic. Se hai fretta, puoi saltare quando vuoi.",
  },
  {
    id: "briefing",
    route: "/dashboard",
    target: '[data-tour="briefing"]',
    title: "Il tuo briefing di ogni giorno",
    text: "Questo è il mio briefing: ti dico cosa merita attenzione oggi, dalle partenze vicine ai pagamenti da incassare, ai documenti che mancano e alle riconferme da fare.",
  },
  {
    id: "menu",
    route: "/dashboard",
    target: '[data-tour="nav"]',
    title: "Il menu in alto",
    text: "Da qui raggiungi tutto: Viaggi, Anagrafiche (clienti e fornitori), Operativo, Posta, la Community con i Partner e il tuo Account. Lo guardiamo un pezzo alla volta.",
  },
  {
    id: "client-new",
    route: "/dashboard/clients/new",
    target: "main form",
    kind: "submit",
    mood: "thinking",
    title: "Creiamo un cliente",
    text: "Ogni cliente ha la sua scheda con contatti, documenti e viaggi. Premi «Compila per me» per usare un nome di fantasia (o scrivine uno tu), poi premi «Crea cliente» (anche da qui sotto).",
    submitLabel: "Crea cliente",
    shortText: "Premi «Compila per me» (o scrivi tu un nome) e poi «Crea cliente».",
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
    target: "main h1",
    mood: "happy",
    title: "Ecco la scheda del cliente",
    text: "Questa è la scheda: dati anagrafici, passaporto con la scadenza, documenti e tutti i viaggi di quella persona. Il cliente può anche avere la sua area riservata.",
  },
  {
    id: "trip-new",
    route: "/dashboard/trips/new",
    target: "main form",
    kind: "submit",
    mood: "thinking",
    title: "Ora un viaggio",
    text: "Qui si crea un viaggio. Puoi anche farmelo scrivere: incolla la richiesta del cliente e preparo l'itinerario. Per adesso premi «Compila per me» e poi «Crea viaggio» (anche da qui sotto).",
    submitLabel: "Crea viaggio",
    shortText: "Premi «Compila per me» e poi «Crea viaggio». Posso anche scrivere l'itinerario io, da una richiesta.",
    fill: [
      { selector: "#title", value: "Esempio: Roma in 4 giorni" },
      { selector: "#destination", value: "Roma" },
    ],
  },
  {
    id: "trip-cover",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="trip-cover"]',
    mood: "happy",
    title: "La scheda del viaggio",
    text: "In alto trovi il titolo, le date, il cliente e i riquadri per servizi, fornitori e pagamenti: quanto costa, quanto incassi e quanto hai già pagato.",
  },
  {
    id: "trip-itinerary",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="itinerary"]',
    title: "L'itinerario giorno per giorno",
    text: "Qui costruisci il programma: aggiungi giorni e attività (voli, hotel, visite, transfer), con foto e documenti. Si riordina trascinando, e posso scriverlo io da una descrizione.",
  },
  {
    id: "trip-share",
    route: ":trip",
    needs: "trip",
    target: '[data-tour="public-link"]',
    title: "Mandalo al cliente",
    text: "Quando è pronto, lo pubblichi e mandi il link: il cliente vede una pagina con il tuo logo e i tuoi colori, può chiederti modifiche e approvarlo dall'area clienti.",
  },
  {
    id: "operativo",
    route: "/dashboard/operativo",
    target: "main h1",
    title: "Operativo",
    text: "La scheda di lavoro per chi segue le partenze: ogni giorno vedi i servizi da confermare, con colori per stato, filtri e un calendario. Quando un viaggio diventa «finale» i servizi ci entrano da soli.",
  },
  {
    id: "suppliers",
    route: "/dashboard/suppliers",
    target: "main h1",
    title: "I tuoi fornitori",
    text: "Alberghi, guide, autisti, agenzie locali: li registri una volta e li ritrovi nei servizi dei viaggi. Per paese e regione, con i contatti sempre a portata di mano.",
  },
  {
    id: "mail",
    route: "/dashboard/posta",
    target: "main h1",
    title: "Posta con i partner",
    text: "Come un'email, ma tutta dentro Grand Route: scrivi ai tuoi partner, ogni ordine di servizio ha la sua conversazione, e io posso riassumere o preparare una risposta.",
  },
  {
    id: "community",
    route: "/dashboard/community",
    target: "main h1",
    title: "Community e Partner",
    text: "Nella Community ti confronti con altre agenzie. Dal menu, sotto Community, trovi anche i Partner: guide, autisti e strutture verificati, a cui ordinare servizi e da cui ricevere la fattura già compilata.",
  },
  {
    id: "team",
    only: "titolare-azienda",
    route: "/dashboard/team",
    target: "main h1",
    title: "Il tuo team",
    text: "Se lavori con dei colleghi li inviti da qui, con un ruolo. Poi decidi chi segue la posta, chi riceve le riconferme e chi sostituisce chi in ferie.",
  },
  {
    id: "settings",
    route: "/dashboard/settings",
    target: "main h1",
    title: "Le tue impostazioni",
    text: "Qui metti logo e colori dell'agenzia, i termini di vendita, i messaggi automatici ai clienti e le scelte su di me: costume, dimensioni e quanto posso lavorare ogni giorno.",
  },
  {
    id: "finish",
    final: true,
    mood: "happy",
    title: "Il giro è finito",
    text: "Adesso tocca a te. Se vuoi, tengo il cliente e il viaggio di esempio per fare pratica, oppure li cancello subito. Io resto qui in basso: trascinami dove ti piace e cliccami quando ti serve una mano.",
  },
];

export function buildTourSteps(opts: TourOptions, name?: string): TourStep[] {
  return agencyTourSteps(name).filter((s) => !s.only || opts.titolareAzienda);
}
