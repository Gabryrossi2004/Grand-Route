// Rete professionale del turismo: i tipi di attività e i dati che chiediamo a ciascuno.
// Le stesse definizioni servono alla pagina di registrazione, al profilo e al controllo sul server.

export const BUSINESS_KINDS = [
  "agenzia", "tour_operator", "dmc",
  "autista", "barche", "cibo_vino", "natura_sport", "cultura", "guida", "struttura", "servizi",
  "esperienze", "altro",
] as const;
export type BusinessKind = (typeof BUSINESS_KINDS)[number];

// Chi vende ai clienti (o alle agenzie): usa il gestionale. Gli altri sono fornitori e usano solo la Rete.
export const TRADE_KINDS: BusinessKind[] = ["agenzia", "tour_operator", "dmc"];
export const isBusinessKind = (v: unknown): v is BusinessKind => typeof v === "string" && (BUSINESS_KINDS as readonly string[]).includes(v);
export const isTradeKind = (k: string | null | undefined): boolean => !k || TRADE_KINDS.includes(k as BusinessKind);

export type KindInfo = {
  label: string;
  short: string; // una riga per la scelta
  icon: "briefcase" | "building" | "map" | "compass" | "car" | "hotel" | "mountain" | "shapes" | "ship" | "wine" | "palette" | "camera";
};

// Le famiglie di fornitori. I valori interni («autista», «guida», «struttura») restano quelli di sempre perché
// sono già salvati nei profili: cambiano solo i nomi che si vedono. «esperienze» resta per i profili che esistono già.
export const KIND_INFO: Record<BusinessKind, KindInfo> = {
  agenzia: { label: "Agenzia di viaggi", short: "Vendi viaggi ai clienti finali", icon: "briefcase" },
  tour_operator: { label: "Tour operator", short: "Costruisci pacchetti e li vendi alle agenzie", icon: "building" },
  dmc: { label: "Agenzia locale (DMC)", short: "Organizzi i servizi sul posto per conto di agenzie e tour operator", icon: "map" },
  autista: { label: "Trasporti", short: "Transfer, noleggio con conducente, bus, noleggio di auto, moto e bici", icon: "car" },
  barche: { label: "Barche e mare", short: "Noleggio con o senza skipper, charter, gite in barca, taxi boat", icon: "ship" },
  cibo_vino: { label: "Cibo e vino", short: "Cantine, tartufo, cooking class, chef privati, caseifici, food tour", icon: "wine" },
  natura_sport: { label: "Natura e sport", short: "Escursioni a piedi, bici, cavallo, canyoning, kayak, safari", icon: "mountain" },
  cultura: { label: "Cultura e artigianato", short: "Botteghe artigiane, laboratori con lezione, musei e siti per gruppi", icon: "palette" },
  guida: { label: "Guide e accompagnatori", short: "Guide turistiche, tour leader, interpreti", icon: "compass" },
  struttura: { label: "Dove stare e mangiare", short: "Hotel, agriturismi, glamping, rifugi, ristoranti per gruppi, enoteche", icon: "hotel" },
  servizi: { label: "Foto e assistenza ai viaggiatori", short: "Fotografi, videomaker, assistenza in aeroporto", icon: "camera" },
  esperienze: { label: "Esperienze (altre)", short: "Altre esperienze e attività", icon: "mountain" },
  altro: { label: "Altro fornitore", short: "Un altro servizio per i viaggiatori", icon: "shapes" },
};

// Come si presentano alla registrazione: chi vende viaggi e chi offre servizi. Il vecchio «esperienze» non si sceglie più.
export const KIND_GROUPS: { title: string; kinds: BusinessKind[] }[] = [
  { title: "Vendo viaggi", kinds: ["agenzia", "tour_operator", "dmc"] },
  { title: "Offro servizi ai viaggiatori", kinds: ["autista", "barche", "cibo_vino", "natura_sport", "cultura", "guida", "struttura", "servizi", "altro"] },
];
export const SELECTABLE_KINDS: BusinessKind[] = KIND_GROUPS.flatMap((g) => g.kinds);

export const kindLabel = (k: string | null | undefined) => (k && isBusinessKind(k) ? KIND_INFO[k].label : "Professionista");

import { MONTHS_IT } from "@/lib/orders/context";

