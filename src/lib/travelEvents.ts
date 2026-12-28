import { TRAVEL_EVENTS, type TravelEvent } from "@/data/travelEvents";
import { defineTexts, makeT } from "@/lib/i18n/texts";
import { siteText } from "@/lib/siteClosed";

// Eventi nelle date e nei posti del viaggio, senza AI: date verificate in src/data/travelEvents.ts.

const TEXTS = defineTexts({
  duringTrip: { it: "Eventi nelle date del viaggio, nei posti che tocca:", en: "Events on your trip dates, in the places you visit:" },
  sameCountry: { it: "Nelle date del viaggio, in altre zone del paese:", en: "On your trip dates, elsewhere in the country:" },
  coming: { it: "Prossimi grandi eventi con date già annunciate:", en: "Upcoming major events with dates already announced:" },
  check: { it: "Date verificate a dicembre 2026: prima di organizzarti controlla il sito ufficiale.", en: "Dates checked in December 2026: check the official website before making plans." },
});

type EventDay = { day_date: string | null; title: string | null; activities: { activity_type: string; title: string; location?: string | null }[] };
export type TripEvent = { event: TravelEvent; range: [string, string]; days: number[] };

const inText = (event: TravelEvent, text: string) => event.places.some((p) => text.includes(` ${p} `));

/** Gli eventi che cadono mentre il cliente è proprio lì; `days` sono i numeri dei giorni del viaggio. */
export function tripEvents(days: EventDay[], countries: string[]): TripEvent[] {
  let stay = ""; // l'ultimo alloggio vale anche per i giorni in cui non è scritto nessun posto
  const where = days.map((d) => {
    const hotels = d.activities.filter((a) => a.activity_type === "alloggio");
    if (hotels.length > 0) stay = siteText(...hotels.flatMap((a) => [a.location, a.title]));
    return stay + siteText(d.title, ...d.activities.flatMap((a) => (a.activity_type === "volo" ? [] : [a.location, a.title])));
  });
  return TRAVEL_EVENTS.filter((e) => e.countries.some((c) => countries.includes(c))).flatMap((event) =>
    event.dates.flatMap((range) => {
      const hits = days.flatMap((d, i) => {
        const date = d.day_date?.slice(0, 10);
        return date && date >= range[0] && date <= range[1] && inText(event, where[i]) ? [i + 1] : [];
      });
      return hits.length > 0 ? [{ event, range, days: hits }] : [];
    }),
  );
}

/** «2 luglio 2027», «9–18 luglio 2027», «18 settembre – 3 ottobre 2027» (formatRange dell'italiano scrive «03 ottobre») */
export function eventDates([from, to]: [string, string], lang: "it" | "en"): string {
  const write = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(lang === "it" ? "it" : "en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
  const end = write(to, { day: "numeric", month: "long", year: "numeric" });
  if (from === to) return end;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${Number(from.slice(8))}–${end}`;
  return `${write(from, { day: "numeric", month: "long", ...(from.slice(0, 4) === to.slice(0, 4) ? {} : { year: "numeric" }) })} – ${end}`;
}

/** «Che eventi ci sono?»: nei posti e nelle date del viaggio, altrimenti i prossimi del paese; null se non se ne conoscono. */
export function eventsAnswer(question: string, countries: string[], lang: "it" | "en", opts: { now?: Date; days?: EventDay[] } = {}): string | null {
  const t = makeT(TEXTS, lang);
  const today = (opts.now ?? new Date()).toISOString().slice(0, 10);
  const line = (event: TravelEvent, range: [string, string]) => `• ${event.name[lang]}: ${eventDates(range, lang)}.${event.note ? ` ${event.note[lang]}` : ""}`;
  const answer = (title: string, lines: string[]) => [title, ...lines, t("check")].join("\n");

  const here = TRAVEL_EVENTS.filter((e) => e.countries.some((c) => countries.includes(c)));
  const q = siteText(question);
  const asked = here.filter((e) => inText(e, q));
  const days = opts.days ?? [];
  if (days.length > 0 && asked.length === 0) {
    const mine = tripEvents(days, countries);
    if (mine.length > 0) return answer(t("duringTrip"), mine.map((e) => line(e.event, e.range)));
    const dates = days.flatMap((d) => (d.day_date ? [d.day_date.slice(0, 10)] : [])).sort();
    const near = dates.length ? here.flatMap((e) => e.dates.filter(([a, b]) => a <= dates.at(-1)! && b >= dates[0]).map((r) => line(e, r))) : [];
    return near.length > 0 ? answer(t("sameCountry"), near.slice(0, 6)) : null;
  }
  const next = (asked.length > 0 ? asked : here)
    .flatMap((e) => e.dates.filter(([, to]) => to >= today).slice(0, 1).map((range) => ({ e, range })))
    .sort((a, b) => a.range[0].localeCompare(b.range[0]));
  return next.length > 0 ? answer(t("coming"), next.slice(0, 8).map(({ e, range }) => line(e, range))) : null;
}
