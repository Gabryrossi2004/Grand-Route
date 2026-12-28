// Grandi eventi che riempiono gli hotel e cambiano i prezzi, con le date controllate una per una il 28/12/2026 sulla fonte
// indicata: quasi sempre il sito dell'evento o l'ente del turismo; la stampa per Lucca Comics, Carnevale di Rio e Anno Santo
// Giacobeo, il circuito di Silverstone per la Formula 1, space.com per i luoghi dell'eclissi. Si aggiungono solo date già annunciate, oppure feste che cadono
// sempre lo stesso giorno. Da rivedere ogni anno, insieme alle chiusure (src/data/siteClosures.ts).
// «places»: parole cercate nei luoghi del giorno (senza accenti, minuscole); ne basta una.

export type TravelEvent = {
  id: string;
  name: { it: string; en: string };
  countries: string[];
  places: string[];
  dates: [string, string][];
  /** dura mesi: è una tappa in più da proporre, non un picco di prezzi */
  long?: true;
  note?: { it: string; en: string };
  source: string;
};

const YEARS = [2027, 2028, 2029];
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** Ogni anno negli stessi giorni («07-02») */
const everyYear = (from: string, to = from): [string, string][] => YEARS.map((y) => [`${y}-${from}`, `${y}-${to}`]);
/** Ogni anno la prima domenica (o un altro giorno, 0-6) del mese; con last l'ultima */
const weekdayOf = (month: number, weekday: number, last = false): [string, string][] =>
  YEARS.map((y) => {
    const d = last ? new Date(Date.UTC(y, month, 0)) : new Date(Date.UTC(y, month - 1, 1));
    while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + (last ? -1 : 1));
    return [iso(d), iso(d)];
  });

const F1 = "https://www.silverstone.co.uk/news/f1-2027-calendar-full-list-venues-key-dates";
const gp = (id: string, it: string, en: string, country: string, places: string[], from: string, to: string): TravelEvent => ({
  id: `f1-${id}`,
  name: { it: `Gran Premio di Formula 1 ${it}`, en: `Formula 1 ${en} Grand Prix` },
  countries: [country],
  places,
  dates: [[from, to]],
  note: { it: "Calendario ancora provvisorio.", en: "The calendar is still provisional." },
  source: F1,
});

