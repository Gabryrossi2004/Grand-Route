// Bagagli delle compagnie, per le risposte di Zefiro (solo server). Regole generali di Economy: il biglietto vale sempre di più.
// Bagaglio a mano: tabella verificata compagnia per compagnia tra il 22 e il 30 dicembre 2026, confrontata con i siti ufficiali di ITA,
// Lufthansa, British Airways, Emirates, Qatar ed Etihad. Stiva: solo dove l'abbiamo letta sul sito della compagnia («hold»);
// dove manca si dice che dipende dalla tariffa. Come si aggiorna: docs/VOLI.md.

export const BAGS_CHECKED = { it: "31 dicembre 2026", en: "31 December 2026" };

type Two = { it: string; en: string };
export type Bags = {
  /** bagaglio in cabina: misure in cm e kg (null = la compagnia non indica il peso) */
  cabin: string;
  kg: number | null;
  /** borsa sotto il sedile: misure, kg se indicati; null = non prevista o non dichiarata */
  under: string | null;
  underKg?: number;
  /** il peso vale per borsa e trolley insieme */
  together?: true;
  /** il trolley si paga (o si prende con la tariffa superiore): gratis solo la borsa */
  paid?: true;
  note?: Two;
  hold?: Two;
};

export const BAGS: Record<string, Bags> = {
  AZ: {
    cabin: "55×40×23", kg: 8, under: "40×30×15",
    note: { it: "La tariffa Economy Basic comprende solo la borsa piccola.", en: "The Economy Basic fare only includes the small bag." },
    hold: {
      it: "Basic e Light: nessuna valigia. Altre tariffe Economy: 1 da 23 kg (su alcune rotte, come il Giappone, 2). Premium Economy: 2 da 23 kg. Business: 2 da 32 kg (23 kg sui voli in Italia; la Business Comfort ne ha una sola).",
      en: "Basic and Light: no checked bag. Other Economy fares: 1 of 23 kg (2 on some routes, such as Japan). Premium Economy: 2 of 23 kg. Business: 2 of 32 kg (23 kg on flights within Italy; Business Comfort only has one).",
    },
  },
  LH: {
    cabin: "55×40×23", kg: 8, under: "40×30×15",
    note: { it: "In Europa la tariffa Economy Basic comprende solo la borsa piccola.", en: "Within Europe the Economy Basic fare only includes the small bag." },
    hold: {
      it: "Economy Basic e Light: nessuna valigia, anche sui voli lunghi. Altre tariffe Economy: 1 da 23 kg. Premium Economy: 2 da 23 kg (Light 1). Business: 2 da 32 kg (le tariffe più basse 1).",
      en: "Economy Basic and Light: no checked bag, long-haul included. Other Economy fares: 1 of 23 kg. Premium Economy: 2 of 23 kg (Light 1). Business: 2 of 32 kg (1 on the lowest fares).",
    },
  },
  EK: {
    cabin: "55×38×22", kg: 7, under: null,
    hold: {
      it: "Economy, in kg totali: Special 20, Saver 25, Flex 30, Flex Plus 35. Premium Economy 35, Business 40. Da e per le Americhe e in partenza dall'Africa si contano le valigie: Special 1 da 23 kg, le altre 2 (tra Europa e Stati Uniti la Saver ne ha 1).",
      en: "Economy, total kg: Special 20, Saver 25, Flex 30, Flex Plus 35. Premium Economy 35, Business 40. To and from the Americas and from Africa bags are counted: Special 1 of 23 kg, the others 2 (between Europe and the US, Saver has 1).",
    },
  },
  QR: {
    cabin: "50×37×25", kg: 7, under: null,
    hold: {
      it: "Economy, in kg totali: Lite 20, Classic 25, Convenience 30, Comfort 35. Business 40. Per Africa e Americhe si contano le valigie: Lite 1 da 23 kg, Classic 2 da 23 kg.",
      en: "Economy, total kg: Lite 20, Classic 25, Convenience 30, Comfort 35. Business 40. For Africa and the Americas bags are counted: Lite 1 of 23 kg, Classic 2 of 23 kg.",
    },
  },
  EY: {
    cabin: "56×36×23", kg: 7, under: null,
    hold: {
      it: "Economy Basic: nessuna valigia. Altre tariffe: kg totali indicati sul biglietto; da e per Stati Uniti, Canada, Marocco e Tunisia 2 da 23 kg. Nessuna valigia può superare i 32 kg.",
      en: "Economy Basic: no checked bag. Other fares: total kg shown on the ticket; to and from the US, Canada, Morocco and Tunisia 2 of 23 kg. No single bag over 32 kg.",
    },
  },
  BA: {
    cabin: "56×45×25", kg: null, under: "40×30×15",
    hold: {
      it: "Economy Basic: nessuna valigia. Economy: 1 da 23 kg. Premium Economy: 2 da 23 kg (su alcune rotte 1). Business: 2 da 32 kg.",
      en: "Economy Basic: no checked bag. Economy: 1 of 23 kg. Premium Economy: 2 of 23 kg (1 on some routes). Business: 2 of 32 kg.",
    },
  },
  TG: {
    cabin: "", kg: null, under: null,
    hold: {
      it: "Economy Saver e Standard: 23 kg. Economy Flexi: 30 kg, oppure 2 valigie da 23 kg sulle rotte dove si contano i colli. Alcune tariffe Saver sono senza valigia: guarda il biglietto.",
      en: "Economy Saver and Standard: 23 kg. Economy Flexi: 30 kg, or 2 bags of 23 kg on routes where bags are counted. Some Saver fares have no checked bag: check the ticket.",
    },
  },
  AF: { cabin: "55×35×25", kg: 12, under: "40×30×15", together: true },
  KL: { cabin: "55×35×25", kg: 12, under: "40×30×15", together: true },
  TK: { cabin: "55×40×23", kg: 8, under: "40×30×15", underKg: 4 },
  LX: { cabin: "55×40×23", kg: 8, under: "40×30×15" },
  OS: { cabin: "55×40×23", kg: 8, under: "40×30×15" },
  SN: { cabin: "55×40×23", kg: 8, under: "40×30×15" },
  EN: { cabin: "55×40×23", kg: 8, under: "40×30×15" },
  IB: { cabin: "56×40×25", kg: 10, under: "40×30×15" },
  UX: { cabin: "55×35×25", kg: 10, under: "40×30×15" },
  TP: { cabin: "55×40×25", kg: 10, under: "40×30×15", underKg: 2 },
  AY: { cabin: "55×40×23", kg: 8, under: "40×30×15", together: true },
  SK: { cabin: "55×40×23", kg: 8, under: "40×30×15" },
  LO: { cabin: "55×40×23", kg: 8, under: "40×35×12", underKg: 2 },
  A3: { cabin: "55×40×23", kg: 8, under: null },
  EI: { cabin: "55×40×24", kg: 10, under: "40×30×20" },
  FI: { cabin: "55×40×20", kg: 10, under: "40×30×15" },
  OU: { cabin: "55×40×23", kg: 8, under: "40×30×10", underKg: 4 },
  JU: { cabin: "55×40×23", kg: 8, under: null, underKg: 4 },
  BT: { cabin: "55×40×23", kg: 8, under: "40×30×15", together: true },
  KM: { cabin: "55×40×25", kg: 10, under: "40×34×18" },
  AT: { cabin: "55×40×25", kg: 10, under: "40×30×15", underKg: 2 },
  DL: { cabin: "56×35×23", kg: null, under: null },
  AA: { cabin: "56×36×23", kg: null, under: "45×35×20" },
  UA: { cabin: "56×35×23", kg: null, under: "43×25×22" },
  AC: { cabin: "55×40×23", kg: null, under: "33×43×16" },
  AI: { cabin: "55×40×20", kg: 7, under: "40×30×20", underKg: 3 },
  SQ: { cabin: "115 cm", kg: 7, under: "40×30×10" },
  CX: { cabin: "56×36×23", kg: 7, under: "40×30×15", together: true },
  NH: { cabin: "55×40×25", kg: 10, under: "40×30×20", together: true },
  JL: { cabin: "55×40×25", kg: 10, under: null, together: true },
  QF: { cabin: "56×36×23", kg: 7, under: null },
  NO: { cabin: "55×40×20", kg: 8, under: "40×30×20" },
  FZ: { cabin: "55×38×20", kg: 7, under: "25×33×20" },
  G9: { cabin: "55×40×20", kg: 7, under: "25×33×20", underKg: 3 },
  DE: { cabin: "55×40×23", kg: 8, under: "40×30×15", together: true },
  N0: { cabin: "56×45×25", kg: 10, under: "40×30×15" },
  PC: { cabin: "55×40×23", kg: 8, under: "40×30×15", underKg: 3 },
  FR: { cabin: "55×40×20", kg: 10, under: "40×30×20", paid: true },
  W6: { cabin: "55×40×23", kg: 10, under: "40×30×20", underKg: 10, paid: true },
  U2: { cabin: "56×45×25", kg: 15, under: "45×36×20", underKg: 15, paid: true },
  VY: { cabin: "55×40×20", kg: 10, under: "40×30×20", paid: true },
  V7: { cabin: "55×40×25", kg: 10, under: "40×30×20", together: true, paid: true },
  HV: { cabin: "55×40×25", kg: 10, under: "40×30×20", together: true, paid: true },
  EW: { cabin: "55×40×23", kg: 8, under: "40×30×25" },
  D8: { cabin: "55×40×23", kg: 10, under: "40×30×20", together: true },
  XZ: { cabin: "55×40×20", kg: 10, under: "40×30×20", underKg: 10 },
  X3: { cabin: "55×40×20", kg: 10, under: "40×30×20", underKg: 6 },
};
