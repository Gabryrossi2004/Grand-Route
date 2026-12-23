// Checklist del viaggio SENZA AI: promemoria da spuntare prima della partenza, ricavati dai dati
// già scritti nel viaggio (voli, alloggi, spostamenti, attività con orario, pagamenti, paesi).
// Prudente: per documenti e requisiti d'ingresso ricorda di VERIFICARE, non afferma regole.
// L'AI resta disponibile, su richiesta, per idee in più.

import { CHECK_OUT_DATE_KEY } from "@/lib/activityTypes";
import { ENTRY_REQUIREMENTS } from "@/data/entryRequirements";
import { SITE_CLOSURES, SITE_PARTIAL } from "@/data/siteClosures";
import { siteMatches, siteText } from "@/lib/siteClosed";
import { DAY_BLOCK_TITLE } from "@/lib/itineraryMode";
import { defineTexts, makeT } from "@/lib/i18n/texts";

export type ChecklistActivity = {
  activity_type: string;
  title: string;
  location: string | null;
  start_time: string | null;
  details?: Record<string, unknown> | null;
  /** servizio già confermato in Operativo: niente promemoria di conferma */
  confirmed?: boolean;
};
export type ChecklistDay = { day_date: string | null; activities: ChecklistActivity[] };
export type ChecklistPayment = { direction: string; amount: number; due_date: string | null; paid_date: string | null };

const TEXTS = defineTexts({
  entryDoc: {
    it: "{country}: controllare su viaggiaresicuri.it i documenti d'ingresso ({doc}), da richiedere entro il {date}",
    en: "{country}: check the entry documents on official sources ({doc}), to be requested by {date}",
  },
  entryDocSoon: {
    it: "{country}: controllare subito su viaggiaresicuri.it i documenti d'ingresso ({doc}): la partenza è vicina",
    en: "{country}: check the entry documents on official sources right away ({doc}): departure is close",
  },
  entryCheck: {
    it: "Controllare su viaggiaresicuri.it i documenti d'ingresso e la validità dei documenti dei viaggiatori ({countries})",
    en: "Check entry documents and the validity of travellers' documents on official sources ({countries})",
  },
  flight: { it: "Confermare «{title}» del {date} e i nomi dei passeggeri", en: "Confirm “{title}” on {date} and the passenger names" },
  checkin: { it: "Ricordare al cliente il check-in online dei voli", en: "Remind the client about online check-in for the flights" },
  stay: { it: "Confermare l'alloggio «{title}»{where}: {from} → {to}", en: "Confirm the accommodation “{title}”{where}: {from} → {to}" },
  stayOne: { it: "Confermare l'alloggio «{title}»{where} dal {from}", en: "Confirm the accommodation “{title}”{where} from {from}" },
  transport: { it: "Confermare «{title}» del {date}{time}", en: "Confirm “{title}” on {date}{time}" },
  timed: { it: "Confermare la prenotazione di «{title}» del {date} alle {time}", en: "Confirm the booking for “{title}” on {date} at {time}" },
  mustBook: { it: "Prenotare in anticipo «{title}» del {date}: si entra solo su prenotazione", en: "Book “{title}” on {date} in advance: entry is by reservation only" },
  car: { it: "Noleggio auto: controllare patente (ed eventuale permesso internazionale), carta di credito del conducente e assicurazione", en: "Car hire: check the driving licence (and any international permit), the driver's credit card and insurance" },
  payIn: { it: "Incassare {amount} dal cliente entro il {date}", en: "Collect {amount} from the client by {date}" },
  payOut: { it: "Pagare {amount} al fornitore entro il {date}", en: "Pay {amount} to the supplier by {date}" },
  payInNoDate: { it: "Incassare {amount} dal cliente (scadenza da fissare)", en: "Collect {amount} from the client (due date to be set)" },
  insurance: { it: "Proporre o controllare l'assicurazione di viaggio (annullamento e spese mediche)", en: "Offer or check travel insurance (cancellation and medical expenses)" },
  sendDocs: { it: "Inviare al cliente voucher, biglietti, orari e contatti d'emergenza prima della partenza", en: "Send the client vouchers, tickets, schedules and emergency contacts before departure" },
  practical: { it: "Dare al cliente le informazioni pratiche (valuta, prese elettriche, clima, connessione): {countries}", en: "Give the client practical information (currency, power plugs, weather, connectivity): {countries}" },
});

const DAY_MS = 86_400_000;
const isoMinus = (iso: string, days: number) => new Date(Date.parse(`${iso}T12:00:00Z`) - days * DAY_MS).toISOString().slice(0, 10);
const TRANSPORT = new Set(["transfer", "treno", "traghetto", "crociera"]);
const CAR = /noleggi|rent ?a ?car|car hire|car rental|autonoleggio/i;
// Luoghi dove si entra solo su prenotazione (note verificate in src/data/siteClosures.ts)
const BOOKING_ONLY = new Set(["borghese", "cenacolo", "ghibli", "sheikh-zayed"]);
const BOOKING_SITES = [...SITE_CLOSURES, ...SITE_PARTIAL].filter((s) => BOOKING_ONLY.has(s.id));
const INSURANCE = /assicuraz|insurance/i;

