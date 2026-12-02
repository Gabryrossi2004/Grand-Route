import { ENTRY_REQUIREMENTS, ID_CARD_OK } from "@/data/entryRequirements";

// «Cosa devi fare»: promemoria per il cliente in vista di un viaggio, calcolati dai dati che ha già inserito
// (nessun file in più). Le regole d'ingresso cambiano spesso: sono promemoria, da verificare con l'agenzia.

export type TodoClient = {
  id: string;
  passport_number?: string | null;
  passport_expiry?: string | null;
  id_card_number?: string | null;
  id_card_expiry?: string | null;
};
export type TodoTrip = {
  id: string;
  title: string;
  client_id: string | null;
  start_date: string | null;
  end_date: string | null;
  countries?: string[] | null;
  auto_countries?: string[] | null;
};
export type TodoItem = { id: string; tone: "alert" | "warn" | "info"; text: string; href: string };
export type TodoLang = "it" | "en";

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};
const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};
const longDate = (iso: string, lang: TodoLang) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(lang === "en" ? "en-GB" : "it-IT", { day: "numeric", month: "long", year: "numeric" });

export function buildClientTodo(clients: TodoClient[], trips: TodoTrip[], today: string, lang: TodoLang = "it"): TodoItem[] {
  const items: (TodoItem & { score: number })[] = [];
  const byId = new Map(clients.map((c) => [c.id, c]));
  const it = lang === "it";
  const names = (() => {
    try {
      return new Intl.DisplayNames([lang], { type: "region" });
    } catch {
      return null;
    }
  })();

  for (const trip of trips) {
    if (!trip.start_date) continue;
    const daysToStart = dayNumber(trip.start_date) - dayNumber(today);
    if (daysToStart < 0 || daysToStart > 120) continue;
    const codes = [...new Set([...(trip.countries ?? []), ...(trip.auto_countries ?? [])])].map((c) => c.toUpperCase());
    const client = trip.client_id ? byId.get(trip.client_id) : undefined;
    const docsHref = "/client/documenti";
    const tripHref = `/client/trips/${trip.id}`;

    // Permessi d'ingresso da richiedere prima della partenza (ESTA, eTA, e-visa…)
    if (daysToStart <= 90) {
      for (const code of codes) {
        const req = ENTRY_REQUIREMENTS[code];
        if (!req || daysToStart > req.days + 30) continue;
        const place = names?.of(code) ?? code;
        items.push({
          id: `entry-${trip.id}-${code}`,
          tone: daysToStart <= req.days ? "warn" : "info",
          text: it
            ? `Per «${trip.title}» (${place}) di solito serve: ${req.doc}. Conviene richiederlo almeno ${req.days} giorni prima della partenza: chiedi conferma alla tua agenzia.`
            : `For “${trip.title}” (${place}) you will usually need: ${req.doc}. It is best to apply at least ${req.days} days before departure: ask your agency to confirm.`,
          href: tripHref,
          score: 70 - daysToStart / 4,
        });
      }
    }

    if (!client) continue;
    const needsPassport = codes.some((c) => !ID_CARD_OK.has(c));
    const hasId = Boolean(client.passport_number || client.id_card_number);
    const returnDate = trip.end_date ?? trip.start_date;

    // Passaporto in scadenza (di solito serve una validità di 6 mesi oltre il rientro)
    if (needsPassport && client.passport_expiry && client.passport_expiry.slice(0, 10) < addMonths(returnDate, 6)) {
      items.push({
        id: `pass-${trip.id}`,
        tone: "alert",
        text: it
          ? `Il tuo passaporto scade il ${longDate(client.passport_expiry, lang)}: per «${trip.title}» di solito serve una validità di almeno 6 mesi dopo il rientro. Parlane con la tua agenzia.`
          : `Your passport expires on ${longDate(client.passport_expiry, lang)}: for “${trip.title}” it usually needs to be valid for at least 6 months after your return. Talk to your agency.`,
        href: docsHref,
        score: 95 - daysToStart / 10,
      });
    } else if (needsPassport && !client.passport_number && daysToStart <= 60) {
      items.push({
        id: `pass-missing-${trip.id}`,
        tone: "warn",
        text: it
          ? `Per «${trip.title}» di solito serve il passaporto: nei tuoi dati non c'è ancora. Aggiungilo, o scrivi alla tua agenzia se non lo hai.`
          : `“${trip.title}” usually requires a passport, and there isn't one in your details yet. Add it, or write to your agency if you don't have one.`,
        href: docsHref,
        score: 85 - daysToStart / 10,
      });
    } else if (!needsPassport && client.id_card_expiry && client.id_card_expiry.slice(0, 10) < returnDate) {
      items.push({
        id: `idcard-${trip.id}`,
        tone: "alert",
        text: it
          ? `La tua carta d'identità scade il ${longDate(client.id_card_expiry, lang)}, prima del rientro da «${trip.title}»: rinnovala prima di partire.`
          : `Your ID card expires on ${longDate(client.id_card_expiry, lang)}, before you return from “${trip.title}”: renew it before you travel.`,
        href: docsHref,
        score: 94 - daysToStart / 10,
      });
    }

    // Nessun documento registrato
    if (!hasId && daysToStart <= 45) {
      items.push({
        id: `nodocs-${trip.id}`,
        tone: "warn",
        text: it
          ? `Completa i tuoi dati di viaggio per «${trip.title}»: la tua agenzia ne ha bisogno per le prenotazioni.`
          : `Complete your travel details for “${trip.title}”: your agency needs them for the bookings.`,
        href: docsHref,
        score: 80 - daysToStart / 10,
      });
    }
  }
  return items
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ score: _s, ...rest }) => rest); // eslint-disable-line @typescript-eslint/no-unused-vars
}
