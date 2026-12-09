// Calcolo della fattura del fornitore: righe, IVA per aliquota/natura, ritenuta d'acconto, marca da bollo, totali.
// Tutti i conti si fanno in centesimi interi, così non ci sono errori di arrotondamento.
// Nessun import: questo file si prova anche da solo (scripts di verifica).

export type Regime = "RF01" | "RF02" | "RF19"; // ordinario, minimi, forfettario
export type Natura = "N1" | "N2.1" | "N2.2" | "N4";
export type LineKind = "servizio" | "spesa" | "bollo";

export const VAT_RATES = [22, 10, 5, 4, 0] as const;

export const NATURE: Record<Natura, { label: string; norma: string }> = {
  N1: { label: "Esclusa art. 15 (spese anticipate, bollo)", norma: "Escluso art. 15 DPR 633/72" },
  "N2.1": { label: "Non soggetta art. 7-ter (servizi a clienti UE)", norma: "Non soggetta art. 7-ter DPR 633/72" },
  "N2.2": { label: "Non soggetta (regime forfettario)", norma: "Operazione in franchigia da IVA ai sensi dell'art. 1, commi 54-89, L. 190/2014" },
  N4: { label: "Esente art. 10", norma: "Esente art. 10 DPR 633/72" },
};

const NATURE_EN: Record<Natura, string> = {
  N1: "Excluded, art. 15 (expenses paid on behalf, stamp duty)",
  "N2.1": "Not subject, art. 7-ter (services to EU clients)",
  "N2.2": "Not subject (flat-rate regime)",
  N4: "Exempt, art. 10",
};
// Nome della «natura» per l'interfaccia (in fattura resta il riferimento di legge italiano)
export const natureLabel = (n: Natura, lang = "it") => (lang === "en" ? NATURE_EN[n] : NATURE[n].label);

export const REGIMES: Record<Regime, string> = {
  RF01: "Ordinario",
  RF19: "Forfettario",
  RF02: "Contribuenti minimi",
};

export type Party = {
  name: string; // denominazione (o nome e cognome per le persone)
  person?: boolean;
  first_name?: string | null;
  last_name?: string | null;
  vat: string | null; // partita IVA (per l'estero con il prefisso del paese, es. FR123...)
  tax_code?: string | null;
  address: string;
  postal_code?: string | null;
  city: string;
  province?: string | null;
  country: string; // codice a 2 lettere
  sdi_code?: string | null;
  pec?: string | null;
};

export type InvoiceLine = {
  id: string;
  order_id?: string | null;
  kind: LineKind;
  description: string;
  quantity: number;
  unit?: string | null;
  unit_price: number; // senza IVA
  vat_rate: number; // 0 se c'è una natura
  natura?: Natura | null;
  ritenuta: boolean; // la riga è soggetta a ritenuta d'acconto
};

export type RitenutaSettings = { enabled: boolean; rate: number; type: "RT01" | "RT02"; causale: string };

export type InvoiceDoc = {
  version: 1;
  seller: Party;
  buyer: Party;
  regime: Regime;
  ritenuta: RitenutaSettings;
  lines: InvoiceLine[];
  bollo: boolean; // marca da bollo virtuale da 2 € sulla fattura
  payment: { iban?: string | null; bank?: string | null; method: "MP05" };
  notes?: string | null; // causale / note in fattura
};

export type Riepilogo = { vat_rate: number; natura: Natura | null; imponibile: number; imposta: number; norma: string | null };

export type Totals = {
  imponibile: number; // somma delle righe (bollo compreso, se addebitato)
  iva: number;
  totale: number; // totale documento
  ritenuta: number;
  ritenutaBase: number;
  bollo: number; // 2 se c'è la marca da bollo
  netto: number; // da pagare
  riepilogo: Riepilogo[];
  lineTotals: Record<string, number>;
};

export const BOLLO_AMOUNT = 2;
export const BOLLO_THRESHOLD = 77.47;