export type FieldDef = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "date" | "chips";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
  // Il campo compare (e vale come obbligatorio) solo per certe scelte di un altro campo a tendina del modulo.
  // Senza scelta fatta, «notIn» lo mostra: così i profili esistenti non perdono nulla.
  showWhen?: { key: string; in?: string[]; notIn?: string[] };
};

// Un campo è visibile? «get» dà il valore scelto in un altro campo (chiave senza prefisso kd_)
export function fieldVisible(f: FieldDef, get: (key: string) => string): boolean {
  if (!f.showWhen) return true;
  const v = get(f.showWhen.key);
  if (f.showWhen.in) return f.showWhen.in.includes(v);
  if (f.showWhen.notIn) return !f.showWhen.notIn.includes(v);
  return true;
}

// Il campo a tendina che dice «che cosa fai» in ogni famiglia: finisce anche tra le etichette dell'elenco, così la ricerca lo trova
export const KIND_TYPE_KEY: Partial<Record<BusinessKind, string>> = {
  autista: "auth_type",
  barche: "service_type",
  cibo_vino: "service_type",
  natura_sport: "service_type",
  cultura: "service_type",
  guida: "service_type",
  struttura: "structure_type",
  servizi: "service_type",
  esperienze: "activity_type",
};

const INS_HELP = "Dichiarazione tua: Grand Route non verifica le assicurazioni e non è parte di nessuna polizza né dei contratti dei servizi.";
const INS_COMPANY: FieldDef = { key: "ins_company", label: "Compagnia assicurativa", type: "text", required: true, help: INS_HELP };
const INS_POLICY: FieldDef = { key: "ins_policy", label: "Numero di polizza", type: "text", required: true };
const INS_EXPIRY: FieldDef = { key: "ins_expiry", label: "Scadenza della polizza", type: "date", required: true };

const ins = (required: boolean, label = "Assicurazione di responsabilità civile: compagnia", showWhen?: FieldDef["showWhen"]): FieldDef[] => [
  { key: "ins_company", label, type: "text", required, showWhen, help: INS_HELP },
  { key: "ins_policy", label: "Numero di polizza", type: "text", required, showWhen },
  { key: "ins_expiry", label: "Scadenza della polizza", type: "date", required, showWhen },
];

// Mesi in cui il fornitore lavora: gli ordini fuori stagione mostrano un avviso a chi ordina
const MONTHS: FieldDef = { key: "months", label: "Mesi in cui lavori", type: "chips", options: [...MONTHS_IT], help: "Se lavori tutto l'anno, lascia vuoto." };
const WEATHER: FieldDef = { key: "weather", label: "In caso di maltempo", type: "text", placeholder: "Es. si rimanda o si cambia programma", help: "Una riga. Valgono comunque le condizioni del tuo contratto." };

// «Adatto a»: utile per cibo, natura, barche, cultura
const SUITABLE: FieldDef = {
  key: "suitable",
  label: "Adatto a",
  type: "chips",
  options: ["Famiglie con bambini", "Persone con mobilità ridotta", "Gruppi numerosi", "Solo adulti"],
};

// Tipi di struttura che non sono alloggi
const RESTAURANTS = ["Ristorante / trattoria (per gruppi)", "Enoteca / wine bar"];
const DRIVER_WITH_AUTH = ["Noleggio con conducente (NCC)", "Taxi", "Autobus / granturismo", "Transfer privato", "Altro"];
const DRIVER_RENTAL = ["Noleggio auto, moto o scooter", "Noleggio bici ed e-bike", "Volo panoramico o elicottero"];