export const TRAVEL_EVENTS: TravelEvent[] = [
  // ── Italia ──
  { id: "coppa-america", name: { it: "Coppa America di vela a Napoli", en: "America's Cup sailing in Naples" }, countries: ["IT"], places: ["napoli", "naples", "pozzuoli", "procida", "ischia", "capri", "bacoli", "bagnoli"], dates: [["2027-05-22", "2027-07-18"]], note: { it: "Finale della Louis Vuitton Cup dal 26 giugno al 4 luglio, sfida per la Coppa dal 10 al 18 luglio.", en: "Louis Vuitton Cup Final 26 June to 4 July, America's Cup Match 10 to 18 July." }, source: "https://emirates-team-new-zealand.americascup.com/en/news/813_2027-THE-LOUIS-VUITTON-38TH-AMERICA-S-CUP-MAY-JULY-2027.html" },
  { id: "salone-mobile", name: { it: "Salone del Mobile di Milano", en: "Salone del Mobile in Milan" }, countries: ["IT"], places: ["milano", "milan", "rho"], dates: [["2027-04-13", "2027-04-18"]], source: "https://www.salonemilano.it/en/articles/salone-del-mobile-2027-dates" },
  { id: "vinitaly", name: { it: "Vinitaly a Verona", en: "Vinitaly in Verona" }, countries: ["IT"], places: ["verona"], dates: [["2027-04-11", "2027-04-14"]], source: "https://www.vinitaly.com/en" },
  { id: "palio", name: { it: "Palio di Siena", en: "Palio di Siena" }, countries: ["IT"], places: ["siena"], dates: [...everyYear("06-29", "07-02"), ...everyYear("08-13", "08-16")], note: { it: "Si corre il 2 luglio e il 16 agosto; prove e cortei nei tre giorni prima. Piazza del Campo è occupata.", en: "The races are on 2 July and 16 August, with trials and parades in the three days before. Piazza del Campo is taken over." }, source: "https://www.visittuscany.com/it/top-event/palio-di-siena/" },
  { id: "mostra-cinema", name: { it: "Mostra del Cinema di Venezia", en: "Venice Film Festival" }, countries: ["IT"], places: ["venezia", "venice", "lido di venezia"], dates: [["2027-09-01", "2027-09-11"]], source: "https://www.labiennale.org/it/news/le-date-delle-manifestazioni-della-biennale-2027" },
  { id: "biennale-architettura", name: { it: "Biennale Architettura di Venezia", en: "Venice Architecture Biennale" }, countries: ["IT"], places: ["venezia", "venice"], dates: [["2027-05-08", "2027-11-21"]], long: true, source: "https://www.labiennale.org/it/news/le-date-delle-manifestazioni-della-biennale-2027" },
  { id: "lucca-comics", name: { it: "Lucca Comics & Games", en: "Lucca Comics & Games" }, countries: ["IT"], places: ["lucca"], dates: [["2027-10-28", "2027-11-01"]], source: "https://senalnews.com/en/events/lucca-comics-games-closes-diamond-edition-with-800000-visitors-and-announces-2027-dates" },
  gp("italia", "d'Italia a Monza", "Italian", "IT", ["monza", "milano", "milan"], "2027-09-03", "2027-09-05"),

  // ── Europa ──
  { id: "oktoberfest", name: { it: "Oktoberfest a Monaco di Baviera", en: "Oktoberfest in Munich" }, countries: ["DE"], places: ["monaco", "munich", "munchen"], dates: [["2027-09-18", "2027-10-03"]], source: "https://www.muenchen.de/veranstaltungen/oktoberfest.html" },
  { id: "maratona-berlino", name: { it: "Maratona di Berlino", en: "Berlin Marathon" }, countries: ["DE"], places: ["berlino", "berlin"], dates: [["2027-09-26", "2027-09-26"]], note: { it: "Molte strade del centro chiuse.", en: "Many central streets are closed." }, source: "https://www.visitberlin.de/en/event/generali-berlin-marathon-2027" },
  { id: "cannes", name: { it: "Festival di Cannes", en: "Cannes Film Festival" }, countries: ["FR"], places: ["cannes", "antibes", "juan les pins"], dates: [["2027-05-11", "2027-05-22"]], source: "https://en.palaisdesfestivals.com/offers/festival-de-cannes-cannes-en-3657207/" },
  { id: "san-fermin", name: { it: "San Fermín a Pamplona", en: "San Fermín in Pamplona" }, countries: ["ES"], places: ["pamplona", "iruna"], dates: everyYear("07-06", "07-14"), note: { it: "Corsa dei tori ogni mattina alle 8 dal 7 al 14 luglio.", en: "Running of the bulls every morning at 8 from 7 to 14 July." }, source: "https://spain.info/es/agenda/fiestas-san-fermin/" },
  { id: "tomatina", name: { it: "Tomatina di Buñol", en: "La Tomatina in Buñol" }, countries: ["ES"], places: ["bunol", "valencia"], dates: weekdayOf(8, 3, true), source: "https://spain.info/en/top/summer-festivities-in-spain" },
  { id: "fallas", name: { it: "Fallas di Valencia", en: "Las Fallas in Valencia" }, countries: ["ES"], places: ["valencia"], dates: everyYear("03-15", "03-19"), note: { it: "La Cremà, il rogo finale, è la sera del 19 marzo.", en: "The Cremà, the final bonfires, is on the evening of 19 March." }, source: "https://visitvalencia.com/en/events-valencia/festivities/the-fallas" },
  { id: "xacobeo", name: { it: "Anno Santo Giacobeo a Santiago de Compostela", en: "Holy Year in Santiago de Compostela" }, countries: ["ES"], places: ["santiago de compostela", "compostela", "cammino di santiago", "camino de santiago"], dates: [["2026-12-31", "2027-12-31"]], long: true, note: { it: "Pellegrini molto più numerosi del solito: conviene prenotare gli alloggi prima.", en: "Far more pilgrims than usual: book accommodation early." }, source: "https://infovaticana.com/2026/12/23/puerta-santa-catedral-santiago-31-diciembre-ano-santo-2027/" },
  { id: "hogmanay", name: { it: "Hogmanay, il Capodanno di Edimburgo", en: "Edinburgh's Hogmanay" }, countries: ["GB"], places: ["edimburgo", "edinburgh"], dates: [["2026-12-29", "2027-01-01"]], source: "https://www.visitscotland.com/see-do/events/edinburgh-festivals-fringe/" },
  { id: "expo-belgrado", name: { it: "Expo 2027 a Belgrado", en: "Expo 2027 in Belgrade" }, countries: ["RS"], places: ["belgrado", "belgrade", "beograd"], dates: [["2027-05-15", "2027-08-15"]], source: "https://expobelgrade2027.org/en/about/expo-2027" },
  { id: "euro-2028", name: { it: "Europei di calcio 2028", en: "UEFA EURO 2028" }, countries: ["GB", "IE"], places: ["londra", "london", "cardiff", "dublino", "dublin", "glasgow", "newcastle", "manchester", "liverpool", "birmingham"], dates: [["2028-06-09", "2028-07-09"]], source: "https://www.uefa.com/euro2028/news/028f-1b599fe02d18-0c758142f5e4-1000--euro-2028-all-you-need-to-know/" },
  gp("monaco", "di Monaco", "Monaco", "MC", ["monaco", "monte carlo", "montecarlo"], "2027-06-04", "2027-06-06"),
  gp("spagna", "di Spagna a Madrid", "Spanish", "ES", ["madrid"], "2027-09-10", "2027-09-12"),
  gp("ungheria", "d'Ungheria a Budapest", "Hungarian", "HU", ["budapest"], "2027-07-30", "2027-08-01"),
  gp("turchia", "di Turchia a Istanbul", "Turkish", "TR", ["istanbul"], "2027-10-01", "2027-10-03"),
  gp("portogallo", "del Portogallo a Portimão", "Portuguese", "PT", ["portimao", "lagos", "albufeira", "algarve"], "2027-06-18", "2027-06-20"),

  // ── Eclissi totale di sole del 2 agosto 2027 ──
  {
    id: "eclissi-2027",
    name: { it: "Eclissi totale di sole", en: "Total solar eclipse" },
    countries: ["ES", "GI", "MA", "DZ", "TN", "EG", "SA"],
    places: ["cadice", "cadiz", "rota", "tarifa", "gibilterra", "gibraltar", "tangeri", "tanger", "tangier", "martil", "orano", "oran", "kerkennah", "siwa", "sohag", "luxor", "karnak", "valle dei re", "valley of the kings", "edfu", "kom ombo", "berenice", "gedda", "jeddah"],
    dates: [["2027-08-02", "2027-08-02"]],
    note: { it: "Il viaggio passa nella fascia in cui il sole si oscura del tutto: a Luxor dura più di 6 minuti. Servono occhiali certificati per l'osservazione.", en: "The trip is in the path of totality: over 6 minutes in Luxor. Certified eclipse glasses are needed." },
    source: "https://www.esa.int/ESA_Multimedia/Images/2026/05/Total_solar_eclipse_2_August_2027_Global_map",
  },

  // ── Americhe ──
  { id: "carnevale-rio", name: { it: "Carnevale di Rio, sfilate al Sambodromo", en: "Rio Carnival, Sambadrome parades" }, countries: ["BR"], places: ["rio de janeiro", "rio", "copacabana", "ipanema"], dates: [["2027-02-07", "2027-02-09"]], source: "https://diariodorio.com/grupo-especial-do-carnaval-rio-2027-tem-ordem-dos-desfiles-definida-em-festa-na-cidade-do-samba/" },
  { id: "mondiali-femminili", name: { it: "Mondiali di calcio femminili in Brasile", en: "FIFA Women's World Cup in Brazil" }, countries: ["BR"], places: ["rio de janeiro", "rio", "san paolo", "sao paulo", "brasilia", "porto alegre", "recife", "salvador", "belo horizonte", "fortaleza"], dates: [["2027-06-24", "2027-07-25"]], source: "https://inside.fifa.com/media-releases/fifa-womens-world-cup-brazil-2027-dates-confirmed" },
  { id: "mardi-gras", name: { it: "Mardi Gras di New Orleans", en: "Mardi Gras in New Orleans" }, countries: ["US"], places: ["new orleans"], dates: [["2027-02-05", "2027-02-09"], ["2028-02-25", "2028-02-29"], ["2029-02-09", "2029-02-13"]], note: { it: "Le date indicano gli ultimi giorni, fino al martedì grasso.", en: "Dates are the last days, up to Fat Tuesday." }, source: "https://www.neworleans.com/events/holidays-seasonal/mardi-gras/future-mardi-gras-dates" },
  { id: "balloon-fiesta", name: { it: "Balloon Fiesta di Albuquerque", en: "Albuquerque International Balloon Fiesta" }, countries: ["US"], places: ["albuquerque", "santa fe"], dates: [["2027-10-02", "2027-10-10"]], source: "https://www.visitalbuquerque.org/balloon-fiesta/" },
  { id: "maratona-new-york", name: { it: "Maratona di New York", en: "New York City Marathon" }, countries: ["US"], places: ["new york", "manhattan", "brooklyn"], dates: weekdayOf(11, 0), note: { it: "Molte strade chiuse per tutta la giornata.", en: "Many streets are closed all day." }, source: "https://www.marathon.tokyo/en/participants/awmm/newyorkcity/" },
  { id: "olimpiadi-2028", name: { it: "Olimpiadi di Los Angeles", en: "Los Angeles Olympic Games" }, countries: ["US"], places: ["los angeles", "santa monica", "hollywood", "long beach", "malibu", "anaheim"], dates: [["2028-07-14", "2028-07-30"]], source: "https://olympics.com/en/news/la-2028-olympic-paralympic-games-dates-confirmed" },
  { id: "paralimpiadi-2028", name: { it: "Paralimpiadi di Los Angeles", en: "Los Angeles Paralympic Games" }, countries: ["US"], places: ["los angeles", "santa monica", "hollywood", "long beach", "malibu", "anaheim"], dates: [["2028-08-15", "2028-08-27"]], source: "https://olympics.com/en/news/la-2028-olympic-paralympic-games-dates-confirmed" },
  { id: "stampede", name: { it: "Calgary Stampede", en: "Calgary Stampede" }, countries: ["CA"], places: ["calgary"], dates: [["2027-07-09", "2027-07-18"]], source: "https://calgarystampede.com/" },
  { id: "inti-raymi", name: { it: "Inti Raymi a Cusco", en: "Inti Raymi in Cusco" }, countries: ["PE"], places: ["cusco", "cuzco", "sacsayhuaman"], dates: everyYear("06-24"), note: { it: "Cerimonie a Qorikancha, in Plaza de Armas e a Sacsayhuamán.", en: "Ceremonies at Qorikancha, in the main square and at Sacsayhuamán." }, source: "https://www.peru.travel/en/masperu/inti-raymi-the-most-important-festival-of-the-inca-empire" },
  gp("canada", "del Canada a Montréal", "Canadian", "CA", ["montreal"], "2027-05-21", "2027-05-23"),
  gp("miami", "di Miami", "Miami", "US", ["miami"], "2027-04-30", "2027-05-02"),
  gp("austin", "degli Stati Uniti ad Austin", "United States", "US", ["austin"], "2027-10-22", "2027-10-24"),
  gp("las-vegas", "di Las Vegas", "Las Vegas", "US", ["las vegas"], "2027-11-19", "2027-11-21"),
  gp("messico", "di Città del Messico", "Mexico City", "MX", ["citta del messico", "mexico city", "ciudad de mexico"], "2027-10-29", "2027-10-31"),
  gp("brasile", "del Brasile a San Paolo", "Brazilian", "BR", ["san paolo", "sao paulo"], "2027-11-05", "2027-11-07"),

  // ── Asia, Medio Oriente e Oceania ──
  { id: "sapporo", name: { it: "Festival della neve di Sapporo", en: "Sapporo Snow Festival" }, countries: ["JP"], places: ["sapporo", "otaru"], dates: [["2027-02-04", "2027-02-11"]], source: "https://www.sapporo.travel/en/event/winter/sapporo_snow_festival/" },
  { id: "expo-yokohama", name: { it: "GREEN×EXPO 2027 a Yokohama", en: "GREEN×EXPO 2027 in Yokohama" }, countries: ["JP"], places: ["yokohama", "tokyo", "kamakura"], dates: [["2027-03-19", "2027-09-26"]], long: true, source: "https://www.maff.go.jp/e/announce/info/GREEN_EXPO_2027.html" },
  { id: "gion", name: { it: "Gion Matsuri a Kyoto", en: "Gion Matsuri in Kyoto" }, countries: ["JP"], places: ["kyoto", "gion"], dates: [...everyYear("07-14", "07-17"), ...everyYear("07-21", "07-24")], note: { it: "Le sfilate dei carri sono il 17 e il 24 luglio, con le strade del centro chiuse.", en: "The float processions are on 17 and 24 July, with central streets closed." }, source: "https://kyoto.travel/en/season_festivals/gion_matsuri.html" },
  { id: "rugby-2027", name: { it: "Coppa del Mondo di rugby in Australia", en: "Rugby World Cup in Australia" }, countries: ["AU"], places: ["sydney", "melbourne", "brisbane", "perth", "adelaide", "newcastle", "townsville"], dates: [["2027-10-01", "2027-11-13"]], source: "https://www.world.rugby/news/1020949/mens-rugby-world-cup-2027-schedule-revealed-with-first-tickets-available-from-18-february" },
  gp("australia", "d'Australia a Melbourne", "Australian", "AU", ["melbourne"], "2027-04-02", "2027-04-04"),
  gp("giappone", "del Giappone a Suzuka", "Japanese", "JP", ["suzuka", "nagoya"], "2027-04-09", "2027-04-11"),
  gp("cina", "di Cina a Shanghai", "Chinese", "CN", ["shanghai"], "2027-04-16", "2027-04-18"),
  gp("singapore", "di Singapore", "Singapore", "SG", ["singapore", "marina bay", "sentosa"], "2027-10-08", "2027-10-10"),
  gp("azerbaigian", "d'Azerbaigian a Baku", "Azerbaijan", "AZ", ["baku"], "2027-09-24", "2027-09-26"),
  gp("arabia", "dell'Arabia Saudita a Gedda", "Saudi Arabian", "SA", ["gedda", "jeddah"], "2027-03-19", "2027-03-21"),
  gp("bahrein", "del Bahrein", "Bahrain", "BH", ["manama", "sakhir", "bahrein", "bahrain"], "2027-03-12", "2027-03-14"),
  gp("qatar", "del Qatar a Lusail", "Qatar", "QA", ["doha", "lusail"], "2027-12-03", "2027-12-05"),
  gp("abu-dhabi", "di Abu Dhabi", "Abu Dhabi", "AE", ["abu dhabi", "yas island"], "2027-12-10", "2027-12-12"),
];
