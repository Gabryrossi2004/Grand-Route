import type { Activity, Trip, TripDay } from "@/lib/types";
import { ENTRY_REQUIREMENTS, ID_CARD_OK } from "@/data/entryRequirements";
import { defineTexts, makeT, type TFn } from "@/lib/i18n/texts";
import { CHECK_OUT_DATE_KEY } from "@/lib/activityTypes";
import { countryBestPeriod } from "@/lib/tripSeason";
import { holidaysCover, holidaysOn, ramadanDuring } from "@/lib/holidays";
import { SITE_CLOSURES, SITE_PARTIAL, SITE_WORKS } from "@/data/siteClosures";
import { hoursText, transportLeg, tripPlaceTexts, tripTimeDifferences, tripTimes, zoneOffset, type Leg } from "@/lib/timeZones";
import { eventDates, tripEvents } from "@/lib/travelEvents";
import { siteClosedOn, siteMatches, siteText } from "@/lib/siteClosed";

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
    it: "Serve il passaporto: controlla la validità del passaporto per questo viaggio (scadenza nell'anagrafica del cliente).",
    en: "A passport is needed: check that the passport is valid for this trip (expiry date in the client's details).",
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
    it: "Giorno {n} ({weekday}): «{activity}», ma è il giorno di chiusura settimanale per {site}.{note} Orari verificati sulla fonte ufficiale a dicembre 2026.",
    en: "Day {n} ({weekday}): “{activity}”, but this is the weekly closing day for {site}.{note} Opening times checked on the official source in December 2026.",
  },
  siteShift: {
    it: "Giorno {n} ({weekday}): «{activity}», ma {site} dovrebbe essere chiuso: il giorno di chiusura cadeva in un festivo e si sposta al giorno dopo.{note}",
    en: "Day {n} ({weekday}): “{activity}”, but {site} is probably closed: its closing day fell on a public holiday and moves to the next day.{note}",
  },
  siteWorks: {
    it: "Giorno {n}: «{activity}», ma {site} è chiuso per lavori: {text}.",
    en: "Day {n}: “{activity}”, but {site} is closed for renovation: {text}.",
  },
  sitePartial: {
    it: "Giorno {n} ({weekday}): «{activity}»: {site}, {text}.",
    en: "Day {n} ({weekday}): “{activity}”: {site}, {text}.",
  },
  busyJetLag: { it: "con {h} di fuso da smaltire", en: "with {h} of jet lag to recover from" },
  jetArrival: {
    it: "Giorno {n}: si arriva con {h} di fuso e ci sono {v} visite o attività. Valuta di tenere leggero il primo giorno.",
    en: "Day {n}: arrival with a {h} time difference and {v} visits or activities. Consider keeping the first day light.",
  },
  jetEarly: {
    it: "Giorno {n}: «{activity}» è alle {time}, la mattina dopo l'arrivo con {h} di fuso. Valuta di partire più tardi.",
    en: "Day {n}: “{activity}” is at {time}, the morning after arriving with a {h} time difference. Consider a later start.",
  },
  eventOne: { it: "Giorno {n}: {event} ({dates}).", en: "Day {n}: {event} ({dates})." },
  eventMany: { it: "Giorni {a}–{b}: {event} ({dates}).", en: "Days {a}–{b}: {event} ({dates})." },
  eventBusy: {
    it: "Può essere un'occasione per il cliente, ma hotel e trasporti si riempiono prima e costano di più: prenota presto. Data verificata a dicembre 2026.",
    en: "It could be a highlight for the client, but hotels and transport fill up earlier and cost more: book early. Date checked in December 2026.",
  },
  eventLong: { it: "Una tappa in più da proporre al cliente. Data verificata a dicembre 2026.", en: "An extra stop to suggest to the client. Date checked in December 2026." },
  timeDifference: { it: "Fuso orario rispetto all'Italia nelle date del viaggio: {list}.", en: "Time difference from Italy on the trip dates: {list}." },
  clockChange: {
    it: "Nella notte prima del giorno {n} ({date}) cambia l'ora nel posto in cui si trova il cliente: orologi {direction} di {h}. Controlla gli orari di quel giorno, soprattutto voli e trasferimenti.",
    en: "The clocks change where the client is staying on the night before day {n} ({date}): {direction} by {h}. Check that day's times, especially flights and transfers.",
  },
  clockForward: { it: "avanti", en: "forward" },
  clockBack: { it: "indietro", en: "back" },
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
  // Orari di partenza e arrivo sono quelli del posto: con i fusi si sa quanto dura davvero e in che giorno si arriva.
  const countries = [...new Set(params.countries ?? [])];
  const legOf = (a: Activity, day: DayWithActivities): Leg | null => (TRANSPORT.has(a.activity_type) ? transportLeg(a, day.day_date, countries) : null);
  days.forEach((day, index) => {
    for (const tr of day.activities) {
      const leg = legOf(tr, day);
      if (!leg) continue;
      const { dep, arr, nights } = leg;
      const clash = (n: number, a: Activity, time: string) =>
        issues.push({ level: "attenzione", text: t("duringTransport", { n, a: a.title, time, b: tr.title, arrival: arr }) });
      for (const other of day.activities) {
        const time = hhmm(other.start_time);
        if (other === tr || !time || NO_TIME_NEEDED.has(other.activity_type) || other.activity_type === "alloggio") continue;
        if (nights > 0 ? time > dep : time > dep && time < arr) clash(index + 1, other, time);
      }
      for (let n = 1; n <= nights && days[index + n]; n++) {
        for (const other of days[index + n].activities) {
          const time = hhmm(other.start_time);
          if (!time || NO_TIME_NEEDED.has(other.activity_type) || other.activity_type === "alloggio") continue;
          if (n < nights || time < arr) clash(index + n + 1, other, time);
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
        const nights = legOf(a, day)?.nights ?? 0;
        for (let n = index; n < index + nights && n < covered.length; n++) covered[n] = true;
      }
      if (index >= covered.length || !openUntil) return;
      const date = day.day_date?.slice(0, 10);
      if (!openUntil.checkOut || !date || date < openUntil.checkOut.slice(0, 10)) covered[index] = true;
    });
    const missing = covered.flatMap((ok, i) => (ok ? [] : [t("dayLower", { n: i + 1 })]));
    if (missing.length > 0) issues.push({ level: "attenzione", text: t("nightsUncovered", { list: list(missing, t) }) });
  }

  // A che ora atterra l'ultimo volo di un giorno (partito lo stesso giorno o prima)
  const landingTime = (index: number) =>
    days.flatMap((d, i) => d.activities.flatMap((a) => (a.activity_type === "volo" ? [legOf(a, d)] : [])).filter((l) => l && i + Math.max(0, l.nights) === index)).at(-1)?.arr ?? null;

  // Giornate troppo piene: visite (durata scritta, altrimenti circa 2 ore l'una) più ore di spostamento.
  const { zones, jetLag } = tripTimes(days, countries);
  days.forEach((day, index) => {
    const visits = day.activities.filter((a) => a.activity_type === "attivita");
    let travel = 0;
    let longFlights = 0;
    for (const a of day.activities) {
      const leg = legOf(a, day);
      if (!leg) continue;
      travel += leg.nights > 0 ? (24 * 60 - minutes(leg.dep)) / 60 : leg.hours; // notturno: conta fino a mezzanotte
      if (a.activity_type === "volo" && leg.nights <= 0 && leg.hours >= 5) longFlights += leg.hours;
    }
    const visitHours = visits.reduce((sum, a) => sum + (durationHours(a.details?.durata) ?? 2), 0);
    const prev = days[index - 1];
    const afterNight = !!prev?.activities.some((a) => legOf(a, prev)?.nights === 1);
    const total = visitHours + travel;
    const reasons: string[] = [];
    if (visits.length >= 5) reasons.push(t("busyVisits", { n: visits.length }));
    if (travel >= 5 && visits.length >= 2) reasons.push(t("busyTravel", { h: Math.round(travel) }));
    // un volo lungo da solo, o con una passeggiata la sera, è un normale giorno di viaggio
    if (total >= 11 && (visits.length >= 2 || total - longFlights >= 11) && reasons.length === 0) reasons.push(t("busyHours", { h: Math.round(total) }));
    if (afterNight && visits.length >= 3) reasons.push(`${t("busyVisits", { n: visits.length })} ${t("busyAfterNight")}`);

    // Molte ore di fuso: il giorno dell'arrivo (contano solo le visite dopo l'atterraggio) e la mattina dopo
    const landed = jetLag.find((j) => j.index === index);
    const landing = landed ? landingTime(index) : null;
    const afterLanding = landed ? visits.filter((a) => (hhmm(a.start_time) ?? "99:99") >= (landing ?? "00:00")) : [];
    if (landed && afterLanding.length >= 2) {
      const h = hoursText(Math.round(landed.hours * 60), lang);
      if (reasons.length > 0) reasons.push(t("busyJetLag", { h }));
      else issues.push({ level: "attenzione", text: t("jetArrival", { n: index + 1, h, v: afterLanding.length }) });
    }
    const dayBefore = jetLag.find((j) => j.index === index - 1 && j.east);
    const early = dayBefore ? visits.find((a) => (hhmm(a.start_time) ?? "99:99") < "08:30") : undefined;
    if (dayBefore && early) {
      issues.push({ level: "attenzione", text: t("jetEarly", { n: index + 1, activity: early.title, time: hhmm(early.start_time)!, h: hoursText(Math.round(dayBefore.hours * 60), lang) }) });
    }
    if (reasons.length > 0) issues.push({ level: "attenzione", text: t("busyDay", { n: index + 1, what: [...new Set(reasons)].join(", ") }) });
  });

  // Fuso orario: la differenza con l'Italia nelle date del viaggio e il cambio dell'ora durante il soggiorno
  {
    const dates = days.flatMap((d) => (d.day_date ? [d.day_date.slice(0, 10)] : []));
    const differences = tripTimeDifferences(countries, tripPlaceTexts(days), dates, lang);
    if (differences.length > 0) issues.push({ level: "nota", text: t("timeDifference", { list: differences.join("; ") }) });
    const dayFormat = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", timeZone: "UTC" });
    days.forEach((day, i) => {
      const before = days[i - 1]?.day_date;
      const zone = zones[i];
      if (!before || !day.day_date || !zone || zone !== zones[i - 1]) return;
      const [a, b] = [before, day.day_date].map((d) => zoneOffset(zone, new Date(`${d.slice(0, 10)}T12:00:00Z`)));
      if (a === null || b === null || a === b) return;
      const travels = day.activities.some((x) => TRANSPORT.has(x.activity_type));
      issues.push({
        level: travels ? "attenzione" : "nota",
        text: t("clockChange", { n: i + 1, date: dayFormat.format(new Date(`${day.day_date.slice(0, 10)}T12:00:00Z`)), direction: t(b > a ? "clockForward" : "clockBack"), h: hoursText(b - a, lang) }),
      });
    });
  }

  // Chiusure settimanali dei luoghi più visitati (src/data/siteClosures.ts, verificate sulle fonti ufficiali).
  {
    const tripCountries = new Set(params.countries ?? []);
    const weekdayName = new Intl.DateTimeFormat(lang, { weekday: "long", timeZone: "UTC" });
    days.forEach((day, index) => {
      if (!day.day_date) return;
      const date = day.day_date.slice(0, 10);
      const at = new Date(`${date}T12:00:00Z`);
      const weekday = at.getUTCDay();
      const seen = new Set<string>();
      for (const activity of day.activities) {
        if (activity.activity_type === "info" || activity.activity_type === "alloggio") continue;
        const text = siteText(activity.title, activity.location);
        for (const site of SITE_CLOSURES) {
          if (seen.has(site.id) || !siteMatches(site, text, tripCountries) || !siteClosedOn(site, date)) continue;
          seen.add(site.id);
          const note = site.note ? ` ${site.note[lang]}` : "";
          issues.push({ level: "attenzione", text: t(site.closed.includes(weekday) ? "siteClosed" : "siteShift", { n: index + 1, weekday: weekdayName.format(at), activity: activity.title, site: site.name[lang], note }) });
        }
        for (const site of SITE_WORKS) {
          if (seen.has(site.id) || date > site.until || !siteMatches(site, text, tripCountries)) continue;
          seen.add(site.id);
          issues.push({ level: "attenzione", text: t("siteWorks", { n: index + 1, activity: activity.title, site: site.name[lang], text: site.text[lang] }) });
        }
        for (const site of SITE_PARTIAL) {
          if (seen.has(site.id) || weekday !== site.day || !siteMatches(site, text, tripCountries)) continue;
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

  // Grandi eventi nei posti e nelle date del viaggio (src/data/travelEvents.ts, date verificate)
  for (const { event, range, days: on } of tripEvents(days, countries)) {
    const values = { event: event.name[lang], dates: eventDates(range, lang) };
    const when = on.length === 1 ? t("eventOne", { ...values, n: on[0] }) : t("eventMany", { ...values, a: on[0], b: on.at(-1)! });
    issues.push({ level: event.long ? "nota" : "attenzione", text: [when, event.note?.[lang], t(event.long ? "eventLong" : "eventBusy")].filter(Boolean).join(" ") });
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