// Dati propri di ogni attività (si salvano dentro «kind_data»)
export const KIND_FIELDS: Record<BusinessKind, FieldDef[]> = {
  agenzia: [
    { key: "auth_body", label: "Ente che ha rilasciato l'autorizzazione o la SCIA", type: "text", required: true, placeholder: "Es. Regione Lazio, Comune di Roma" },
    { key: "auth_number", label: "Numero o estremi dell'autorizzazione / SCIA", type: "text", required: true },
    { ...INS_COMPANY, label: "Assicurazione di responsabilità civile: compagnia" },
    INS_POLICY,
    INS_EXPIRY,
    { key: "bankruptcy_policy", label: "Garanzia per insolvenza o fallimento (compagnia e numero)", type: "text", help: "Serve se vendi pacchetti turistici." },
  ],
  tour_operator: [
    { key: "auth_body", label: "Ente che ha rilasciato l'autorizzazione o la SCIA", type: "text", required: true, placeholder: "Es. Regione Lombardia" },
    { key: "auth_number", label: "Numero o estremi dell'autorizzazione / SCIA", type: "text", required: true },
    { ...INS_COMPANY, label: "Assicurazione di responsabilità civile: compagnia" },
    INS_POLICY,
    INS_EXPIRY,
    {
      key: "bankruptcy_policy",
      label: "Garanzia per insolvenza o fallimento (compagnia e numero)",
      type: "text",
      required: true,
      help: "Obbligatoria per chi organizza pacchetti turistici.",
    },
    { key: "association", label: "Associazione di categoria (se ne fai parte)", type: "text", placeholder: "Es. Astoi, Fto" },
  ],
  dmc: [
    { key: "license_number", label: "Licenza o registro dell'attività nel paese in cui operi", type: "text", required: true },
    { key: "license_body", label: "Ente che l'ha rilasciata", type: "text", required: true },
    { ...INS_COMPANY, label: "Assicurazione di responsabilità civile: compagnia" },
    INS_POLICY,
    INS_EXPIRY,
    { key: "years_active", label: "Da quanti anni lavori con agenzie e tour operator", type: "number" },
  ],
  guida: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: ["Guida turistica", "Guida naturalistica o ambientale", "Tour leader / accompagnatore di gruppo", "Interprete / traduttore", "Altro"],
    },
    { key: "language_pairs", label: "Combinazioni di lingue", type: "text", required: true, placeholder: "Es. italiano ↔ inglese, italiano ↔ giapponese", showWhen: { key: "service_type", in: ["Interprete / traduttore"] } },
    { key: "license_country", label: "Paese in cui sei abilitato/a", type: "text", required: true, showWhen: { key: "service_type", notIn: ["Tour leader / accompagnatore di gruppo", "Interprete / traduttore"] } },
    { key: "license_body", label: "Ente che ha rilasciato l'abilitazione", type: "text", required: true, placeholder: "Es. Ministero del Turismo, Regione, ente locale", showWhen: { key: "service_type", notIn: ["Tour leader / accompagnatore di gruppo", "Interprete / traduttore"] } },
    { key: "license_number", label: "Numero di abilitazione o di iscrizione", type: "text", required: true, showWhen: { key: "service_type", notIn: ["Tour leader / accompagnatore di gruppo", "Interprete / traduttore"] } },
    { key: "license_scope", label: "Aree o siti per cui sei abilitato/a", type: "text", help: "Se l'abilitazione vale solo per certe zone.", showWhen: { key: "service_type", notIn: ["Tour leader / accompagnatore di gruppo", "Interprete / traduttore"] } },
    ...ins(true, "Assicurazione di responsabilità civile: compagnia", { key: "service_type", notIn: ["Interprete / traduttore"] }),
    { key: "group_max", label: "Gruppo più grande che puoi seguire", type: "number", showWhen: { key: "service_type", notIn: ["Interprete / traduttore"] } },
  ],
  autista: [
    {
      key: "auth_type",
      label: "Tipo di servizio",
      type: "select",
      required: true,
      options: [
        "Noleggio con conducente (NCC)", "Taxi", "Autobus / granturismo", "Transfer privato",
        "Noleggio auto, moto o scooter", "Noleggio bici ed e-bike", "Volo panoramico o elicottero", "Altro",
      ],
    },
    { key: "auth_body", label: "Ente che ha rilasciato l'autorizzazione", type: "text", required: true, placeholder: "Es. Comune di Roma", showWhen: { key: "auth_type", in: DRIVER_WITH_AUTH } },
    { key: "auth_number", label: "Numero dell'autorizzazione o della licenza", type: "text", required: true, showWhen: { key: "auth_type", in: DRIVER_WITH_AUTH } },
    { key: "license_number", label: "Licenza o autorizzazione, se prevista dalla tua attività", type: "text", showWhen: { key: "auth_type", in: DRIVER_RENTAL } },
    { key: "vehicle_types", label: "Mezzi a disposizione", type: "chips", required: true, options: ["Auto", "Berlina di lusso", "Van", "Minibus", "Bus", "4x4", "Moto / scooter", "Bici / e-bike", "Elicottero"] },
    { key: "max_seats", label: "Posti del mezzo più grande", type: "number", required: true, showWhen: { key: "auth_type", notIn: ["Noleggio bici ed e-bike"] } },
    { key: "vehicles_count", label: "Quanti mezzi hai", type: "number" },
    {
      key: "extras",
      label: "Servizi inclusi o su richiesta",
      type: "chips",
      options: ["Seggiolini per bambini", "Accessibile con sedia a rotelle", "Wi-Fi a bordo", "Aria condizionata", "Accoglienza con cartello in aeroporto", "Bagagli ingombranti"],
    },
    ...ins(true, "Assicurazione dei passeggeri: compagnia"),
  ],
  barche: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: [
        "Noleggio con skipper", "Noleggio senza skipper (bareboat)", "Charter di più giorni", "Gite e escursioni in barca",
        "Taxi boat e trasferimenti via mare", "Vela e corsi", "Pesca", "Altro",
      ],
    },
    { key: "boat_types", label: "Imbarcazioni", type: "chips", required: true, options: ["Barca a vela", "Barca a motore", "Gommone", "Catamarano", "Yacht", "Caicco / gulet", "Houseboat", "Barca tradizionale"] },
    { key: "boats_count", label: "Quante imbarcazioni hai", type: "number" },
    { key: "max_guests", label: "Ospiti al massimo (imbarcazione più grande)", type: "number", required: true },
    {
      key: "cabins",
      label: "Cabine (se si dorme a bordo)",
      type: "number",
      showWhen: { key: "service_type", notIn: ["Gite e escursioni in barca", "Taxi boat e trasferimenti via mare", "Pesca"] },
    },
    { key: "departure_port", label: "Porto o punto d'imbarco principale", type: "text", required: true, placeholder: "Es. Porto di Olbia" },
    {
      key: "crew",
      label: "Equipaggio",
      type: "select",
      required: true,
      options: ["Skipper incluso", "Skipper e marinaio", "Equipaggio completo (cuoco, hostess…)", "Su richiesta"],
      showWhen: { key: "service_type", notIn: ["Noleggio senza skipper (bareboat)"] },
    },
    { key: "rental_unit", label: "Come si noleggia", type: "chips", required: true, options: ["A ore", "Mezza giornata", "Giornata intera", "Più giorni o settimana"] },
    { key: "deposit_pct", label: "Caparra abituale (% del totale)", type: "number", help: "Si propone nella scheda charter degli ordini: si può cambiare caso per caso." },
    { key: "caution_amount", label: "Cauzione abituale (importo)", type: "number", help: "Nella valuta dell'ordine. Si propone nella scheda charter." },
    { key: "fuel_policy", label: "Carburante", type: "select", options: ["Incluso", "A consumo", "Pieno-pieno"] },
    { key: "season", label: "Periodo dell'anno in cui lavori", type: "text", placeholder: "Es. aprile – ottobre" },
    MONTHS,
    { key: "weather", label: "In caso di maltempo", type: "text", placeholder: "Es. si rimanda o si cambia percorso", help: "Una riga. Valgono comunque le condizioni del tuo contratto." },
    SUITABLE,
    { key: "license_number", label: "Titoli o autorizzazioni per il noleggio o il trasporto di passeggeri, se previsti", type: "text" },
    ...ins(true, "Assicurazione dell'imbarcazione e dei passeggeri: compagnia"),
  ],
  cibo_vino: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: [
        "Cantina (visita e degustazione)", "Caseificio, salumificio o frantoio", "Cooking class", "Chef privato a casa",
        "Caccia al tartufo (truffle hunt)", "Food tour e mercati", "Birrificio o distilleria", "Azienda agricola con degustazione", "Altro",
      ],
    },
    { key: "activity_area", label: "Località o zona in cui lavori", type: "text", required: true, placeholder: "Es. Langhe, Barolo (CN)" },
    {
      key: "venue",
      label: "Il servizio si svolge",
      type: "select",
      required: true,
      options: ["A casa del cliente o nella sua struttura", "Nel mio spazio", "Entrambi"],
      showWhen: { key: "service_type", in: ["Cooking class", "Chef privato a casa"] },
    },
    { key: "offer", label: "Cosa si assaggia o si prepara", type: "text", placeholder: "Es. Barolo e Barbaresco, formaggi, pasta fresca" },
    { key: "group_min", label: "Persone: minimo", type: "number" },
    { key: "group_max", label: "Persone al massimo", type: "number", required: true },
    { key: "duration", label: "Durata tipica", type: "text", placeholder: "Es. 2 ore" },
    { key: "season", label: "Periodo dell'anno", type: "text", placeholder: "Es. tartufo bianco: ottobre – dicembre", help: "Se il servizio è stagionale (vendemmia, tartufo, raccolta…)." },
    MONTHS,
    WEATHER,
    {
      key: "diets",
      label: "Menu e diete che sai gestire",
      type: "chips",
      options: ["Vegetariano", "Vegano", "Senza glutine", "Senza lattosio", "Halal", "Kosher", "Allergie gestite su richiesta"],
      help: "Le allergie vanno sempre confermate con il cliente prima del servizio.",
    },
    SUITABLE,
    { key: "hygiene", label: "Registrazione sanitaria o formazione sull'igiene (HACCP), se previste", type: "text" },
    ...ins(false),
  ],
  natura_sport: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: [
        "Escursioni a piedi e trekking", "Bici ed e-bike (tour)", "Equitazione", "Canyoning, arrampicata, via ferrata",
        "Sport acquatici (kayak, SUP, sub)", "Mongolfiera o volo", "Safari e osservazione della natura", "Sci e sport invernali", "Altro",
      ],
    },
    { key: "activity_area", label: "Dove si svolge (zona o punto di ritrovo)", type: "text", required: true, placeholder: "Es. Dolomiti, Cortina" },
    { key: "difficulty", label: "Difficoltà", type: "chips", required: true, options: ["Facile", "Medio", "Impegnativo", "Per esperti"] },
    { key: "group_max", label: "Persone al massimo per gruppo", type: "number", required: true },
    { key: "min_age", label: "Età minima", type: "number" },
    { key: "duration", label: "Durata tipica", type: "text", placeholder: "Es. mezza giornata" },
    { key: "season", label: "Periodo dell'anno", type: "text", placeholder: "Es. maggio – ottobre" },
    MONTHS,
    WEATHER,
    { key: "equipment", label: "Attrezzatura", type: "chips", options: ["Inclusa", "A noleggio", "Da portare"] },
    SUITABLE,
    { key: "license_number", label: "Abilitazione o titolo (guida ambientale, guida alpina, istruttore…), se previsto", type: "text" },
    ...ins(true),
  ],
  cultura: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: ["Bottega artigiana", "Laboratorio con lezione", "Museo, sito o fondazione (visite per gruppi)", "Altro"],
    },
    { key: "craft", label: "Cosa produci o insegni", type: "text", required: true, placeholder: "Es. vetro soffiato, ceramica, cuoio", showWhen: { key: "service_type", in: ["Bottega artigiana", "Laboratorio con lezione"] } },
    {
      key: "offers",
      label: "Cosa offri ai visitatori",
      type: "chips",
      options: ["Visita della bottega", "Dimostrazione dal vivo", "Lezione pratica", "Vendita di prodotti", "Spedizione all'estero", "Prodotti personalizzati"],
      showWhen: { key: "service_type", in: ["Bottega artigiana", "Laboratorio con lezione"] },
    },
    { key: "highlights", label: "Cosa si visita", type: "text", required: true, showWhen: { key: "service_type", in: ["Museo, sito o fondazione (visite per gruppi)"] } },
    { key: "hours", label: "Orari di apertura o di visita", type: "text", placeholder: "Es. lun–sab 9–18, su prenotazione" },
    { key: "group_max", label: "Persone al massimo per gruppo", type: "number", required: true },
    { key: "duration", label: "Durata tipica", type: "text", placeholder: "Es. 1 ora" },
    SUITABLE,
    ...ins(false),
  ],
  struttura: [
    {
      key: "structure_type",
      label: "Tipo di struttura",
      type: "select",
      required: true,
      options: [
        "Hotel", "B&B", "Resort", "Agriturismo", "Appartamenti", "Lodge / campo tendato", "Glamping / campeggio", "Rifugio / baita", "Ostello",
        "Ristorante / trattoria (per gruppi)", "Enoteca / wine bar", "Altro",
      ],
    },
    { key: "structure_location", label: "Dove si trova (città e paese)", type: "text", required: true },
    { key: "structure_code", label: "Codice identificativo o licenza della struttura", type: "text", required: true, help: "In Italia il CIN; all'estero la licenza locale.", showWhen: { key: "structure_type", notIn: RESTAURANTS } },
    { key: "category", label: "Categoria", type: "text", placeholder: "Es. 4 stelle", showWhen: { key: "structure_type", notIn: RESTAURANTS } },
    { key: "rooms", label: "Numero di camere", type: "number", required: true, showWhen: { key: "structure_type", notIn: RESTAURANTS } },
    { key: "seats", label: "Coperti (posti a sedere)", type: "number", required: true, showWhen: { key: "structure_type", in: RESTAURANTS } },
    { key: "cuisine", label: "Tipo di cucina o di vini", type: "text", placeholder: "Es. cucina piemontese, vini naturali", showWhen: { key: "structure_type", in: RESTAURANTS } },
    {
      key: "group_services",
      label: "Per i gruppi",
      type: "chips",
      options: ["Menu fisso per gruppi", "Menu degustazione", "Diete speciali su richiesta", "Sala privata", "Terrazza o giardino"],
      showWhen: { key: "structure_type", in: RESTAURANTS },
    },
    { key: "venue_license", label: "Licenza o registrazione sanitaria dell'attività, se prevista", type: "text", showWhen: { key: "structure_type", in: RESTAURANTS } },
    { key: "ins_company", label: "Assicurazione (compagnia)", type: "text", help: INS_HELP },
    { key: "ins_policy", label: "Numero di polizza", type: "text" },
    { key: "ins_expiry", label: "Scadenza della polizza", type: "date" },
  ],
  servizi: [
    {
      key: "service_type",
      label: "Che servizio offri",
      type: "select",
      required: true,
      options: ["Fotografo / videomaker", "Assistenza in aeroporto (meet & greet)"],
    },
    { key: "portfolio", label: "Link al tuo portfolio", type: "text", required: true, placeholder: "www.…", showWhen: { key: "service_type", in: ["Fotografo / videomaker"] } },
    {
      key: "photo_styles",
      label: "Cosa fotografi o riprendi",
      type: "chips",
      required: true,
      options: ["Coppie e viaggi di nozze", "Famiglie", "Ritratti", "Reportage di viaggio", "Eventi", "Video", "Riprese con drone"],
      showWhen: { key: "service_type", in: ["Fotografo / videomaker"] },
    },
    { key: "deliverables", label: "Cosa consegni e in quanto tempo", type: "text", placeholder: "Es. 40 foto ritoccate in 7 giorni", showWhen: { key: "service_type", in: ["Fotografo / videomaker"] } },
    { key: "shoot_duration", label: "Durata tipica di un servizio", type: "text", placeholder: "Es. 2 ore", showWhen: { key: "service_type", in: ["Fotografo / videomaker"] } },
    { key: "airports", label: "Aeroporti in cui lavori", type: "text", required: true, placeholder: "Es. Roma Fiumicino (FCO), Milano Malpensa (MXP)", showWhen: { key: "service_type", in: ["Assistenza in aeroporto (meet & greet)"] } },
    {
      key: "assist",
      label: "Cosa offri",
      type: "chips",
      required: true,
      options: ["Accoglienza con cartello", "Assistenza con i bagagli", "Accompagnamento ai varchi e ai gate", "Assistenza a persone con mobilità ridotta", "Corsie veloci, dove disponibili"],
      showWhen: { key: "service_type", in: ["Assistenza in aeroporto (meet & greet)"] },
    },
    { key: "hours", label: "Orari in cui lavori", type: "text", placeholder: "Es. tutti i giorni 6–22", showWhen: { key: "service_type", in: ["Assistenza in aeroporto (meet & greet)"] } },
    { key: "pax_max", label: "Persone che puoi assistere insieme", type: "number", showWhen: { key: "service_type", in: ["Assistenza in aeroporto (meet & greet)"] } },
    { key: "airport_pass", label: "Autorizzazione o accesso aeroportuale, se previsto", type: "text", showWhen: { key: "service_type", in: ["Assistenza in aeroporto (meet & greet)"] } },
    ...ins(false),
  ],
  esperienze: [
    {
      key: "activity_type",
      label: "Tipo di attività",
      type: "select",
      required: true,
      options: ["Escursioni e trekking", "Cucina e degustazioni", "Subacquea e sport acquatici", "Safari e natura", "Arte e artigianato", "Sport e avventura", "Benessere", "Altro"],
    },
    { key: "license_number", label: "Licenza o abilitazione, se prevista dalla tua attività", type: "text" },
    ...ins(true),
    { key: "group_max", label: "Persone al massimo per gruppo", type: "number", required: true },
    { key: "duration", label: "Durata tipica", type: "text", placeholder: "Es. mezza giornata" },
  ],
  altro: [
    { key: "other_service", label: "Che servizio offri", type: "textarea", required: true },
    { key: "license_number", label: "Licenza o registro, se previsti", type: "text" },
  ],
};

