import type { Activity, Trip, TripDay } from "@/lib/types";
import { ENTRY_REQUIREMENTS, ID_CARD_OK } from "@/data/entryRequirements";
import { defineTexts, makeT, type TFn } from "@/lib/i18n/texts";

const TEXTS = defineTexts({
  noDays: { it: "L'itinerario non ha ancora nessun giorno.", en: "The itinerary doesn't have any days yet." },
  endBeforeStart: { it: "La data di fine del viaggio è precedente a quella di partenza.", en: "The trip's end date is before its start date." },
  noStart: { it: "Manca la data di partenza del viaggio.", en: "The trip's start date is missing." },
  firstDayMismatch: {
    it: "La data del primo giorno non coincide con la data di partenza del viaggio.",
    en: "The first day's date doesn't match the trip's start date.",
  },
  lastDayMismatch: {
    it: "La data dell'ultimo giorno non coincide con la data di fine del viaggio.",
    en: "The last day's date doesn't match the trip's end date.",
  },
  dayLower: { it: "giorno {n}", en: "day {n}" },
  andOthers: { it: "{list} e altri {n}", en: "{list} and {n} more" },
  emptyDays: { it: "Senza attività: {list}. Il cliente li vedrà vuoti.", en: "No activities: {list}. The client will see them empty." },
  noStay: { it: "Non c'è nessun alloggio nell'itinerario.", en: "There's no accommodation in the itinerary." },
  sameTime: {
    it: "Giorno {n}: «{a}» e «{b}» hanno lo stesso orario ({time}).",
    en: "Day {n}: “{a}” and “{b}” are at the same time ({time}).",
  },
  noTime: { it: "{n} attività senza orario.", en: "{n} activities without a time." },
  noTimeOne: { it: "1 attività senza orario.", en: "1 activity without a time." },
  noDescription: { it: "{n} attività senza descrizione.", en: "{n} activities without a description." },
  noDescriptionOne: { it: "1 attività senza descrizione.", en: "1 activity without a description." },
  entry: {
    it: "{country}: serve {doc} ({how}). Ricordalo al cliente almeno {days} giorni prima.",
    en: "{country}: {doc} is required ({how}; rules for Italian citizens). Remind the client at least {days} days beforehand.",
  },
  passport: {
    it: "Serve il passaporto, di solito valido almeno 6 mesi dopo il rientro: verifica la scadenza nell'anagrafica del cliente.",
    en: "A passport is needed, usually valid for at least 6 months after return: check the expiry date in the client's details.",
  },
  noDestination: { it: "Manca la destinazione: il cliente non vedrà il meteo del viaggio.", en: "The destination is missing: the client won't see the weather for the trip." },
  noPayments: { it: "Nessun pagamento pianificato: il cliente non vedrà scadenze.", en: "No payments scheduled: the client won't see any due dates." },
  noCover: { it: "Manca la foto di copertina.", en: "The cover photo is missing." },
});

// Controllo prima di mandare l'itinerario al cliente: cose che di solito si
// dimenticano. Si calcola dai dati del viaggio, senza AI (quindi gratis e
// immediato). Per una rilettura più approfondita c'è "Suggerimenti" di Zefiro.
export type PreflightIssue = { level: "problema" | "attenzione" | "nota"; text: string };

type DayWithActivities = TripDay & { activities: Activity[] };

const NO_TIME_NEEDED = new Set(["info", "altro"]);

function list(values: string[], t: TFn<typeof TEXTS>, max = 4) {
  return values.length <= max ? values.join(", ") : t("andOthers", { list: values.slice(0, max).join(", "), n: values.length - max });
}

export function checkTripBeforeSend(params: {
  trip: Pick<Trip, "start_date" | "end_date" | "destination" | "cover_image_url">;
  days: DayWithActivities[];
  paymentsCount: number;
  countries?: string[];
  lang?: "it" | "en";
}): PreflightIssue[] {
  const { trip, paymentsCount } = params;
  const lang = params.lang ?? "it";
  const t = makeT(TEXTS, lang);
  const regionName = new Intl.DisplayNames([lang], { type: "region" });
  const days = [...params.days].sort((a, b) => a.day_order - b.day_order);
  const issues: PreflightIssue[] = [];

  if (days.length === 0) {
    issues.push({ level: "problema", text: t("noDays") });
    return issues;
  }

  if (trip.start_date && trip.end_date && trip.end_date.slice(0, 10) < trip.start_date.slice(0, 10)) {
    issues.push({ level: "problema", text: t("endBeforeStart") });
  }
  if (!trip.start_date) issues.push({ level: "attenzione", text: t("noStart") });
  else if (days[0].day_date && days[0].day_date.slice(0, 10) !== trip.start_date.slice(0, 10)) {
    issues.push({ level: "attenzione", text: t("firstDayMismatch") });
  }
  const last = days[days.length - 1];
  if (trip.end_date && last.day_date && last.day_date.slice(0, 10) !== trip.end_date.slice(0, 10)) {
    issues.push({ level: "attenzione", text: t("lastDayMismatch") });
  }

  const emptyDays = days.flatMap((d, i) => (d.activities.length === 0 ? [t("dayLower", { n: i + 1 })] : []));
  if (emptyDays.length > 0) {
    issues.push({ level: "attenzione", text: t("emptyDays", { list: list(emptyDays, t) }) });
  }

  const all = days.flatMap((d) => d.activities);
  if (days.length >= 2 && !all.some((a) => a.activity_type === "alloggio")) {
    issues.push({ level: "attenzione", text: t("noStay") });
  }

  days.forEach((day, index) => {
    const seen = new Map<string, string>();
    for (const activity of day.activities) {
      if (!activity.start_time || NO_TIME_NEEDED.has(activity.activity_type)) continue;
      const time = activity.start_time.slice(0, 5);
      const other = seen.get(time);
      if (other) {
        issues.push({
          level: "attenzione",
          text: t("sameTime", { n: index + 1, a: other, b: activity.title, time }),
        });
      } else {
        seen.set(time, activity.title);
      }
    }
  });

  const noTime = all.filter((a) => !a.start_time && !NO_TIME_NEEDED.has(a.activity_type));
  if (noTime.length > 0) {
    issues.push({ level: "nota", text: noTime.length === 1 ? t("noTimeOne") : t("noTime", { n: noTime.length }) });
  }
  const noDescription = all.filter((a) => !String(a.description ?? "").replace(/<[^>]+>/g, "").trim() && a.activity_type !== "info");
  if (noDescription.length > 0) {
    issues.push({
      level: "nota",
      text: noDescription.length === 1 ? t("noDescriptionOne") : t("noDescription", { n: noDescription.length }),
    });
  }
  // Documenti d'ingresso per i paesi del viaggio
  const codes = [...new Set(params.countries ?? [])];
  for (const code of codes) {
    const req = ENTRY_REQUIREMENTS[code];
    if (req) issues.push({ level: "attenzione", text: t("entry", { country: regionName.of(code) ?? code, doc: lang === "en" ? req.docEn : req.doc, how: lang === "en" ? req.howEn : req.how, days: req.days }) });
  }
  if (codes.some((c) => !ID_CARD_OK.has(c))) {
    issues.push({ level: "nota", text: t("passport") });
  }
  if (!trip.destination) issues.push({ level: "nota", text: t("noDestination") });
  if (paymentsCount === 0) issues.push({ level: "nota", text: t("noPayments") });
  if (!trip.cover_image_url) issues.push({ level: "nota", text: t("noCover") });

  const order = { problema: 0, attenzione: 1, nota: 2 } as const;
  return issues.sort((a, b) => order[a.level] - order[b.level]);
}
