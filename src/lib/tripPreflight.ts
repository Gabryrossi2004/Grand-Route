import type { Activity, Trip, TripDay } from "@/lib/types";
import { ENTRY_REQUIREMENTS, ID_CARD_OK } from "@/data/entryRequirements";
import { defineTexts, makeT, type TFn } from "@/lib/i18n/texts";
import { CHECK_OUT_DATE_KEY } from "@/lib/activityTypes";
import { countryBestPeriod } from "@/lib/tripSeason";
import { holidaysCover, holidaysOn, ramadanDuring } from "@/lib/holidays";
import { SITE_CLOSURES, SITE_PARTIAL, type SiteClosure } from "@/data/siteClosures";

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
  duringTransport: {
    it: "Giorno {n}: «{a}» alle {time}, ma «{b}» arriva alle {arrival}.",
    en: "Day {n}: “{a}” at {time}, but “{b}” arrives at {arrival}.",
  },
  nightsUncovered: {
    it: "Nessun alloggio per la notte dopo il {list}. Se è voluto (volo o treno notturno, notte libera) ignora l'avviso.",
    en: "No accommodation for the night after {list}. If intended (overnight flight or train, free night), ignore this.",
  },
  offSeason: {
    it: "{country}: il viaggio è a {months}, fuori dal periodo consigliato dalla Libreria ({best}). Controlla clima e stagione con il cliente.",
    en: "{country}: the trip is in {months}, outside the recommended period in the Library ({best}). Check weather and season with the client.",
  },
  holidays: {
    it: "{country}, giorni festivi durante il viaggio: {list}. Uffici, banche e alcuni negozi, musei o servizi possono essere chiusi o con orari ridotti, e i luoghi più visitati più affollati: verifica gli orari.",
    en: "{country}, public holidays during the trip: {list}. Offices, banks and some shops, museums or services may be closed or have reduced hours, and the most visited places may be busier: check opening times.",
  },
  holidayItem: { it: "{date} {name} (giorno {n})", en: "{date} {name} (day {n})" },
  holidayRun: { it: "{from} – {to} {name} (giorni {a}–{b})", en: "{from} – {to} {name} (days {a}–{b})" },
  ramadan: {
    it: "{country}: il viaggio cade durante il Ramadan (circa dal {start} al {end}, date indicative). Di giorno alcuni ristoranti possono restare chiusi e gli orari di musei, negozi e servizi cambiare; la sera le città sono più animate.",
    en: "{country}: the trip falls during Ramadan (roughly {start} to {end}, approximate dates). During the day some restaurants may be closed and opening times of museums, shops and services may change; evenings are livelier.",
  },
  busyDay: {
    it: "Giorno {n}: giornata molto piena ({what}). Valuta di alleggerirla o di spostare qualcosa.",
    en: "Day {n}: a very full day ({what}). Consider lightening it or moving something.",
  },
  busyVisits: { it: "{n} visite o attività", en: "{n} visits or activities" },
  busyTravel: { it: "circa {h} ore di spostamenti", en: "about {h} hours of travel" },
  busyHours: { it: "circa {h} ore tra visite e spostamenti", en: "about {h} hours of visits and travel" },
  siteClosed: {
    it: "Giorno {n} ({weekday}): «{activity}», ma {site} ha la chiusura settimanale di {weekday}.{note} Orari verificati sulla fonte ufficiale a dicembre 2026.",
    en: "Day {n} ({weekday}): “{activity}”, but {site} is closed every {weekday}.{note} Opening times checked on the official source in December 2026.",
  },
  sitePartial: {
    it: "Giorno {n} ({weekday}): «{activity}»: {site}, {text}.",
    en: "Day {n} ({weekday}): “{activity}”: {site}, {text}.",
  },
  busyAfterNight: { it: "dopo una notte in viaggio", en: "after a night travelling" },
});

const TRANSPORT = new Set(["volo", "treno", "traghetto", "transfer"]);
const minutes = (v: string) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));

// Durata di una visita scritta a mano nel campo «Durata»: "2 ore", "1h30", "90 minuti", "mezza giornata", "giornata intera".
function durationHours(text: string | null | undefined): number | null {
  const s = (text ?? "").toLowerCase();
  if (!s.trim()) return null;
  if (/giornata intera|intera giornata|full day|whole day|tutto il giorno/.test(s)) return 8;
  if (/mezza giornata|half day|half-day/.test(s)) return 4;
  const h = s.match(/(\d+(?:[.,]\d+)?)\s*(?:h|ore|ora|hours?|hrs?)\b\s*(\d{1,2})?/);
  if (h) return Number(h[1].replace(",", ".")) + (h[2] ? Number(h[2]) / 60 : 0);
  const m = s.match(/(\d+)\s*(?:min|minuti|minutes)/);
  return m ? Number(m[1]) / 60 : null;
}