// Cosa si vede nella scheda pubblica (sezione «In breve»): etichette brevi dei campi. È solo la presentazione: quali dati
// escano davvero lo decide il database (funzione network_public_keys, migrazione 0084), che non lascia mai uscire licenze,
// polizze e autorizzazioni.
export const PUBLIC_FIELD_LABELS: Record<string, string> = {
  service_type: "Servizio", auth_type: "Servizio", structure_type: "Tipo", activity_type: "Attività", other_service: "Servizio",
  vehicle_types: "Mezzi", max_seats: "Posti del mezzo più grande", vehicles_count: "Numero di mezzi", extras: "Servizi",
  boat_types: "Imbarcazioni", boats_count: "Numero di imbarcazioni", max_guests: "Ospiti al massimo", cabins: "Cabine",
  departure_port: "Imbarco", crew: "Equipaggio", rental_unit: "Si noleggia", weather: "In caso di maltempo",
  activity_area: "Zona", venue: "Il servizio si svolge", offer: "Cosa si assaggia o si prepara", group_min: "Persone: minimo",
  group_max: "Persone al massimo", duration: "Durata", season: "Periodo", diets: "Menu e diete", suitable: "Adatto a",
  difficulty: "Difficoltà", min_age: "Età minima", equipment: "Attrezzatura",
  craft: "Cosa produce o insegna", offers: "Offre ai visitatori", highlights: "Cosa si visita", hours: "Orari",
  structure_location: "Dove si trova", category: "Categoria", rooms: "Camere", seats: "Coperti", cuisine: "Cucina", group_services: "Per i gruppi",
  portfolio: "Portfolio", photo_styles: "Cosa fotografa", deliverables: "Consegna", shoot_duration: "Durata di un servizio",
  airports: "Aeroporti", assist: "Assistenza", pax_max: "Persone assistite insieme", language_pairs: "Lingue",
  years_active: "Anni di lavoro con agenzie e tour operator", association: "Associazione", months: "Mesi in cui lavora",
  deposit_pct: "Caparra richiesta (%)", caution_amount: "Cauzione richiesta", fuel_policy: "Carburante",
};

