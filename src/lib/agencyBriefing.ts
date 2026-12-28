// Il "briefing" di Zefiro in Home: cosa merita attenzione oggi. Si calcola
// dai dati dell'agenzia, senza AI: è istantaneo e non costa nulla.

import { tripCountryCodes } from "@/lib/tripCodes";
import { ENTRY_REQUIREMENTS, ID_CARD_OK } from "@/data/entryRequirements";

export type BriefingArea = "viaggi" | "contabilita";

export type BriefingItem = {
  id: string;
  area?: BriefingArea; // dove compare nel briefing (di base: Viaggi)
  tone: "alert" | "warn" | "info";
  text: string;
  href: string;
  score: number; // più alto = più urgente
};

type BriefingTrip = {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  client_id: string | null;
  itinerary_stage?: string | null;
  destination?: string | null;
  countries?: string[] | null;
  auto_countries?: string[] | null;
};

type BriefingPayment = { trip_id: string; amount: number; due_date: string | null; paid_date: string | null; direction?: string | null };
type BriefingClient = {
  id: string;
  full_name: string;
  id_card_number: string | null;
  passport_number: string | null;
  passport_expiry?: string | null;
  date_of_birth?: string | null;
};

export type BriefingLang = "it" | "en";
const regionNames = { it: new Intl.DisplayNames(["it"], { type: "region" }), en: new Intl.DisplayNames(["en-GB"], { type: "region" }) };
const localeOf = (lang: BriefingLang) => (lang === "en" ? "en-GB" : "it-IT");
const tripCountries = (t: BriefingTrip) => tripCountryCodes(t);
const shortDate = (iso: string, lang: BriefingLang) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(localeOf(lang), { day: "numeric", month: "long", year: "numeric" });
const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