// ---- centesimi ----
export const toCents = (n: number): number => Math.round((Number(n) || 0) * 100 + (n >= 0 ? 1e-7 : -1e-7));
export const fromCents = (c: number): number => Math.round(c) / 100;
const pctOf = (cents: number, rate: number): number => {
  const raw = (cents * rate) / 100;
  return raw >= 0 ? Math.floor(raw + 0.5 + 1e-9) : -Math.floor(-raw + 0.5 + 1e-9);
};

// Totale di una riga: quantità × prezzo, arrotondato al centesimo
export function lineTotalCents(l: Pick<InvoiceLine, "quantity" | "unit_price">): number {
  const q = Number(l.quantity) || 0;
  const raw = q * (Number(l.unit_price) || 0) * 100;
  return raw >= 0 ? Math.floor(raw + 0.5 + 1e-7) : -Math.floor(-raw + 0.5 + 1e-7);
}

// Aliquota e natura di partenza per una riga, secondo il regime del fornitore
export function defaultTax(regime: Regime, kind: LineKind, defaultVat: number, defaultNatura: Natura | null): { vat_rate: number; natura: Natura | null } {
  if (kind === "spesa" || kind === "bollo") return { vat_rate: 0, natura: "N1" };
  if (regime === "RF19" || regime === "RF02") return { vat_rate: 0, natura: "N2.2" };
  if (defaultVat === 0) return { vat_rate: 0, natura: defaultNatura ?? "N2.1" };
  return { vat_rate: defaultVat, natura: null };
}

// La marca da bollo serve quando gli importi senza IVA superano 77,47 €
export function bolloRequired(lines: InvoiceLine[]): boolean {
  const base = lines
    .filter((l) => l.kind !== "bollo" && l.vat_rate === 0 && l.natura && ["N1", "N2.1", "N2.2", "N4"].includes(l.natura))
    .reduce((s, l) => s + lineTotalCents(l), 0);
  return base > toCents(BOLLO_THRESHOLD);
}

export function computeTotals(doc: Pick<InvoiceDoc, "lines" | "ritenuta" | "bollo">): Totals {
  const groups = new Map<string, { vat_rate: number; natura: Natura | null; imponibile: number }>();
  const lineTotals: Record<string, number> = {};
  let ritenutaBase = 0;
  for (const l of doc.lines) {
    const t = lineTotalCents(l);
    lineTotals[l.id] = fromCents(t);
    const natura = l.vat_rate === 0 ? (l.natura ?? null) : null;
    const key = `${l.vat_rate}|${natura ?? ""}`;
    const g = groups.get(key) ?? { vat_rate: l.vat_rate, natura, imponibile: 0 };
    g.imponibile += t;
    groups.set(key, g);
    if (doc.ritenuta.enabled && l.ritenuta && l.kind === "servizio") ritenutaBase += t;
  }
  const riepilogo: Riepilogo[] = [...groups.values()]
    .sort((a, b) => b.vat_rate - a.vat_rate || (a.natura ?? "").localeCompare(b.natura ?? ""))
    .map((g) => ({
      vat_rate: g.vat_rate,
      natura: g.natura,
      imponibile: fromCents(g.imponibile),
      imposta: fromCents(g.vat_rate > 0 ? pctOf(g.imponibile, g.vat_rate) : 0),
      norma: g.natura ? NATURE[g.natura].norma : null,
    }));
  const imponibile = riepilogo.reduce((s, r) => s + toCents(r.imponibile), 0);
  const iva = riepilogo.reduce((s, r) => s + toCents(r.imposta), 0);
  const ritenuta = doc.ritenuta.enabled ? pctOf(ritenutaBase, doc.ritenuta.rate) : 0;
  const totale = imponibile + iva;
  return {
    imponibile: fromCents(imponibile),
    iva: fromCents(iva),
    totale: fromCents(totale),
    ritenuta: fromCents(ritenuta),
    ritenutaBase: fromCents(ritenutaBase),
    bollo: doc.bollo ? BOLLO_AMOUNT : 0,
    netto: fromCents(totale - ritenuta),
    riepilogo,
    lineTotals,
  };
}