// I dati descrittivi da mostrare, nell'ordine del modulo di ogni famiglia: [etichetta, valori]
export function publicFacts(kind: string, facts: Record<string, unknown> | null | undefined): { key: string; label: string; values: string[] }[] {
  if (!facts || !isBusinessKind(kind)) return [];
  const out: { key: string; label: string; values: string[] }[] = [];
  for (const f of KIND_FIELDS[kind]) {
    const label = PUBLIC_FIELD_LABELS[f.key];
    const raw = facts[f.key];
    if (!label || raw === undefined || raw === null || raw === "") continue;
    const values = (Array.isArray(raw) ? raw : [raw]).map((v) => String(v)).filter(Boolean);
    if (values.length) out.push({ key: f.key, label, values });
  }
  return out;
}

// Argomenti tra cui scegliere (compaiono come etichette nell'elenco)
export const KIND_SPECIALTIES: Record<BusinessKind, string[]> = {
  agenzia: ["Viaggi di nozze", "Famiglie", "Gruppi", "Lusso", "Viaggi su misura", "Crociere", "Viaggi culturali", "Avventura"],
  tour_operator: ["Pacchetti di gruppo", "Tour di gruppo", "Lusso", "Viaggi su misura", "Mare", "Culturali", "Avventura", "Crociere"],
  dmc: ["Gruppi", "Incentive e congressi", "Su misura", "Lusso", "Natura e avventura", "Culturali"],
  guida: ["Arte e storia", "Archeologia", "Natura e trekking", "Fotografia", "Gastronomia", "Famiglie e bambini", "Religioni e spiritualità", "Avventura"],
  autista: ["Aeroporto", "Tour di più giorni", "Lusso", "Gruppi", "Accessibilità", "Famiglie", "Cicloturismo"],
  barche: ["Lusso", "Vela", "Isole e arcipelaghi", "Famiglie", "Gruppi", "Pesca", "Tramonto e aperitivo", "Snorkeling e subacquea"],
  cibo_vino: ["Vino", "Tartufo", "Olio", "Formaggi", "Cucina regionale", "Pasta fresca", "Pasticceria", "Cucina vegetariana", "Famiglie", "Gruppi", "Lusso", "Privato"],
  natura_sport: ["Trekking", "Bici ed e-bike", "Cavallo", "Acqua", "Montagna", "Neve", "Fauna e natura", "Famiglie", "Gruppi", "Avventura", "Fotografia"],
  cultura: ["Ceramica", "Vetro", "Tessuti", "Cuoio", "Gioielli", "Legno", "Arte", "Mestieri antichi", "Famiglie", "Gruppi", "Privato"],
  struttura: ["Lusso", "Charme", "Famiglie", "Mare", "Natura", "Città", "Gruppi", "Benessere", "Cucina del territorio", "Vino"],
  servizi: ["Viaggi di nozze", "Famiglie", "Gruppi", "Lusso", "Drone", "Servizio VIP", "Bambini e anziani"],
  esperienze: ["Famiglie", "Gruppi", "Privato", "Natura", "Cultura", "Gastronomia", "Sport", "Benessere"],
  altro: [],
};