const euroIn = (lang: BriefingLang) => (n: number) => n.toLocaleString(localeOf(lang), { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

// «oggi», «domani», «tra 5 giorni» / "today", "tomorrow", "in 5 days"
const inDaysIn = (lang: BriefingLang) => (n: number) =>
  lang === "en" ? (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`) : n === 0 ? "oggi" : n === 1 ? "domani" : `tra ${n} giorni`;

export function buildBriefing(input: {
  today: string; // AAAA-MM-GG, in Italia
  trips: BriefingTrip[];
  payments: BriefingPayment[];
  clients: BriefingClient[];
  // riconferme ai fornitori ancora aperte per i prossimi giorni (scheda operativa)
  reconfirm?: { services: number; suppliers: number; label: string } | null;
  // risposte dei fornitori alle riconferme ancora da leggere
  supplierReplies?: number;
  lang?: BriefingLang;
}): BriefingItem[] {
  const { today, trips, payments, clients } = input;
  const lang = input.lang ?? "it";
  const en = lang === "en";
  const inDays = inDaysIn(lang);
  const euro = euroIn(lang);
  const regionName = regionNames[lang];
  const t0 = dayNumber(today);
  const items: BriefingItem[] = [];
  const tripById = new Map(trips.map((t) => [t.id, t]));
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const link = (tripId: string) => `/dashboard/trips/${tripId}`;

  for (const trip of trips) {
    if (!trip.start_date) continue;
    const start = dayNumber(trip.start_date);
    const end = trip.end_date ? dayNumber(trip.end_date) : start;
    const daysToStart = start - t0;

    // Viaggi in corso
    if (t0 >= start && t0 <= end) {
      items.push({
        id: `live-${trip.id}`,
        tone: "info",
        text: en
          ? `“${trip.title}” is under way (day ${t0 - start + 1} of ${end - start + 1}).`
          : `«${trip.title}» è in corso (giorno ${t0 - start + 1} di ${end - start + 1}).`,
        href: link(trip.id),
        score: 50,
      });
      continue;
    }
    if (daysToStart < 0) continue;

    // Partenze imminenti
    if (daysToStart <= 7) {
      items.push({
        id: `dep-${trip.id}`,
        tone: daysToStart <= 2 ? "warn" : "info",
        text: en ? `“${trip.title}” departs ${inDays(daysToStart)}.` : `«${trip.title}» parte ${inDays(daysToStart)}.`,
        href: link(trip.id),
        score: 70 - daysToStart,
      });
    }

    // Itinerario ancora preliminare a ridosso della partenza
    if (daysToStart <= 14 && trip.itinerary_stage !== "finale") {
      items.push({
        id: `prelim-${trip.id}`,
        tone: "warn",
        text: en
          ? `“${trip.title}” departs ${inDays(daysToStart)} but the itinerary is still provisional.`
          : `«${trip.title}» parte ${inDays(daysToStart)} ma l'itinerario è ancora preliminare.`,
        href: link(trip.id),
        score: 80 - daysToStart,
      });
    }

    const codes = tripCountries(trip);
    const client = trip.client_id ? clientById.get(trip.client_id) : undefined;

    // Permessi d'ingresso da richiedere prima della partenza (ESTA, eTA, e-visa…)
    for (const code of codes) {
      const req = ENTRY_REQUIREMENTS[code];
      if (!req || daysToStart > req.days + 21) continue;
      items.push({
        id: `entry-${trip.id}-${code}`,
        tone: daysToStart <= req.days ? "warn" : "info",
        text: en
          ? `“${trip.title}” (${regionName.of(code) ?? code}, departs ${inDays(daysToStart)}): remind the client they need ${req.docEn} — ${req.howEn} (rules for Italian citizens).`
          : `«${trip.title}» (${regionName.of(code) ?? code}, parte ${inDays(daysToStart)}): ricorda al cliente ${req.doc} — ${req.how}.`,
        href: link(trip.id),
        score: 75 - Math.min(daysToStart, 60) / 2,
      });
    }

    // Passaporto: promemoria neutro (scelta di Gabriele 18/12): solo «controlla la validità», nessuna regola citata
    const needsPassport = codes.some((c) => !ID_CARD_OK.has(c));
    if (client && needsPassport && daysToStart <= 120) {
      const returnDate = trip.end_date ?? trip.start_date;
      if (client.passport_expiry && client.passport_expiry.slice(0, 10) < addMonths(returnDate, 6)) {
        items.push({
          id: `pass-${trip.id}`,
          tone: "warn",
          text: en
            ? `${client.full_name}’s passport expires on ${shortDate(client.passport_expiry, lang)}: check that it is valid for “${trip.title}”.`
            : `Il passaporto di ${client.full_name} scade il ${shortDate(client.passport_expiry, lang)}: controlla la validità del passaporto per «${trip.title}».`,
          href: link(trip.id),
          score: 92 - daysToStart / 10,
        });
      } else if (!client.passport_number && client.id_card_number && daysToStart <= 60) {
        items.push({
          id: `pass-missing-${trip.id}`,
          tone: "warn",
          text: en
            ? `“${trip.title}” requires a passport, but only an ID card is on file for ${client.full_name}.`
            : `Per «${trip.title}» serve il passaporto, ma di ${client.full_name} è registrata solo la carta d'identità.`,
          href: link(trip.id),
          score: 85 - daysToStart / 5,
        });
      }
    }

    // Documenti d'identità mancanti del cliente
    if (daysToStart <= 21 && trip.client_id) {
      if (client && !client.id_card_number && !client.passport_number) {
        items.push({
          id: `docs-${trip.id}`,
          tone: daysToStart <= 7 ? "alert" : "warn",
          text: en
            ? `ID documents are missing for ${client.full_name} on “${trip.title}” (departs ${inDays(daysToStart)}).`
            : `Mancano i documenti d'identità di ${client.full_name} per «${trip.title}» (parte ${inDays(daysToStart)}).`,
          href: link(trip.id),
          score: 90 - daysToStart,
        });
      }
    }
  }

  // Pagamenti da incassare: scaduti o in scadenza questa settimana
  for (const payment of payments) {
    if (payment.paid_date || !payment.due_date) continue;
    const trip = tripById.get(payment.trip_id);
    if (!trip) continue;
    const delta = dayNumber(payment.due_date) - t0;
    if (payment.direction === "pagamento") {
      if (delta <= 7) {
        items.push({
          area: "contabilita",
          id: `sup-${payment.trip_id}-${payment.due_date}-${payment.amount}`,
          tone: delta < 0 ? "alert" : delta <= 2 ? "warn" : "info",
          text:
            en
              ? delta < 0
                ? `Supplier payment of ${euro(payment.amount)} for “${trip.title}” is ${-delta} ${-delta === 1 ? "day" : "days"} overdue.`
                : `Supplier payment of ${euro(payment.amount)} for “${trip.title}” is due ${inDays(delta)}.`
              : delta < 0
                ? `Pagamento a un fornitore di ${euro(payment.amount)} per «${trip.title}» scaduto da ${-delta} ${-delta === 1 ? "giorno" : "giorni"}.`
                : `Pagamento a un fornitore di ${euro(payment.amount)} per «${trip.title}» in scadenza ${inDays(delta)}.`,
          href: link(trip.id),
          score: delta < 0 ? 98 : 58 - delta,
        });
      }
      continue;
    }
    if (delta < 0) {
      items.push({
        area: "contabilita",
          id: `late-${payment.trip_id}-${payment.due_date}-${payment.amount}`,
        tone: "alert",
        text: en
          ? `Payment of ${euro(payment.amount)} for “${trip.title}” is ${-delta} ${-delta === 1 ? "day" : "days"} overdue.`
          : `Pagamento di ${euro(payment.amount)} scaduto da ${-delta} ${-delta === 1 ? "giorno" : "giorni"} per «${trip.title}».`,
        href: link(trip.id),
        score: 100 + Math.min(-delta, 30),
      });
    } else if (delta <= 7) {
      items.push({
        area: "contabilita",
          id: `due-${payment.trip_id}-${payment.due_date}-${payment.amount}`,
        tone: delta <= 2 ? "warn" : "info",
        text: en
          ? `Payment of ${euro(payment.amount)} for “${trip.title}” is due ${inDays(delta)}.`
          : `Pagamento di ${euro(payment.amount)} per «${trip.title}» in scadenza ${inDays(delta)}.`,
        href: link(trip.id),
        score: 60 - delta,
      });
    }
  }

  // Compleanni dei clienti (oggi e nei prossimi 3 giorni)
  const year = Number(today.slice(0, 4));
  for (const client of clients) {
    if (!client.date_of_birth || !/^\d{4}-\d{2}-\d{2}/.test(client.date_of_birth)) continue;
    const [, m, d0] = client.date_of_birth.slice(0, 10).split("-").map(Number);
    const next = (y: number) => {
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      const d = m === 2 && d0 === 29 && !leap ? 28 : d0;
      return dayNumber(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
    };
    let delta = next(year) - t0;
    if (delta < 0) delta = next(year + 1) - t0;
    if (delta > 3) continue;
    items.push({
      id: `bday-${client.id}`,
      tone: "info",
      text: en
        ? `It’s ${client.full_name}’s birthday ${inDays(delta)}: how about sending your best wishes?`
        : `Compleanno di ${client.full_name} ${inDays(delta)}: un messaggio di auguri?`,
      href: `/dashboard/clients/${client.id}`,
      score: 40 - delta,
    });
  }

  // Anniversari di viaggio: un anno fa (questa settimana) il cliente tornava da un viaggio
  for (const trip of trips) {
    if (!trip.end_date || !trip.client_id) continue;
    const ago = t0 - dayNumber(trip.end_date);
    if (ago < 365 || ago > 371) continue;
    const client = clientById.get(trip.client_id);
    if (!client) continue;
    items.push({
      id: `anniv-${trip.id}`,
      tone: "info",
      text: en
        ? `A year ago ${client.full_name} came back from “${trip.title}”: a good moment to suggest a new trip.`
        : `Un anno fa ${client.full_name} tornava da «${trip.title}»: buon momento per proporre un nuovo viaggio.`,
      href: `/dashboard/clients/${client.id}`,
      score: 30,
    });
  }

  // Clienti che non viaggiano da più di 18 mesi (un solo promemoria riassuntivo)
  const lastTrip = new Map<string, number>();
  for (const trip of trips) {
    if (!trip.client_id) continue;
    const when = dayNumber(trip.end_date ?? trip.start_date ?? today);
    lastTrip.set(trip.client_id, Math.max(lastTrip.get(trip.client_id) ?? -Infinity, when));
  }
  const dormant = [...lastTrip.entries()].filter(([, last]) => t0 - last > 548);
  if (dormant.length > 0) {
    items.push({
      id: "dormant",
      tone: "info",
      text: `${
        en
          ? `${dormant.length} ${dormant.length === 1 ? "client hasn’t" : "clients haven’t"} travelled with you for more than eighteen months`
          : `${dormant.length} ${dormant.length === 1 ? "cliente non viaggia" : "clienti non viaggiano"} con te da più di un anno e mezzo`
      }: ${dormant
        .slice(0, 3)
        .map(([id]) => clientById.get(id)?.full_name)
        .filter(Boolean)
        .join(", ")}${dormant.length > 3 ? "…" : ""}.`,
      href: "/dashboard/clients",
      score: 20,
    });
  }

  if (input.reconfirm && input.reconfirm.services > 0) {
    const r = input.reconfirm;
    items.push({
      id: "riconferme",
      tone: "warn",
      text: en
        ? `Reconfirmations for ${r.label}: ${r.services} ${r.services === 1 ? "service" : "services"} from ${r.suppliers} ${r.suppliers === 1 ? "supplier" : "suppliers"} still to reconfirm.`
        : `Riconferme di ${r.label}: ${r.services} ${r.services === 1 ? "servizio" : "servizi"} di ${r.suppliers} ${r.suppliers === 1 ? "fornitore" : "fornitori"} ancora da riconfermare.`,
      href: "/dashboard/operativo?riconferme=1",
      score: 95,
    });
  }

  const replies = input.supplierReplies ?? 0;
  if (replies > 0)
    items.push({
      id: "risposte-fornitori",
      tone: "warn",
      text: en
        ? `${replies} ${replies === 1 ? "supplier reply" : "supplier replies"} to your reconfirmations to read: not a clear “confirmed”.`
        : `${replies} ${replies === 1 ? "risposta di un fornitore" : "risposte dei fornitori"} alle riconferme da leggere: non ${replies === 1 ? "è un «confermato» chiaro" : "sono «confermato» chiari"}.`,
      href: "/dashboard/operativo?riconferme=1",
      score: 97,
    });

  return items.sort((a, b) => b.score - a.score);
}

