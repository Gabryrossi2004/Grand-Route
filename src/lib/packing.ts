// Idee per la lista della valigia, senza AI: una base per tutti i viaggi e gruppi da aggiungere
// in base a come sarà il viaggio. Le quantità dei vestiti seguono la durata.

// Nel database resta sempre il testo italiano: così la lista cambia lingua con chi la guarda e un'idea già presente non si aggiunge due volte.
export type PackItem = { text: string; category: string };

export const TRIP_KINDS: { id: string; label: string }[] = [
  { id: "caldo", label: "Caldo" },
  { id: "freddo", label: "Freddo" },
  { id: "pioggia", label: "Pioggia" },
  { id: "mare", label: "Mare" },
  { id: "trekking", label: "Trekking" },
  { id: "citta", label: "Città" },
  { id: "neve", label: "Neve" },
  { id: "auto", label: "Auto a noleggio" },
  { id: "bambini", label: "Con bambini" },
];

export const PACK_CATEGORIES = ["Documenti e soldi", "Salute e igiene", "Elettronica", "Vestiti", "Scarpe", "Attività", "Altro"];

// Per quanti giorni di vestiti: oltre una settimana si lava
const clothesDays = (days: number) => Math.max(2, Math.min(days, 7));

export function baseList(days: number): PackItem[] {
  const n = clothesDays(days);
  return [
    { text: "Passaporto o carta d'identità", category: "Documenti e soldi" },
    { text: "Assicurazione di viaggio", category: "Documenti e soldi" },
    { text: "Biglietti e prenotazioni (anche offline)", category: "Documenti e soldi" },
    { text: "Carte di pagamento e un po' di contanti", category: "Documenti e soldi" },
    { text: "Medicine personali", category: "Salute e igiene" },
    { text: "Kit primo soccorso (cerotti, antidolorifici)", category: "Salute e igiene" },
    { text: "Beauty case", category: "Salute e igiene" },
    { text: "Caricabatterie e power bank", category: "Elettronica" },
    { text: "Cuffie", category: "Elettronica" },
    { text: `${n} magliette`, category: "Vestiti" },
    { text: `${n} cambi di biancheria e calze`, category: "Vestiti" },
    { text: "Pigiama", category: "Vestiti" },
    { text: "Felpa o maglione leggero", category: "Vestiti" },
    { text: "Scarpe comode", category: "Scarpe" },
  ];
}

export function kindList(kind: string, days: number): PackItem[] {
  const n = clothesDays(days);
  switch (kind) {
    case "caldo":
      return [
        { text: "Crema solare", category: "Salute e igiene" },
        { text: "Cappello e occhiali da sole", category: "Vestiti" },
        { text: `${Math.max(2, Math.round(n / 2))} pantaloncini o gonne leggere`, category: "Vestiti" },
        { text: "Borraccia", category: "Altro" },
      ];
    case "freddo":
      return [
        { text: "Giacca pesante", category: "Vestiti" },
        { text: "Strati termici", category: "Vestiti" },
        { text: "Cappello, sciarpa e guanti", category: "Vestiti" },
        { text: "Calze calde", category: "Vestiti" },
      ];
    case "pioggia":
      return [
        { text: "Giacca impermeabile", category: "Vestiti" },
        { text: "Ombrello piccolo", category: "Altro" },
        { text: "Sacchetti impermeabili per i dispositivi", category: "Elettronica" },
      ];
    case "mare":
      return [
        { text: "Costume (almeno 2)", category: "Vestiti" },
        { text: "Telo mare", category: "Altro" },
        { text: "Ciabatte", category: "Scarpe" },
        { text: "Crema solare", category: "Salute e igiene" },
        { text: "Maschera e boccaglio", category: "Attività" },
      ];
    case "trekking":
      return [
        { text: "Scarponi già usati", category: "Scarpe" },
        { text: "Zaino da giornata", category: "Attività" },
        { text: "Borraccia", category: "Attività" },
        { text: "Giacca antivento", category: "Vestiti" },
        { text: "Torcia frontale", category: "Attività" },
        { text: "Bastoncini", category: "Attività" },
      ];
    case "citta":
      return [
        { text: "Zainetto o borsa a tracolla antiborseggio", category: "Altro" },
        { text: "Scarpe comode per camminare", category: "Scarpe" },
        { text: "Un abito un po' più elegante", category: "Vestiti" },
      ];
    case "neve":
      return [
        { text: "Giacca da sci", category: "Vestiti" },
        { text: "Pantaloni da neve", category: "Vestiti" },
        { text: "Guanti impermeabili", category: "Vestiti" },
        { text: "Occhiali o maschera da sci", category: "Attività" },
        { text: "Stivali da neve", category: "Scarpe" },
      ];
    case "auto":
      return [
        { text: "Patente (e permesso internazionale se serve)", category: "Documenti e soldi" },
        { text: "Carta di credito per la cauzione", category: "Documenti e soldi" },
        { text: "Supporto per il telefono e cavo auto", category: "Elettronica" },
        { text: "Mappe offline scaricate", category: "Elettronica" },
      ];
    case "bambini":
      return [
        { text: "Documenti dei bambini", category: "Documenti e soldi" },
        { text: "Medicine e termometro per bambini", category: "Salute e igiene" },
        { text: "Giochi e libri per il viaggio", category: "Attività" },
        { text: "Snack per il viaggio", category: "Altro" },
        { text: "Cambi extra per ogni giorno", category: "Vestiti" },
      ];
    default:
      return [];
  }
}