// Documenti che potremmo chiederti in fase di verifica
export const KIND_DOCS: Record<BusinessKind, string[]> = {
  agenzia: ["Visura camerale o partita IVA", "Autorizzazione o SCIA all'esercizio", "Polizza di responsabilità civile professionale", "Garanzia per insolvenza o fallimento, se vendi pacchetti"],
  tour_operator: ["Visura camerale o partita IVA", "Autorizzazione o SCIA all'esercizio", "Polizza di responsabilità civile professionale", "Garanzia per insolvenza o fallimento"],
  dmc: ["Visura o registro dell'attività nel paese in cui operi", "Licenza locale", "Polizza di responsabilità civile"],
  guida: ["Documento di abilitazione o iscrizione, se previsto", "Partita IVA o equivalente nel tuo paese", "Polizza di responsabilità civile"],
  autista: ["Autorizzazione NCC, taxi o licenza trasporto, se previste", "Partita IVA o equivalente nel tuo paese", "Polizza di assicurazione dei passeggeri"],
  barche: ["Partita IVA o equivalente nel tuo paese", "Titoli e autorizzazioni per il noleggio o il trasporto di passeggeri, se previsti", "Polizza dell'imbarcazione e dei passeggeri"],
  cibo_vino: ["Partita IVA o equivalente nel tuo paese", "Registrazione sanitaria, se prevista"],
  natura_sport: ["Partita IVA o equivalente nel tuo paese", "Abilitazione o titolo, se previsto", "Polizza di responsabilità civile"],
  cultura: ["Partita IVA o equivalente nel tuo paese"],
  struttura: ["Licenza o codice identificativo della struttura", "Partita IVA o equivalente nel tuo paese", "Polizza di assicurazione, se presente"],
  servizi: ["Partita IVA o equivalente nel tuo paese", "Autorizzazione aeroportuale, se prevista"],
  esperienze: ["Partita IVA o equivalente nel tuo paese", "Licenza o abilitazione, se prevista", "Polizza di responsabilità civile"],
  altro: ["Partita IVA o equivalente nel tuo paese", "Eventuale licenza"],
};

export const LANGUAGES = ["Italiano", "Inglese", "Francese", "Spagnolo", "Tedesco", "Portoghese", "Arabo", "Russo", "Cinese", "Giapponese", "Turco", "Greco"];

export const LEGAL_FORMS = ["Ditta individuale", "Libero professionista", "Società a responsabilità limitata", "Società per azioni", "Società di persone", "Cooperativa", "Associazione", "Altro"];

// Paesi dell'Unione Europea (la partita IVA si controlla in modo diverso)
export const EU_COUNTRIES = ["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"];