export function greetingFor(hour: number, lang: BriefingLang = "it") {
  if (lang === "en") {
    if (hour < 6) return "Good night";
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }
  if (hour < 6) return "Buonanotte";
  if (hour < 13) return "Buongiorno";
  if (hour < 18) return "Buon pomeriggio";
  return "Buonasera";
}

// ── Contabilità tra partner: fatture e ordini (dati dalla funzione network_accounting_briefing, migrazione 0068) ──
type BriefInvoice = { id: string; number: string | null; due_date: string | null; currency: string; counterpart: string; residuo: number; reminders_sent?: number };
export type AccountingBriefingData = {
  today?: string;
  to_pay?: BriefInvoice[];
  to_pay_total?: number;
  to_collect?: BriefInvoice[];
  drafts?: number;
  billable?: number;
  billable_clients?: number;
  extras_to_decide?: number;
  extras_contested?: number;
  orders_to_confirm_buyer?: number;
  orders_to_confirm_seller?: number;
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function buildAccountingBriefing(d: AccountingBriefingData | null | undefined, today: string, lang: BriefingLang = "it"): BriefingItem[] {
  if (!d) return [];
  const en = lang === "en";
  const inDays = inDaysIn(lang);
  const money = (n: number, currency: string) =>
    Number(n).toLocaleString(localeOf(lang), { style: "currency", currency: currency || "EUR", minimumFractionDigits: 2 });
  const days = (n: number) => (en ? `${n} ${n === 1 ? "day" : "days"}` : `${n} ${n === 1 ? "giorno" : "giorni"}`);
  // «Fattura n. 12 di Rossi da 300 €» / "Invoice no. 12 from Rossi for €300"
  const invoice = (inv: BriefInvoice) => {
    const no = inv.number ? (en ? ` no. ${inv.number}` : ` n. ${inv.number}`) : "";
    return en ? `Invoice${no} from ${inv.counterpart} for ${money(inv.residuo, inv.currency)}` : `Fattura${no} di ${inv.counterpart} da ${money(inv.residuo, inv.currency)}`;
  };
  const t0 = dayNumber(today);
  const items: BriefingItem[] = [];
  const area = "contabilita" as const;

  for (const inv of d.to_pay ?? []) {
    const delta = inv.due_date ? dayNumber(inv.due_date) - t0 : null;
    items.push({
      id: `inv-pay-${inv.id}`,
      area,
      tone: delta == null ? "info" : delta < 0 ? "alert" : delta <= 2 ? "warn" : "info",
      text:
        delta != null && delta < 0
          ? en
            ? `${invoice(inv)} is ${days(-delta)} overdue.`
            : `${invoice(inv)} scaduta da ${days(-delta)}.`
          : delta != null
            ? en
              ? `${invoice(inv)} is due ${inDays(delta)}.`
              : `${invoice(inv)} da pagare ${inDays(delta)}.`
            : en
              ? `${invoice(inv)} to be paid.`
              : `${invoice(inv)} da pagare.`,
      href: `/dashboard/ordini/fatture/${inv.id}`,
      score: delta != null && delta < 0 ? 97 + Math.min(-delta, 20) / 10 : 57 - (delta ?? 7),
    });
  }
  const shownPay = (d.to_pay ?? []).length;
  const otherPay = (d.to_pay_total ?? 0) - shownPay;
  if (otherPay > 0) {
    items.push({
      id: "inv-pay-other",
      area,
      tone: "info",
      text: en
        ? `${plural(otherPay, "more invoice received", "more invoices received")}, to be paid later.`
        : `${plural(otherPay, "altra fattura ricevuta", "altre fatture ricevute")} da pagare più avanti.`,
      href: "/dashboard/ordini?vista=fatture",
      score: 15,
    });
  }

  for (const inv of d.to_collect ?? []) {
    const n = inv.number ? (en ? `no. ${inv.number} ` : `n. ${inv.number} `) : "";
    const late = inv.due_date ? t0 - dayNumber(inv.due_date) : 0;
    items.push({
      id: `inv-collect-${inv.id}`,
      area,
      tone: late > 15 ? "alert" : "warn",
      text: en
        ? `${inv.counterpart} hasn’t paid invoice ${n}(${money(inv.residuo, inv.currency)}) yet: ${days(late)} overdue${inv.reminders_sent ? ` · ${plural(inv.reminders_sent, "reminder sent", "reminders sent")}` : ""}.`
        : `${inv.counterpart} non ha ancora pagato la fattura ${n}(${money(inv.residuo, inv.currency)}), scaduta da ${days(late)}${inv.reminders_sent ? ` · ${plural(inv.reminders_sent, "sollecito inviato", "solleciti inviati")}` : ""}.`,
      href: `/rete/fatture/${inv.id}`,
      score: 90 + Math.min(late, 30) / 10,
    });
  }

  if ((d.billable ?? 0) > 0) {
    const b = d.billable ?? 0;
    const c = d.billable_clients ?? 1;
    items.push({
      id: "billable",
      area,
      tone: "warn",
      text: en
        ? `${plural(b, "completed service", "completed services")} to invoice${c > 1 ? ` to ${c} clients` : ""}: the invoice is drafted for you.`
        : `${plural(b, "servizio svolto", "servizi svolti")} da fatturare${c > 1 ? ` a ${c} clienti` : ""}: la fattura si prepara da sola.`,
      href: "/rete/lavori",
      score: 70,
    });
  }
  if ((d.drafts ?? 0) > 0) {
    items.push({
      id: "drafts",
      area,
      tone: "info",
      text: en
        ? `${plural(d.drafts ?? 0, "draft invoice", "draft invoices")} to check and issue.`
        : `${plural(d.drafts ?? 0, "fattura in bozza", "fatture in bozza")} da controllare ed emettere.`,
      href: "/rete/fatture",
      score: 55,
    });
  }
  if ((d.extras_to_decide ?? 0) > 0) {
    items.push({
      id: "extras-decide",
      area,
      tone: "warn",
      text: en
        ? `${plural(d.extras_to_decide ?? 0, "price change from a supplier", "price changes from suppliers")} to accept or dispute (after 3 days they count as accepted).`
        : `${plural(d.extras_to_decide ?? 0, "variazione di prezzo di un fornitore", "variazioni di prezzo dei fornitori")} da accettare o contestare (dopo 3 giorni valgono come accettate).`,
      href: "/dashboard/ordini",
      score: 88,
    });
  }
  if ((d.extras_contested ?? 0) > 0) {
    items.push({
      id: "extras-contested",
      area,
      tone: "warn",
      text: en
        ? `A client has disputed ${plural(d.extras_contested ?? 0, "of your price changes", "of your price changes")}: review them before invoicing.`
        : `Un cliente ha contestato ${plural(d.extras_contested ?? 0, "tua variazione di prezzo", "tue variazioni di prezzo")}: rivedile prima di fatturare.`,
      href: "/rete/lavori",
      score: 86,
    });
  }
  // Ordini da confermare: sono operativi, vanno tra i Viaggi
  if ((d.orders_to_confirm_buyer ?? 0) > 0) {
    items.push({
      id: "orders-buyer",
      area: "viaggi",
      tone: "warn",
      text: en
        ? `${plural(d.orders_to_confirm_buyer ?? 0, "supplier order is", "supplier orders are")} waiting for your confirmation (changes or services logged by the supplier).`
        : `${plural(d.orders_to_confirm_buyer ?? 0, "ordine a un fornitore aspetta", "ordini ai fornitori aspettano")} la tua conferma (modifiche o servizi registrati dal fornitore).`,
      href: "/dashboard/ordini",
      score: 84,
    });
  }
  if ((d.orders_to_confirm_seller ?? 0) > 0) {
    items.push({
      id: "orders-seller",
      area: "viaggi",
      tone: "warn",
      text: en
        ? `${plural(d.orders_to_confirm_seller ?? 0, "service request from a partner is", "service requests from partners are")} waiting for your confirmation.`
        : `${plural(d.orders_to_confirm_seller ?? 0, "richiesta di servizio da un partner aspetta", "richieste di servizio dai partner aspettano")} la tua conferma.`,
      href: "/rete/lavori",
      score: 83,
    });
  }
  return items;
}

// Impostazioni dell'agenzia ancora da completare: promemoria leggeri, in fondo al briefing, finché manca la cosa
// (hanno preso il posto della vecchia lista «Per iniziare», sostituita dal giro guidato di Zefiro)
export type SetupData = { logo_url: string | null; terms_and_conditions: string | null; emergency_phone: string | null };

export function buildSetupBriefing(setup: SetupData | null, lang: BriefingLang = "it"): BriefingItem[] {
  if (!setup) return [];
  const items: BriefingItem[] = [];
  const en = lang === "en";
  if (!setup.logo_url)
    items.push({ id: "setup-logo", tone: "info", text: en ? "Your agency logo is missing: without it, trips and client emails go out unbranded." : "Manca il logo dell'agenzia: senza, i viaggi e le email ai clienti escono anonimi.", href: "/dashboard/settings#logo", score: 12 });
  if (!setup.terms_and_conditions?.trim())
    items.push({ id: "setup-terms", tone: "info", text: en ? "Your terms and conditions are missing: write them once and they appear in every trip." : "Mancano i Termini e Condizioni: scrivili una volta e li ritrovi in ogni viaggio.", href: "/dashboard/settings#terms_and_conditions", score: 11 });
  if (!setup.emergency_phone?.trim())
    items.push({ id: "setup-sos", tone: "info", text: en ? "The emergency number for your travelling clients’ SOS button is missing." : "Manca il numero di emergenza per il tasto SOS dei tuoi clienti in viaggio.", href: "/dashboard/settings#emergency_phone", score: 10 });
  return items;
}