export function buildRuleChecklist(params: {
  days: ChecklistDay[];
  payments: ChecklistPayment[];
  countries: string[];
  startDate: string | null;
  today: string;
  existing: string[];
  lang: "it" | "en";
  // la checklist dell'agente non deve diventare un elenco infinito
  max?: number;
}): string[] {
  const { lang } = params;
  const t = makeT(TEXTS, lang);
  const locale = lang === "en" ? "en-GB" : "it-IT";
  const fmt = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const money = (n: number) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR" }).format(n);
  const regionName = new Intl.DisplayNames([lang], { type: "region" });
  const out: string[] = [];
  // Italiano corretto davanti a 8 e 11 («dell'11 aprile», «entro l'8 marzo»); 200 caratteri è il massimo salvabile
  const elide = (s: string) => (lang === "it" ? s.replace(/ del (8|11) (?=[a-z])/g, " dell'$1 ").replace(/ dal (8|11) (?=[a-z])/g, " dall'$1 ").replace(/ il (8|11) (?=[a-z])/g, " l'$1 ") : s);
  const add = (raw: string) => {
    const s = elide(raw);
    out.push(s.length > 200 ? `${s.slice(0, 197)}…` : s);
  };

  const firstDate = params.startDate ?? params.days.find((d) => d.day_date)?.day_date ?? null;
  const foreign = [...new Set(params.countries)].filter((c) => c && c !== "IT");

  // 1) Documenti d'ingresso: si ricorda di controllare, non si affermano regole
  const plainEntry: string[] = [];
  for (const code of foreign) {
    const req = ENTRY_REQUIREMENTS[code];
    const country = regionName.of(code) ?? code;
    if (!req || !firstDate) {
      plainEntry.push(country);
      continue;
    }
    const doc = lang === "en" ? req.docEn.replace(/^(an?|the|to) /, "") : req.doc;
    const by = isoMinus(firstDate, req.days);
    add(by > params.today ? t("entryDoc", { country, doc, date: fmt(by) }) : t("entryDocSoon", { country, doc }));
  }
  if (plainEntry.length > 0) add(t("entryCheck", { countries: plainEntry.join(", ") }));

  // 2) Prenotazioni dal programma, in ordine di data
  let car = false;
  let insurance = false;
  let flights = false;
  const countrySet = new Set(params.countries);
  params.days.forEach((day, i) => {
    const date = day.day_date ? fmt(day.day_date) : lang === "en" ? `day ${i + 1}` : `giorno ${i + 1}`;
    for (const a of day.activities) {
      const title = a.title.trim();
      if (!title || title === DAY_BLOCK_TITLE) continue;
      if (CAR.test(title)) car = true;
      if (INSURANCE.test(title)) insurance = true;
      const where = a.location ? ` (${a.location})` : "";
      if (a.activity_type === "volo") flights = true;
      if (a.confirmed) continue;
      if (a.activity_type === "volo") {
        add(t("flight", { title, date }));
      } else if (a.activity_type === "alloggio") {
        const checkOut = typeof a.details?.[CHECK_OUT_DATE_KEY] === "string" ? String(a.details[CHECK_OUT_DATE_KEY]) : null;
        add(checkOut ? t("stay", { title, where, from: date, to: fmt(checkOut) }) : t("stayOne", { title, where, from: date }));
      } else if (TRANSPORT.has(a.activity_type)) {
        add(t("transport", { title, date, time: a.start_time ? ` (${a.start_time.slice(0, 5)})` : "" }));
      } else if (BOOKING_SITES.some((s) => siteMatches(s, siteText(title, a.location), countrySet))) {
        add(t("mustBook", { title, date }));
      } else if ((a.activity_type === "attivita" || a.activity_type === "ristorante") && a.start_time) {
        // un orario preciso di solito vuol dire posti o ingressi prenotati
        add(t("timed", { title, date, time: a.start_time.slice(0, 5) }));
      }
    }
  });
  if (flights) add(t("checkin"));
  if (car) add(t("car"));

  // 3) Pagamenti ancora aperti
  for (const p of [...params.payments].filter((p) => !p.paid_date && p.amount > 0).sort((a, b) => String(a.due_date ?? "9").localeCompare(String(b.due_date ?? "9")))) {
    if (p.direction === "incasso") add(p.due_date ? t("payIn", { amount: money(p.amount), date: fmt(p.due_date) }) : t("payInNoDate", { amount: money(p.amount) }));
    else if (p.due_date) add(t("payOut", { amount: money(p.amount), date: fmt(p.due_date) }));
  }

  // 4) Sempre utili
  if (!insurance) add(t("insurance"));
  add(t("sendDocs"));
  if (foreign.length > 0) add(t("practical", { countries: foreign.map((c) => regionName.of(c) ?? c).join(", ") }));

  // Senza doppioni, e senza ciò che è già nella checklist
  const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const seen = new Set(params.existing.map(key));
  const fresh: string[] = [];
  for (const s of out) {
    const k = key(s);
    if (seen.has(k)) continue;
    seen.add(k);
    fresh.push(s);
  }
  return fresh.slice(0, params.max ?? 60);
}