const hhmm = (v: string | null | undefined) => (v && /^\d{1,2}:\d{2}/.test(v) ? v.slice(0, 5).padStart(5, "0") : null);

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

  // Attività che cadono mentre il cliente è in viaggio (tra partenza e arrivo di un volo, treno, traghetto o transfer).
  days.forEach((day, index) => {
    for (const tr of day.activities) {
      if (!TRANSPORT.has(tr.activity_type)) continue;
      const dep = hhmm(tr.start_time);
      const arr = hhmm(tr.details?.orario_arrivo);
      if (!dep || !arr || dep === arr) continue;
      const overnight = arr < dep;
      const clash = (n: number, a: Activity, time: string) =>
        issues.push({ level: "attenzione", text: t("duringTransport", { n, a: a.title, time, b: tr.title, arrival: arr }) });
      for (const other of day.activities) {
        const time = hhmm(other.start_time);
        if (other === tr || !time || NO_TIME_NEEDED.has(other.activity_type) || other.activity_type === "alloggio") continue;
        if (overnight ? time > dep : time > dep && time < arr) clash(index + 1, other, time);
      }
      const next = days[index + 1];
      if (overnight && next) {
        for (const other of next.activities) {
          const time = hhmm(other.start_time);
          if (!time || NO_TIME_NEEDED.has(other.activity_type) || other.activity_type === "alloggio") continue;
          if (time < arr) clash(index + 2, other, time);
        }
      }
    }
  });

  // Notti senza alloggio: un alloggio copre le notti fino alla data di check-out (se c'è) o fino al
  // prossimo alloggio; anche crociere e viaggi notturni (arrivo il giorno dopo) coprono la notte.
  if (days.length >= 2 && all.some((a) => a.activity_type === "alloggio")) {
    const covered = new Array<boolean>(days.length - 1).fill(false);
    let openUntil: { night: number; checkOut: string | null } | null = null;
    days.forEach((day, index) => {
      for (const a of day.activities) {
        if (a.activity_type === "alloggio" || a.activity_type === "crociera") {
          const checkOut = a.activity_type === "alloggio" ? (a.details?.[CHECK_OUT_DATE_KEY] || null) : null;
          openUntil = { night: index, checkOut };
        }
        const dep = hhmm(a.start_time);
        const arr = hhmm(a.details?.orario_arrivo);
        if (TRANSPORT.has(a.activity_type) && dep && arr && arr < dep && index < covered.length) covered[index] = true;
      }
      if (index >= covered.length || !openUntil) return;
      const date = day.day_date?.slice(0, 10);
      if (!openUntil.checkOut || !date || date < openUntil.checkOut.slice(0, 10)) covered[index] = true;
    });
    const missing = covered.flatMap((ok, i) => (ok ? [] : [t("dayLower", { n: i + 1 })]));
    if (missing.length > 0) issues.push({ level: "attenzione", text: t("nightsUncovered", { list: list(missing, t) }) });
  }

  // Giornate troppo piene: visite (durata scritta, altrimenti circa 2 ore l'una) più ore di spostamento.
  days.forEach((day, index) => {
    const visits = day.activities.filter((a) => a.activity_type === "attivita");
    let travel = 0;
    for (const a of day.activities) {
      const dep = hhmm(a.start_time);
      const arr = hhmm(a.details?.orario_arrivo);
      if (!TRANSPORT.has(a.activity_type) || !dep || !arr) continue;
      travel += arr > dep ? (minutes(arr) - minutes(dep)) / 60 : (24 * 60 - minutes(dep)) / 60; // notturno: conta fino a mezzanotte
    }
    const visitHours = visits.reduce((sum, a) => sum + (durationHours(a.details?.durata) ?? 2), 0);
    const prev = days[index - 1];
    const afterNight = !!prev?.activities.some((a) => {
      const dep = hhmm(a.start_time);
      const arr = hhmm(a.details?.orario_arrivo);
      return TRANSPORT.has(a.activity_type) && dep && arr && arr < dep;
    });
    const total = visitHours + travel;
    const reasons: string[] = [];
    if (visits.length >= 5) reasons.push(t("busyVisits", { n: visits.length }));
    if (travel >= 5 && visits.length >= 2) reasons.push(t("busyTravel", { h: Math.round(travel) }));
    if (total >= 11 && reasons.length === 0) reasons.push(t("busyHours", { h: Math.round(total) }));
    if (afterNight && visits.length >= 3) reasons.push(`${t("busyVisits", { n: visits.length })} ${t("busyAfterNight")}`);
    if (reasons.length > 0) issues.push({ level: "attenzione", text: t("busyDay", { n: index + 1, what: [...new Set(reasons)].join(", ") }) });
  });

  // Chiusure settimanali dei luoghi più visitati (src/data/siteClosures.ts, verificate sulle fonti ufficiali).
  {
    const tripCountries = new Set(params.countries ?? []);
    const plain = (v: string | null | undefined) => (v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ");
    const matches = (site: Pick<SiteClosure, "countries" | "match" | "not">, text: string) =>
      (tripCountries.size === 0 || site.countries.some((c) => tripCountries.has(c))) &&
      site.match.every((group) => group.some((word) => text.includes(word))) &&
      !(site.not ?? []).some((word) => text.includes(word));
    const weekdayName = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
    const isHoliday = (site: SiteClosure, date: string) => site.countries.some((c) => holidaysOn(c, [date]).length > 0);
    days.forEach((day, index) => {
      if (!day.day_date) return;
      const date = day.day_date.slice(0, 10);
      const at = new Date(`${date}T12:00:00Z`);
      const weekday = at.getUTCDay();
      const prevDate = new Date(at.getTime() - 86400000).toISOString().slice(0, 10);
      const seen = new Set<string>();
      for (const activity of day.activities) {
        if (activity.activity_type === "info" || activity.activity_type === "alloggio") continue;
        const text = ` ${plain(activity.title)} ${plain(activity.location)} `;
        for (const site of SITE_CLOSURES) {
          if (seen.has(site.id) || !matches(site, text)) continue;
          let closed = site.closed.includes(weekday);
          if (closed && site.openLastSunday && weekday === 0 && at.getUTCMonth() !== new Date(at.getTime() + 7 * 86400000).getUTCMonth()) closed = false;
          if (closed && site.openOnHoliday && isHoliday(site, date)) closed = false;
          // Tokyo: se il lunedì è festivo il museo apre e chiude il martedì
          if (!closed && site.shiftAfterHoliday && weekday === 2 && isHoliday(site, prevDate)) closed = true;
          if (!closed) continue;
          seen.add(site.id);
          const note = site.note ? ` ${site.note[lang]}` : "";
          issues.push({ level: "attenzione", text: t("siteClosed", { n: index + 1, weekday: weekdayName.format(at), activity: activity.title, site: site.name[lang], note }) });
        }
        for (const site of SITE_PARTIAL) {
          if (seen.has(site.id) || weekday !== site.day || !matches(site, text)) continue;
          seen.add(site.id);
          issues.push({ level: "nota", text: t("sitePartial", { n: index + 1, weekday: weekdayName.format(at), activity: activity.title, site: site.name[lang], text: site.text[lang] }) });
        }
      }
    });
  }

  // Festività nazionali e Ramadan nei paesi del viaggio (dati senza AI, src/lib/holidays.ts).
  const dated = days.flatMap((d, i) => (d.day_date ? [{ date: d.day_date.slice(0, 10), n: i + 1 }] : []));
  if (dated.length > 0 && dated.some((d) => holidaysCover(d.date))) {
    const dayFormat = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" });
    const fmt = (date: string) => dayFormat.format(new Date(`${date}T12:00:00Z`));
    const dayOf = new Map(dated.map((d) => [d.date, d.n]));
    for (const code of new Set(params.countries ?? [])) {
      const found = holidaysOn(code, dated.map((d) => d.date), lang);
      if (found.length > 0) {
        // Giorni consecutivi con la stessa festa in una voce sola («13–15 aprile Songkran (giorni 2–4)»)
        const runs: { from: string; to: string; name: string }[] = [];
        for (const h of found) {
          const last = runs[runs.length - 1];
          const next = last && new Date(Date.parse(`${last.to}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
          if (last && last.name === h.name && next === h.date) last.to = h.date;
          else runs.push({ from: h.date, to: h.date, name: h.name });
        }
        const items = runs.map((r) =>
          r.from === r.to
            ? t("holidayItem", { date: fmt(r.from), name: r.name, n: dayOf.get(r.from) ?? "?" })
            : t("holidayRun", { from: fmt(r.from), to: fmt(r.to), name: r.name, a: dayOf.get(r.from) ?? "?", b: dayOf.get(r.to) ?? "?" }),
        );
        issues.push({ level: "attenzione", text: t("holidays", { country: regionName.of(code) ?? code, list: list(items, t, 5) }) });
      }
      const ramadan = ramadanDuring(code, dated[0].date, dated[dated.length - 1].date);
      if (ramadan) issues.push({ level: "attenzione", text: t("ramadan", { country: regionName.of(code) ?? code, start: fmt(ramadan.start), end: fmt(ramadan.end) }) });
    }
  }

  // Stagione: mesi del viaggio fuori dal periodo migliore della Libreria Grand Route per quel paese.
  const tripMonths = new Set(
    days.flatMap((d) => (d.day_date ? [Number(d.day_date.slice(5, 7))] : [])).concat(
      days.some((d) => d.day_date) ? [] : [trip.start_date, trip.end_date].flatMap((v) => (v ? [Number(v.slice(5, 7))] : [])),
    ),
  );
  if (tripMonths.size > 0) {
    const monthName = new Intl.DateTimeFormat(lang, { month: "long" });
    const monthsText = [...tripMonths].map((m) => monthName.format(new Date(Date.UTC(2026, m - 1, 15)))).join(", ");
    // L'Italia no: è il mercato di casa e la Libreria non distingue tra mare, città e montagna.
    for (const code of new Set(params.countries ?? [])) {
      if (code === "IT") continue;
      const best = countryBestPeriod(code, lang);
      if (best && ![...tripMonths].some((m) => best.months.has(m))) {
        issues.push({ level: "nota", text: t("offSeason", { country: regionName.of(code) ?? code, months: monthsText, best: best.text }) });
      }
    }
  }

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
