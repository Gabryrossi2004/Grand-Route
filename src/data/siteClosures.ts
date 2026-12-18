// Chiusure settimanali dei luoghi più visitati, verificate una per una sulla fonte ufficiale
// (sito del luogo, ministero o ente del turismo) il 18/12/2026. Ricontrollare ogni anno: gli orari cambiano
// (es. Forte Rosso di Delhi aperto anche il lunedì dal 2026, Kunsthistorisches di Vienna aperto il lunedì).
// Giorni: 0 = domenica … 6 = sabato. «match»: gruppi di parole cercate nel titolo e nel luogo dell'attività
// (senza accenti, minuscole); servono tutti i gruppi, basta una parola per gruppo. «not»: parole che escludono.

export type SiteClosure = {
  id: string;
  name: { it: string; en: string };
  countries: string[];
  match: string[][];
  not?: string[];
  closed: number[];
  /** aperto comunque l'ultima domenica del mese (Musei Vaticani) */
  openLastSunday?: boolean;
  /** se il giorno di chiusura è festivo nel paese, il luogo apre (e per Tokyo chiude il giorno dopo) */
  openOnHoliday?: boolean;
  shiftAfterHoliday?: boolean;
  note?: { it: string; en: string };
  source: string;
};

export const SITE_CLOSURES: SiteClosure[] = [
  { id: "uffizi", name: { it: "Galleria degli Uffizi", en: "Uffizi Gallery" }, countries: ["IT"], match: [["uffizi"]], not: ["pitti", "boboli"], closed: [1], source: "https://cultura.gov.it/luogo/gallerie-degli-uffizi-gli-uffizi" },
  { id: "pitti", name: { it: "Palazzo Pitti", en: "Palazzo Pitti" }, countries: ["IT"], match: [["palazzo pitti", "galleria palatina"]], closed: [1], source: "https://cultura.gov.it/luogo/gallerie-degli-uffizi-galleria-palatina-e-appartamenti-reali-e-imperiali-palazzo-pitti" },
  { id: "accademia-firenze", name: { it: "Galleria dell'Accademia di Firenze", en: "Galleria dell'Accademia, Florence" }, countries: ["IT"], match: [["accademia"], ["firenze", "florence", "david"]], closed: [1], source: "https://cultura.gov.it/luogo/galleria-dell-accademia-di-firenze-1" },
  { id: "borghese", name: { it: "Galleria Borghese", en: "Borghese Gallery" }, countries: ["IT"], match: [["galleria borghese", "borghese gallery", "museo borghese"]], closed: [1], note: { it: "Prenotazione obbligatoria.", en: "Booking is mandatory." }, source: "https://cultura.gov.it/luogo/museo-galleria-borghese" },
  { id: "cenacolo", name: { it: "Cenacolo Vinciano", en: "The Last Supper (Cenacolo Vinciano)" }, countries: ["IT"], match: [["cenacolo", "last supper"]], closed: [1], note: { it: "Prenotazione obbligatoria.", en: "Booking is mandatory." }, source: "https://cultura.gov.it/luogo/museo-del-cenacolo-vinciano" },
  { id: "brera", name: { it: "Pinacoteca di Brera", en: "Pinacoteca di Brera" }, countries: ["IT"], match: [["pinacoteca di brera", "pinacoteca brera", "brera art gallery"]], closed: [1], source: "https://cultura.gov.it/luogo/pinacoteca-di-brera-1" },
  { id: "mann", name: { it: "Museo Archeologico Nazionale di Napoli", en: "Naples National Archaeological Museum" }, countries: ["IT"], match: [["archeologico nazionale di napoli", "archeologico di napoli", "mann napoli", "naples national archaeological", "national archaeological museum of naples"]], closed: [2], source: "https://cultura.gov.it/luogo/museo-archeologico-nazionale-di-napoli-1" },
  { id: "caserta", name: { it: "Reggia di Caserta", en: "Royal Palace of Caserta" }, countries: ["IT"], match: [["reggia di caserta", "royal palace of caserta", "caserta palace"]], closed: [2], source: "https://reggiadicaserta.cultura.gov.it/orari/" },
  { id: "vaticani", name: { it: "Musei Vaticani e Cappella Sistina", en: "Vatican Museums and Sistine Chapel" }, countries: ["VA", "IT"], match: [["musei vaticani", "vatican museums", "cappella sistina", "sistine chapel"]], closed: [0], openLastSunday: true, note: { it: "Aperti l'ultima domenica del mese, 9-14, ingresso gratuito.", en: "Open on the last Sunday of the month, 9am-2pm, free admission." }, source: "https://www.museivaticani.va/content/museivaticani/it/info/orari-musei-vaticani.html" },
  { id: "louvre", name: { it: "Museo del Louvre", en: "Louvre Museum" }, countries: ["FR"], match: [["louvre"]], not: ["abu dhabi"], closed: [2], source: "https://www.louvre.fr/en/visit/hours-admission" },
  { id: "orsay", name: { it: "Museo d'Orsay", en: "Musée d'Orsay" }, countries: ["FR"], match: [["orsay"]], closed: [1], source: "https://www.musee-orsay.fr/en/visit" },
  { id: "versailles", name: { it: "Reggia di Versailles", en: "Palace of Versailles" }, countries: ["FR"], match: [["versailles"]], closed: [1], note: { it: "Il lunedì sono chiusi la Reggia e il Trianon; parco e giardini restano aperti.", en: "On Mondays the Palace and Trianon are closed; the park and gardens stay open." }, source: "https://en.chateauversailles.fr/plan-your-visit/practical-information" },
  { id: "reina-sofia", name: { it: "Museo Reina Sofía", en: "Reina Sofía Museum" }, countries: ["ES"], match: [["reina sofia"]], closed: [2], source: "https://www.visitmadrid.es/hacer/que-hacer/cultura/museos/museos-arte/museo-nacional-centro-arte-reina-sofia" },
  { id: "picasso-barcelona", name: { it: "Museo Picasso di Barcellona", en: "Museu Picasso, Barcelona" }, countries: ["ES"], match: [["museu picasso", "museo picasso", "picasso museum"], ["barcelona", "barcellona"]], closed: [1], source: "https://museupicassobcn.cat/en/plan-your-visit/buy-tickets-and-opening-hours" },
  { id: "topkapi", name: { it: "Palazzo Topkapı", en: "Topkapı Palace" }, countries: ["TR"], match: [["topkapi"]], closed: [2], source: "Milli Saraylar İdaresi, Usul ve Esaslar, art. 6 (https://www.alomaliye.com/wp-content/uploads/2026/04/milli-usul-esaslar.pdf)" },
  { id: "dolmabahce", name: { it: "Palazzo Dolmabahçe", en: "Dolmabahçe Palace" }, countries: ["TR"], match: [["dolmabahce"]], closed: [1], source: "Milli Saraylar İdaresi, Usul ve Esaslar, art. 6 (https://www.alomaliye.com/wp-content/uploads/2026/04/milli-usul-esaslar.pdf)" },
  { id: "taj-mahal", name: { it: "Taj Mahal", en: "Taj Mahal" }, countries: ["IN"], match: [["taj mahal"]], closed: [5], source: "https://tajmahal.gov.in/visiting-hours.aspx" },
  { id: "palace-museum", name: { it: "Città Proibita (Museo del Palazzo)", en: "Forbidden City (Palace Museum)" }, countries: ["CN"], match: [["citta proibita", "forbidden city", "palace museum"]], not: ["taipei", "taiwan"], closed: [1], openOnHoliday: true, source: "https://english.beijing.gov.cn/specials/ticketing/museums/202407/t20240719_3752962.html" },
  { id: "national-museum-china", name: { it: "Museo Nazionale della Cina", en: "National Museum of China" }, countries: ["CN"], match: [["national museum of china", "museo nazionale della cina", "museo nazionale cinese"]], closed: [1], openOnHoliday: true, source: "https://english.beijing.gov.cn/latest/news/202511/t20251101_4249869.html" },
  { id: "ghibli", name: { it: "Museo Ghibli", en: "Ghibli Museum" }, countries: ["JP"], match: [["ghibli"]], closed: [2], note: { it: "Biglietti solo su prenotazione, con date fissate in anticipo.", en: "Tickets by advance reservation only." }, source: "https://www.gotokyo.org/en/spot/60/index.html" },
  { id: "tokyo-national-museum", name: { it: "Museo Nazionale di Tokyo", en: "Tokyo National Museum" }, countries: ["JP"], match: [["tokyo national museum", "museo nazionale di tokyo"]], closed: [1], openOnHoliday: true, shiftAfterHoliday: true, source: "https://www.tokyoartbeat.com/en/venues/-/1DC8EF86" },
  { id: "gyeongbokgung", name: { it: "Palazzo Gyeongbokgung", en: "Gyeongbokgung Palace" }, countries: ["KR"], match: [["gyeongbok"]], closed: [2], source: "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?vcontsId=124533" },
  { id: "deoksugung", name: { it: "Palazzo Deoksugung", en: "Deoksugung Palace" }, countries: ["KR"], match: [["deoksu"]], closed: [1], source: "https://english.visitkorea.or.kr/svc/contents/infoHtmlView.do?vcontsId=124533" },
  { id: "ho-chi-minh-mausoleum", name: { it: "Mausoleo di Ho Chi Minh", en: "Ho Chi Minh Mausoleum" }, countries: ["VN"], match: [["mausoleo", "mausoleum", "lang chu tich"], ["ho chi minh"]], closed: [1, 5], note: { it: "Aperto solo la mattina (circa 7:30-10:30 in estate, 8-11 in inverno).", en: "Open mornings only (about 7:30-10:30am in summer, 8-11am in winter)." }, source: "https://e.vnexpress.net/news/travel/places/ho-chi-minh-mausoleum-4823195.html" },
  { id: "louvre-abu-dhabi", name: { it: "Louvre Abu Dhabi", en: "Louvre Abu Dhabi" }, countries: ["AE"], match: [["louvre"], ["abu dhabi"]], closed: [1], source: "https://louvreabudhabi.ae/en/visit/plan-your-visit" },
  { id: "met", name: { it: "Metropolitan Museum of Art", en: "Metropolitan Museum of Art" }, countries: ["US"], match: [["metropolitan museum"]], not: ["opera"], closed: [3], source: "https://metmuseum.org/visit/plan-your-visit" },
  { id: "antropologia-mexico", name: { it: "Museo Nazionale di Antropologia (Città del Messico)", en: "National Museum of Anthropology (Mexico City)" }, countries: ["MX"], match: [["antropologia", "anthropology"]], closed: [1], source: "https://lugares.inah.gob.mx/en/node/4955" },
  { id: "frida-kahlo", name: { it: "Museo Frida Kahlo (Casa Azul)", en: "Frida Kahlo Museum (Casa Azul)" }, countries: ["MX"], match: [["frida kahlo", "casa azul"]], closed: [1], source: "https://www.museofridakahlo.org.mx/?lang=en" },
];

/** Visite con orari ridotti in un giorno della settimana (non chiusure). */
export const SITE_PARTIAL: (Omit<SiteClosure, "closed" | "openLastSunday" | "openOnHoliday" | "shiftAfterHoliday"> & { day: number; text: { it: string; en: string } })[] = [
  { id: "sheikh-zayed", name: { it: "Grande Moschea Sheikh Zayed", en: "Sheikh Zayed Grand Mosque" }, countries: ["AE"], match: [["sheikh zayed"]], day: 5, text: { it: "di venerdì i visitatori entrano solo 9:00-11:30 e 14:30-20:30 (prenotazione online obbligatoria)", en: "on Fridays visitors are admitted only 9:00-11:30am and 2:30-8:30pm (online booking required)" }, source: "https://szgmc.gov.ae/en/worshippers/en-v-visiting-hours" },
];
