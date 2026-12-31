// Le compagnie aeree che Zefiro conosce e la loro alleanza (file piccolo, usato anche dallo schermo per riconoscere i nomi).
// Fonti: siti delle tre alleanze e comunicati ufficiali, controllati il 31/12/2026. Cosa rifare e quando: docs/VOLI.md.
// ITA Airways è in Star Alliance dal 1° aprile 2026; Asiana ne è uscita il 16 dicembre 2026 (si fonde in Korean Air, SkyTeam);
// Hawaiian è in oneworld da aprile 2026; Aeroflot (SkyTeam) e S7 (oneworld) sono sospese.

export type Alliance = "star" | "sky" | "one";
export const ALLIANCE_NAME: Record<Alliance, string> = { star: "Star Alliance", sky: "SkyTeam", one: "oneworld" };

export type Airline = { name: string; ally?: Alliance; /** altri nomi con cui la si chiama, già in minuscolo */ also?: string[] };

export const AIRLINES: Record<string, Airline> = {
  // Star Alliance (25)
  A3: { name: "Aegean", ally: "star" },
  AC: { name: "Air Canada", ally: "star" },
  CA: { name: "Air China", ally: "star" },
  AI: { name: "Air India", ally: "star" },
  NZ: { name: "Air New Zealand", ally: "star" },
  NH: { name: "ANA", ally: "star", also: ["all nippon", "all nippon airways"] },
  OS: { name: "Austrian", ally: "star", also: ["austrian airlines"] },
  AV: { name: "Avianca", ally: "star" },
  SN: { name: "Brussels Airlines", ally: "star" },
  CM: { name: "Copa Airlines", ally: "star" },
  OU: { name: "Croatia Airlines", ally: "star" },
  MS: { name: "EgyptAir", ally: "star", also: ["egypt air"] },
  ET: { name: "Ethiopian Airlines", ally: "star", also: ["ethiopian"] },
  BR: { name: "EVA Air", ally: "star" },
  AZ: { name: "ITA Airways", ally: "star", also: ["ita", "alitalia"] },
  LO: { name: "LOT", ally: "star", also: ["lot polish"] },
  LH: { name: "Lufthansa", ally: "star" },
  ZH: { name: "Shenzhen Airlines", ally: "star" },
  SQ: { name: "Singapore Airlines", ally: "star" },
  SA: { name: "South African Airways", ally: "star" },
  LX: { name: "Swiss", ally: "star", also: ["swiss air", "swissair"] },
  TP: { name: "TAP Air Portugal", ally: "star", also: ["tap", "tap portugal", "air portugal"] },
  TG: { name: "Thai Airways", ally: "star", also: ["thai"] },
  TK: { name: "Turkish Airlines", ally: "star", also: ["turkish"] },
  UA: { name: "United", ally: "star", also: ["united airlines"] },
  // SkyTeam (18 attive)
  AR: { name: "Aerolíneas Argentinas", ally: "sky", also: ["aerolineas"] },
  AM: { name: "Aeroméxico", ally: "sky" },
  UX: { name: "Air Europa", ally: "sky" },
  AF: { name: "Air France", ally: "sky", also: ["airfrance"] },
  CI: { name: "China Airlines", ally: "sky" },
  MU: { name: "China Eastern", ally: "sky" },
  DL: { name: "Delta", ally: "sky", also: ["delta air lines", "delta airlines"] },
  GA: { name: "Garuda Indonesia", ally: "sky", also: ["garuda"] },
  KQ: { name: "Kenya Airways", ally: "sky" },
  KL: { name: "KLM", ally: "sky" },
  KE: { name: "Korean Air", ally: "sky" },
  ME: { name: "Middle East Airlines", ally: "sky" },
  SV: { name: "Saudia", ally: "sky" },
  SK: { name: "SAS", ally: "sky", also: ["scandinavian airlines", "scandinavian"] },
  RO: { name: "TAROM", ally: "sky" },
  VN: { name: "Vietnam Airlines", ally: "sky" },
  VS: { name: "Virgin Atlantic", ally: "sky" },
  MF: { name: "XiamenAir", ally: "sky", also: ["xiamen air"] },
  // oneworld (16, contando Hawaiian)
  AS: { name: "Alaska Airlines", ally: "one" },
  AA: { name: "American Airlines", ally: "one", also: ["american"] },
  BA: { name: "British Airways", ally: "one", also: ["british"] },
  CX: { name: "Cathay Pacific", ally: "one", also: ["cathay"] },
  FJ: { name: "Fiji Airways", ally: "one" },
  AY: { name: "Finnair", ally: "one" },
  HA: { name: "Hawaiian Airlines", ally: "one" },
  IB: { name: "Iberia", ally: "one" },
  JL: { name: "Japan Airlines", ally: "one", also: ["jal"] },
  MH: { name: "Malaysia Airlines", ally: "one" },
  WY: { name: "Oman Air", ally: "one" },
  QF: { name: "Qantas", ally: "one" },
  QR: { name: "Qatar Airways", ally: "one", also: ["qatar"] },
  AT: { name: "Royal Air Maroc", ally: "one" },
  RJ: { name: "Royal Jordanian", ally: "one" },
  UL: { name: "SriLankan Airlines", ally: "one", also: ["srilankan"] },
  // fuori dalle alleanze
  EK: { name: "Emirates" },
  EY: { name: "Etihad", also: ["etihad airways"] },
  FZ: { name: "flydubai" },
  EI: { name: "Aer Lingus" },
  KM: { name: "KM Malta Airlines", also: ["air malta"] },
  LG: { name: "Luxair" },
  FI: { name: "Icelandair" },
  GF: { name: "Gulf Air" },
  KU: { name: "Kuwait Airways" },
  RX: { name: "Riyadh Air" },
  XY: { name: "flynas" },
  OV: { name: "SalamAir" },
  LY: { name: "El Al" },
  TU: { name: "Tunisair" },
  SM: { name: "Air Cairo" },
  "3O": { name: "Air Arabia Maroc" },
  G9: { name: "Air Arabia" },
  MK: { name: "Air Mauritius" },
  HM: { name: "Air Seychelles" },
  SS: { name: "Corsair" },
  TX: { name: "Air Caraïbes" },
  BF: { name: "French Bee" },
  TN: { name: "Air Tahiti Nui" },
  LA: { name: "LATAM" },
  G3: { name: "GOL" },
  TS: { name: "Air Transat" },
  WS: { name: "WestJet" },
  B6: { name: "JetBlue" },
  B0: { name: "La Compagnie" },
  N0: { name: "Norse Atlantic" },
  DE: { name: "Condor" },
  "4Y": { name: "Discover Airlines" },
  WK: { name: "Edelweiss" },
  LL: { name: "Level" },
  "2W": { name: "World2Fly" },
  B4: { name: "Beond" },
  "6E": { name: "IndiGo" },
  HY: { name: "Uzbekistan Airways" },
  HH: { name: "Qanot Sharq" },
  HU: { name: "Hainan Airlines" },
  HO: { name: "Juneyao Air" },
  "3U": { name: "Sichuan Airlines" },
  TW: { name: "Trinity Airways" },
  PR: { name: "Philippine Airlines" },
  VA: { name: "Virgin Australia" },
  TR: { name: "Scoot" },
  BG: { name: "Biman Bangladesh" },
  AH: { name: "Air Algérie" },
  NO: { name: "Neos" },
  // solo per i bagagli (Europa e low cost)
  FR: { name: "Ryanair" },
  U2: { name: "easyJet", also: ["easy jet"] },
  W6: { name: "Wizz Air", also: ["wizz", "wizzair"] },
  VY: { name: "Vueling" },
  V7: { name: "Volotea" },
  HV: { name: "Transavia" },
  EW: { name: "Eurowings" },
  XZ: { name: "Aeroitalia" },
  D8: { name: "Norwegian" },
  PC: { name: "Pegasus" },
  BT: { name: "airBaltic" },
  JU: { name: "Air Serbia" },
  EN: { name: "Air Dolomiti" },
  X3: { name: "TUI fly" },
};

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

const NAMES: [string, string][] = Object.entries(AIRLINES)
  .flatMap(([code, a]) => [plain(a.name), ...(a.also ?? [])].map((name): [string, string] => [name, code]))
  .sort((a, b) => b[0].length - a[0].length);
// nomi che sono anche parole comuni: valgono solo se si sta parlando di voli (lo controlla chi chiama)
/** Le compagnie nominate in un testo già ripulito (norm), nell'ordine in cui compaiono. */
export function airlinesIn(said: string): string[] {
  let left = ` ${said} `;
  const found: { code: string; at: number }[] = [];
  for (const [name, code] of NAMES) {
    const at = left.indexOf(` ${name} `);
    if (at < 0) continue;
    if (!found.some((f) => f.code === code)) found.push({ code, at });
    left = left.replaceAll(` ${name} `, ` ${"_".repeat(name.length)} `);
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.code);
}
