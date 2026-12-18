// Piccolo dizionario delle mete più richieste, per leggere le richieste dei clienti SENZA AI.
// Coordinate indicative (centro della località o della zona), usate solo per stimare distanze in linea d'aria.
// ztl: centro storico a traffico limitato (con l'auto a noleggio non si entra).
// noCars: in città non si circola in auto.

export type GazetteerPlace = {
  key: string;
  it: string;
  en: string;
  country: string;
  lat?: number;
  lon?: number;
  // area: zona ampia (campagna, costa, lago) e non una città
  area?: boolean;
  ztl?: boolean;
  noCars?: boolean;
  aliases: string[];
};

export const GAZETTEER: GazetteerPlace[] = [
  // ── Italia ──
  { key: "roma", it: "Roma", en: "Rome", country: "IT", lat: 41.9, lon: 12.5, ztl: true, aliases: ["roma", "rome"] },
  { key: "firenze", it: "Firenze", en: "Florence", country: "IT", lat: 43.77, lon: 11.25, ztl: true, aliases: ["firenze", "florence"] },
  { key: "venezia", it: "Venezia", en: "Venice", country: "IT", lat: 45.44, lon: 12.33, noCars: true, aliases: ["venezia", "venice"] },
  { key: "milano", it: "Milano", en: "Milan", country: "IT", lat: 45.46, lon: 9.19, ztl: true, aliases: ["milano", "milan"] },
  { key: "como", it: "Lago di Como", en: "Lake Como", country: "IT", lat: 45.98, lon: 9.26, area: true, aliases: ["lago di como", "lake como", "bellagio", "varenna", "menaggio", "tremezzo", "como lake"] },
  { key: "maggiore", it: "Lago Maggiore", en: "Lake Maggiore", country: "IT", lat: 45.88, lon: 8.53, area: true, aliases: ["lago maggiore", "lake maggiore", "stresa", "isole borromee", "borromean islands"] },
  { key: "garda", it: "Lago di Garda", en: "Lake Garda", country: "IT", lat: 45.49, lon: 10.61, area: true, aliases: ["lago di garda", "lake garda", "sirmione", "riva del garda", "malcesine"] },
  { key: "toscana", it: "Campagna toscana", en: "Tuscan countryside", country: "IT", lat: 43.4, lon: 11.3, area: true, aliases: ["tuscan countryside", "campagna toscana", "toscana", "tuscany", "val d'orcia", "val dorcia", "maremma"] },
  { key: "chianti", it: "Chianti", en: "Chianti", country: "IT", lat: 43.58, lon: 11.32, area: true, aliases: ["chianti", "greve in chianti", "radda", "castellina"] },
  { key: "siena", it: "Siena", en: "Siena", country: "IT", lat: 43.32, lon: 11.33, ztl: true, aliases: ["siena"] },
  { key: "san-gimignano", it: "San Gimignano", en: "San Gimignano", country: "IT", lat: 43.47, lon: 11.04, ztl: true, aliases: ["san gimignano"] },
  { key: "montepulciano", it: "Montepulciano", en: "Montepulciano", country: "IT", lat: 43.1, lon: 11.78, aliases: ["montepulciano", "pienza", "montalcino"] },
  { key: "lucca", it: "Lucca", en: "Lucca", country: "IT", lat: 43.84, lon: 10.5, ztl: true, aliases: ["lucca"] },
  { key: "pisa", it: "Pisa", en: "Pisa", country: "IT", lat: 43.72, lon: 10.4, ztl: true, aliases: ["pisa"] },
  { key: "grotta-giusti", it: "Grotta Giusti (Monsummano Terme)", en: "Grotta Giusti (Monsummano Terme)", country: "IT", lat: 43.87, lon: 10.81, aliases: ["grotta giusti", "monsummano"] },
  { key: "saturnia", it: "Terme di Saturnia", en: "Saturnia hot springs", country: "IT", lat: 42.65, lon: 11.51, aliases: ["saturnia"] },
  { key: "cinque-terre", it: "Cinque Terre", en: "Cinque Terre", country: "IT", lat: 44.13, lon: 9.68, area: true, noCars: true, aliases: ["cinque terre", "monterosso", "vernazza", "manarola", "riomaggiore", "corniglia"] },
  { key: "portofino", it: "Portofino", en: "Portofino", country: "IT", lat: 44.3, lon: 9.21, aliases: ["portofino", "santa margherita ligure"] },
  { key: "genova", it: "Genova", en: "Genoa", country: "IT", lat: 44.41, lon: 8.93, aliases: ["genova", "genoa"] },
  { key: "torino", it: "Torino", en: "Turin", country: "IT", lat: 45.07, lon: 7.69, ztl: true, aliases: ["torino", "turin"] },
  { key: "langhe", it: "Langhe", en: "Langhe", country: "IT", lat: 44.7, lon: 8.03, area: true, aliases: ["langhe", "alba", "barolo", "piedmont wine", "barbaresco"] },
  { key: "bologna", it: "Bologna", en: "Bologna", country: "IT", lat: 44.49, lon: 11.34, ztl: true, aliases: ["bologna"] },
  { key: "verona", it: "Verona", en: "Verona", country: "IT", lat: 45.44, lon: 10.99, ztl: true, aliases: ["verona"] },
  { key: "dolomiti", it: "Dolomiti", en: "Dolomites", country: "IT", lat: 46.54, lon: 12.14, area: true, aliases: ["dolomiti", "dolomites", "cortina", "val gardena", "alta badia"] },
  { key: "napoli", it: "Napoli", en: "Naples", country: "IT", lat: 40.85, lon: 14.27, ztl: true, aliases: ["napoli", "naples"] },
  { key: "amalfi", it: "Costiera Amalfitana", en: "Amalfi Coast", country: "IT", lat: 40.63, lon: 14.55, area: true, aliases: ["costiera amalfitana", "amalfi coast", "amalfi", "positano", "ravello", "praiano"] },
  { key: "sorrento", it: "Sorrento", en: "Sorrento", country: "IT", lat: 40.63, lon: 14.38, aliases: ["sorrento"] },
  { key: "capri", it: "Capri", en: "Capri", country: "IT", lat: 40.55, lon: 14.24, noCars: true, aliases: ["capri", "anacapri"] },
  { key: "pompei", it: "Pompei", en: "Pompeii", country: "IT", lat: 40.75, lon: 14.49, aliases: ["pompei", "pompeii"] },
  { key: "puglia", it: "Puglia", en: "Puglia", country: "IT", lat: 40.8, lon: 17.2, area: true, aliases: ["puglia", "apulia", "valle d'itria", "alberobello", "ostuni", "polignano"] },
  { key: "lecce", it: "Lecce", en: "Lecce", country: "IT", lat: 40.35, lon: 18.17, ztl: true, aliases: ["lecce", "salento"] },
  { key: "matera", it: "Matera", en: "Matera", country: "IT", lat: 40.67, lon: 16.6, aliases: ["matera"] },
  { key: "palermo", it: "Palermo", en: "Palermo", country: "IT", lat: 38.12, lon: 13.36, ztl: true, aliases: ["palermo"] },
  { key: "taormina", it: "Taormina", en: "Taormina", country: "IT", lat: 37.85, lon: 15.29, ztl: true, aliases: ["taormina"] },
  { key: "siracusa", it: "Siracusa", en: "Syracuse", country: "IT", lat: 37.08, lon: 15.29, aliases: ["siracusa", "syracuse", "ortigia", "noto"] },
  { key: "sicilia", it: "Sicilia", en: "Sicily", country: "IT", lat: 37.6, lon: 14.0, area: true, aliases: ["sicilia", "sicily"] },
  { key: "sardegna", it: "Sardegna", en: "Sardinia", country: "IT", lat: 40.1, lon: 9.0, area: true, aliases: ["sardegna", "sardinia", "costa smeralda", "porto cervo"] },
  { key: "umbria", it: "Umbria", en: "Umbria", country: "IT", lat: 43.0, lon: 12.4, area: true, aliases: ["umbria", "assisi", "perugia", "orvieto", "spello"] },
  // ── Città straniere più citate come arrivo o tappa ──
  { key: "parigi", it: "Parigi", en: "Paris", country: "FR", lat: 48.86, lon: 2.35, aliases: ["parigi", "paris"] },
  { key: "londra", it: "Londra", en: "London", country: "GB", lat: 51.51, lon: -0.13, aliases: ["londra", "london"] },
  { key: "madrid", it: "Madrid", en: "Madrid", country: "ES", lat: 40.42, lon: -3.7, aliases: ["madrid"] },
  { key: "barcellona", it: "Barcellona", en: "Barcelona", country: "ES", lat: 41.39, lon: 2.17, aliases: ["barcellona", "barcelona"] },
  { key: "istanbul", it: "Istanbul", en: "Istanbul", country: "TR", aliases: ["istanbul"] },
  { key: "agra", it: "Agra", en: "Agra", country: "IN", aliases: ["agra"] },
  { key: "pechino", it: "Pechino", en: "Beijing", country: "CN", aliases: ["pechino", "beijing"] },
  { key: "tokyo", it: "Tokyo", en: "Tokyo", country: "JP", aliases: ["tokyo"] },
  { key: "kyoto", it: "Kyoto", en: "Kyoto", country: "JP", aliases: ["kyoto"] },
  { key: "seul", it: "Seul", en: "Seoul", country: "KR", aliases: ["seul", "seoul"] },
  { key: "hanoi", it: "Hanoi", en: "Hanoi", country: "VN", aliases: ["hanoi"] },
  { key: "abu-dhabi", it: "Abu Dhabi", en: "Abu Dhabi", country: "AE", aliases: ["abu dhabi"] },
  { key: "dubai", it: "Dubai", en: "Dubai", country: "AE", aliases: ["dubai"] },
  { key: "new-york", it: "New York", en: "New York", country: "US", aliases: ["new york", "nyc", "manhattan"] },
  { key: "citta-del-messico", it: "Città del Messico", en: "Mexico City", country: "MX", aliases: ["citta del messico", "mexico city", "ciudad de mexico"] },
  { key: "bali", it: "Bali", en: "Bali", country: "ID", aliases: ["bali", "ubud", "seminyak"] },
  { key: "bangkok", it: "Bangkok", en: "Bangkok", country: "TH", aliases: ["bangkok"] },
  { key: "phuket", it: "Phuket", en: "Phuket", country: "TH", aliases: ["phuket"] },
  { key: "maldive", it: "Maldive", en: "Maldives", country: "MV", aliases: ["maldive", "maldives"] },
  { key: "zanzibar", it: "Zanzibar", en: "Zanzibar", country: "TZ", aliases: ["zanzibar"] },
  { key: "marrakech", it: "Marrakech", en: "Marrakech", country: "MA", aliases: ["marrakech", "marrakesh"] },
  { key: "santorini", it: "Santorini", en: "Santorini", country: "GR", aliases: ["santorini"] },
  { key: "mykonos", it: "Mykonos", en: "Mykonos", country: "GR", aliases: ["mykonos"] },
  { key: "atene", it: "Atene", en: "Athens", country: "GR", aliases: ["atene", "athens"] },
  { key: "lisbona", it: "Lisbona", en: "Lisbon", country: "PT", aliases: ["lisbona", "lisbon", "lisboa"] },
  { key: "amsterdam", it: "Amsterdam", en: "Amsterdam", country: "NL", aliases: ["amsterdam"] },
  { key: "vienna", it: "Vienna", en: "Vienna", country: "AT", aliases: ["vienna", "wien"] },
  { key: "praga", it: "Praga", en: "Prague", country: "CZ", aliases: ["praga", "prague"] },
];

// Città di ciascun luogo con chiusura settimanale verificata (src/data/siteClosures.ts)
export const SITE_CITY: Record<string, string> = {
  uffizi: "firenze",
  pitti: "firenze",
  "accademia-firenze": "firenze",
  borghese: "roma",
  vaticani: "roma",
  cenacolo: "milano",
  brera: "milano",
  mann: "napoli",
  louvre: "parigi",
  orsay: "parigi",
  versailles: "parigi",
  "reina-sofia": "madrid",
  "picasso-barcelona": "barcellona",
  topkapi: "istanbul",
  dolmabahce: "istanbul",
  "taj-mahal": "agra",
  "palace-museum": "pechino",
  "national-museum-china": "pechino",
  ghibli: "tokyo",
  "tokyo-national-museum": "tokyo",
  gyeongbokgung: "seul",
  deoksugung: "seul",
  "ho-chi-minh-mausoleum": "hanoi",
  "louvre-abu-dhabi": "abu-dhabi",
  met: "new-york",
  "antropologia-mexico": "citta-del-messico",
  "frida-kahlo": "citta-del-messico",
};