// Aggiunge o toglie la riga «rimborso marca da bollo» (quando il bollo è a carico del cliente)
export function withBolloLine(lines: InvoiceLine[], bollo: boolean, charge: boolean): InvoiceLine[] {
  const rest = lines.filter((l) => l.kind !== "bollo");
  if (!bollo || !charge) return rest;
  return [
    ...rest,
    { id: "bollo", kind: "bollo", description: "Rimborso spese marca da bollo", quantity: 1, unit: null, unit_price: BOLLO_AMOUNT, vat_rate: 0, natura: "N1", ritenuta: false },
  ];
}

// ---- controlli prima di emettere ----
const VAT_IT = /^\d{11}$/;
export function isValidItalianVat(v: string): boolean {
  if (!VAT_IT.test(v)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let d = Number(v[i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10 === Number(v[10]);
}

export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false;
  if (iban.startsWith("IT") && iban.length !== 27) return false;
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of moved) {
    const val = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of val) rem = (rem * 10 + Number(digit)) % 97;
  }
  return rem === 1;
}

export type Problem = { level: "errore" | "avviso"; text: string; where?: "profile" | "settings" };

// Cosa manca o non torna, in parole semplici. Gli «errori» bloccano l'XML; gli «avvisi» vanno solo letti.
export function checkInvoice(doc: InvoiceDoc, meta: { number: string | null; issueDate: string | null; currency: string }, lang = "it"): Problem[] {
  const p: Problem[] = [];
  const say = (it: string, en: string) => (lang === "en" ? en : it);
  const s = doc.seller;
  const b = doc.buyer;
  if (!meta.number?.trim()) p.push({ level: "errore", text: say("Manca il numero della fattura.", "The invoice number is missing.") });
  if (!meta.issueDate) p.push({ level: "errore", text: say("Manca la data della fattura.", "The invoice date is missing.") });
  if (doc.lines.length === 0) p.push({ level: "errore", text: say("La fattura non ha righe.", "The invoice has no lines.") });
  doc.lines.forEach((l, i) => {
    const n = i + 1;
    if (!l.description.trim()) p.push({ level: "errore", text: say(`Riga ${n}: manca la descrizione.`, `Line ${n}: the description is missing.`) });
    if (!(Number(l.quantity) > 0)) p.push({ level: "errore", text: say(`Riga ${n}: la quantità deve essere maggiore di zero.`, `Line ${n}: the quantity must be greater than zero.`) });
    if (l.vat_rate === 0 && !l.natura) p.push({ level: "errore", text: say(`Riga ${n}: senza IVA serve indicare il motivo (natura).`, `Line ${n}: without VAT you need to give the reason (VAT exemption code).`) });
    if (l.vat_rate > 0 && l.natura) p.push({ level: "errore", text: say(`Riga ${n}: con l'IVA non si indica la natura.`, `Line ${n}: with VAT, no exemption code is needed.`) });
    if (!(VAT_RATES as readonly number[]).includes(l.vat_rate)) p.push({ level: "errore", text: say(`Riga ${n}: aliquota IVA non valida.`, `Line ${n}: invalid VAT rate.`) });
  });
  const t = computeTotals(doc);
  if (t.totale <= 0) p.push({ level: "errore", text: say("Il totale della fattura deve essere maggiore di zero.", "The invoice total must be greater than zero.") });
  if (s.country === "IT") {
    if (!s.vat || !isValidItalianVat(s.vat)) p.push({ level: "errore", text: say("La tua partita IVA non è valida: correggila nel profilo.", "Your VAT number isn’t valid: correct it in your profile."), where: "profile" });
    if (!s.postal_code || !/^\d{5}$/.test(s.postal_code)) p.push({ level: "errore", text: say("Manca il CAP della tua sede (profilo).", "Your office postcode is missing (profile)."), where: "profile" });
    if (!s.province) p.push({ level: "errore", text: say("Manca la provincia della tua sede (profilo).", "Your office province is missing (profile)."), where: "profile" });
    if (s.person && (!s.first_name?.trim() || !s.last_name?.trim())) p.push({ level: "errore", text: say("Per una persona fisica servono nome e cognome (impostazioni di fatturazione).", "For an individual, first and last name are needed (billing settings)."), where: "settings" });
  }
  if (!s.address?.trim() || !s.city?.trim()) p.push({ level: "errore", text: say("Manca l'indirizzo della tua sede (profilo).", "Your office address is missing (profile)."), where: "profile" });
  if (!b.name?.trim()) p.push({ level: "errore", text: say("Manca il nome del cliente.", "The client’s name is missing.") });
  if (!b.address?.trim() || !b.city?.trim()) p.push({ level: "errore", text: say("Manca l'indirizzo del cliente.", "The client’s address is missing.") });
  if (b.country === "IT") {
    if (!b.vat && !b.tax_code) p.push({ level: "errore", text: say("Manca la partita IVA o il codice fiscale del cliente.", "The client’s VAT number or tax code is missing.") });
    if (b.vat && !isValidItalianVat(b.vat)) p.push({ level: "errore", text: say("La partita IVA del cliente non sembra corretta.", "The client’s VAT number doesn’t look right.") });
    if (!b.postal_code || !/^\d{5}$/.test(b.postal_code)) p.push({ level: "errore", text: say("Manca il CAP del cliente.", "The client’s postcode is missing.") });
    if (!(b.sdi_code && /^[A-Z0-9]{7}$/.test(b.sdi_code)) && !b.pec)
      p.push({ level: "avviso", text: say("Il cliente non ha codice SDI né PEC: la fattura arriverà nel suo cassetto fiscale (codice 0000000).", "The client has no SDI code or PEC: the invoice will reach their tax inbox (code 0000000).") });
  }
  if (meta.currency !== "EUR" && s.country === "IT") p.push({ level: "avviso", text: say("Fattura in valuta diversa dall'euro: controlla con il commercialista.", "Invoice in a currency other than the euro: check with your accountant.") });
  if (doc.regime !== "RF01" && doc.lines.some((l) => l.vat_rate > 0)) p.push({ level: "avviso", text: say("Sei in regime forfettario/minimi ma alcune righe hanno l'IVA.", "You’re on the flat-rate/minimum regime but some lines have VAT.") });
  if (doc.regime !== "RF01" && doc.ritenuta.enabled) p.push({ level: "avviso", text: say("In regime forfettario di solito non si applica la ritenuta d'acconto.", "Withholding tax isn’t usually applied on the flat-rate regime.") });
  const needBollo = bolloRequired(doc.lines);
  if (needBollo && !doc.bollo) p.push({ level: "avviso", text: say("Gli importi senza IVA superano 77,47 €: di solito serve la marca da bollo da 2 €.", "Amounts before VAT exceed €77.47: a €2 revenue stamp is usually needed.") });
  if (!needBollo && doc.bollo) p.push({ level: "avviso", text: say("Hai messo la marca da bollo, ma gli importi senza IVA non superano 77,47 €.", "You added the revenue stamp, but amounts before VAT don’t exceed €77.47.") });
  if (doc.payment.iban && !isValidIban(doc.payment.iban)) p.push({ level: "errore", text: say("L'IBAN non è valido (impostazioni di fatturazione).", "The IBAN isn’t valid (billing settings)."), where: "settings" });
  if (!doc.payment.iban) p.push({ level: "avviso", text: say("Manca l'IBAN: il cliente non saprà dove pagarti.", "The IBAN is missing: the client won’t know where to pay you.") });
  return p;
}

// Numero suggerito, es. «12/2026»
export function formatInvoiceNumber(pattern: string, n: number, year: number): string {
  return pattern.replace("{n}", String(n)).replace("{anno}", String(year)).slice(0, 20);
}

export const money = (n: number, currency = "EUR"): string =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency, minimumFractionDigits: 2 }).format(n);