// Come si leggono in inglese le voci qui sopra (tipi di viaggio, categorie, idee)
const EN: Record<string, string> = {
  "Caldo": "Hot weather",
  "Freddo": "Cold weather",
  "Pioggia": "Rain",
  "Mare": "Beach",
  "Trekking": "Hiking",
  "Città": "City",
  "Neve": "Snow",
  "Auto a noleggio": "Rental car",
  "Con bambini": "With children",
  "Documenti e soldi": "Documents and money",
  "Salute e igiene": "Health and toiletries",
  "Elettronica": "Electronics",
  "Vestiti": "Clothes",
  "Scarpe": "Shoes",
  "Attività": "Activities",
  "Altro": "Other",
  "Passaporto o carta d'identità": "Passport or identity card",
  "Assicurazione di viaggio": "Travel insurance",
  "Biglietti e prenotazioni (anche offline)": "Tickets and bookings (saved offline too)",
  "Carte di pagamento e un po' di contanti": "Payment cards and some cash",
  "Medicine personali": "Personal medicines",
  "Kit primo soccorso (cerotti, antidolorifici)": "First-aid kit (plasters, painkillers)",
  "Beauty case": "Toiletry bag",
  "Caricabatterie e power bank": "Chargers and power bank",
  "Cuffie": "Headphones",
  "Pigiama": "Pyjamas",
  "Felpa o maglione leggero": "Sweatshirt or light jumper",
  "Scarpe comode": "Comfortable shoes",
  "Crema solare": "Sun cream",
  "Cappello e occhiali da sole": "Hat and sunglasses",
  "Borraccia": "Water bottle",
  "Giacca pesante": "Heavy coat",
  "Strati termici": "Thermal layers",
  "Cappello, sciarpa e guanti": "Hat, scarf and gloves",
  "Calze calde": "Warm socks",
  "Giacca impermeabile": "Waterproof jacket",
  "Ombrello piccolo": "Small umbrella",
  "Sacchetti impermeabili per i dispositivi": "Waterproof pouches for your devices",
  "Costume (almeno 2)": "Swimwear (at least 2)",
  "Telo mare": "Beach towel",
  "Ciabatte": "Flip-flops",
  "Maschera e boccaglio": "Mask and snorkel",
  "Scarponi già usati": "Broken-in walking boots",
  "Zaino da giornata": "Daypack",
  "Giacca antivento": "Windproof jacket",
  "Torcia frontale": "Head torch",
  "Bastoncini": "Walking poles",
  "Zainetto o borsa a tracolla antiborseggio": "Anti-theft backpack or crossbody bag",
  "Scarpe comode per camminare": "Comfortable walking shoes",
  "Un abito un po' più elegante": "A slightly smarter outfit",
  "Giacca da sci": "Ski jacket",
  "Pantaloni da neve": "Snow trousers",
  "Guanti impermeabili": "Waterproof gloves",
  "Occhiali o maschera da sci": "Ski goggles or sunglasses",
  "Stivali da neve": "Snow boots",
  "Patente (e permesso internazionale se serve)": "Driving licence (and international permit if needed)",
  "Carta di credito per la cauzione": "Credit card for the deposit",
  "Supporto per il telefono e cavo auto": "Phone holder and car cable",
  "Mappe offline scaricate": "Downloaded offline maps",
  "Documenti dei bambini": "Children’s documents",
  "Medicine e termometro per bambini": "Children’s medicines and thermometer",
  "Giochi e libri per il viaggio": "Games and books for the journey",
  "Snack per il viaggio": "Snacks for the journey",
  "Cambi extra per ogni giorno": "Extra changes of clothes for each day",
};
const EN_COUNTED: [RegExp, string][] = [
  [/^(\d+) magliette$/, "$1 T-shirts"],
  [/^(\d+) cambi di biancheria e calze$/, "$1 changes of underwear and socks"],
  [/^(\d+) pantaloncini o gonne leggere$/, "$1 pairs of shorts or light skirts"],
];

/** Una voce della valigia nella lingua di chi guarda; quello che ha scritto il viaggiatore resta com'è. */
export function packTextIn(text: string, lang: "it" | "en"): string {
  if (lang === "it") return text;
  if (Object.hasOwn(EN, text)) return EN[text];
  const counted = EN_COUNTED.find(([re]) => re.test(text));
  return counted ? text.replace(counted[0], counted[1]) : text;
}
