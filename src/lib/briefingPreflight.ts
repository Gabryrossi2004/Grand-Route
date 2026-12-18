// Promemoria automatici nel riepilogo di Zefiro, SENZA AI: per i viaggi che partono nelle prossime
// 3 settimane si rifanno i controlli automatici (gli stessi della scheda del viaggio: chiusure dei
// luoghi, festività, notti senza alloggio, attività durante un trasporto, giornate troppo piene…)
// e si avvisa l'agenzia se c'è qualcosa da sistemare, prima che sia tardi.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Activity, Trip, TripDay } from "@/lib/types";
import type { BriefingItem } from "@/lib/agencyBriefing";
import { checkTripBeforeSend } from "@/lib/tripPreflight";
import { loadTripDays } from "@/lib/tripDays";
import { ENTRY_REQUIREMENTS } from "@/data/entryRequirements";

const WINDOW_DAYS = 21;
const MAX_TRIPS = 8;

const dayNumber = (iso: string) => Math.round(Date.parse(`${iso.slice(0, 10)}T12:00:00Z`) / 86_400_000);

export async function preflightBriefing(supabase: SupabaseClient, trips: Trip[], today: string, lang: "it" | "en"): Promise<BriefingItem[]> {
  const t0 = dayNumber(today);
  const soon = trips
    .filter((trip) => trip.start_date && dayNumber(trip.start_date) - t0 >= 0 && dayNumber(trip.start_date) - t0 <= WINDOW_DAYS)
    .sort((a, b) => String(a.start_date).localeCompare(String(b.start_date)))
    .slice(0, MAX_TRIPS);
  if (!soon.length) return [];

  const [daysPerTrip, { data: payments }] = await Promise.all([
    Promise.all(soon.map((trip) => loadTripDays(supabase, trip.id, false))),
    supabase.from("trip_payments").select("trip_id").in("trip_id", soon.map((trip) => trip.id)),
  ]);
  const paymentsCount = new Map<string, number>();
  for (const p of (payments as { trip_id: string }[] | null) ?? []) paymentsCount.set(p.trip_id, (paymentsCount.get(p.trip_id) ?? 0) + 1);

  // i permessi d'ingresso sono già un promemoria a parte del riepilogo
  const entryDocs = Object.values(ENTRY_REQUIREMENTS).map((r) => (lang === "en" ? r.docEn : r.doc));
  const items: BriefingItem[] = [];
  soon.forEach((trip, i) => {
    const days = ((daysPerTrip[i].data as (TripDay & { activities: Activity[] })[] | null) ?? []).map((d) => ({ ...d, activities: d.activities ?? [] }));
    if (!days.length) return;
    const countries = [...((trip as Trip & { countries?: string[] | null }).countries ?? []), ...((trip as Trip & { auto_countries?: string[] | null }).auto_countries ?? [])];
    const issues = checkTripBeforeSend({ trip, days, paymentsCount: paymentsCount.get(trip.id) ?? 0, countries, lang }).filter(
      (issue) => issue.level !== "nota" && !entryDocs.some((doc) => issue.text.includes(doc)),
    );
    if (!issues.length) return;
    const daysToStart = dayNumber(trip.start_date!) - t0;
    const when = lang === "en" ? (daysToStart === 0 ? "today" : daysToStart === 1 ? "tomorrow" : `in ${daysToStart} days`) : daysToStart === 0 ? "oggi" : daysToStart === 1 ? "domani" : `tra ${daysToStart} giorni`;
    const first = issues[0].text.length > 140 ? `${issues[0].text.slice(0, 137)}…` : issues[0].text;
    const n = issues.length;
    items.push({
      id: `preflight-${trip.id}`,
      tone: issues.some((issue) => issue.level === "problema") || daysToStart <= 7 ? "warn" : "info",
      text:
        lang === "en"
          ? `“${trip.title}” departs ${when}: ${n === 1 ? "1 point" : `${n} points`} to check in the automatic checks. ${first}`
          : `«${trip.title}» parte ${when}: ${n === 1 ? "1 punto" : `${n} punti`} da controllare nei controlli automatici. ${first}`,
      href: `/dashboard/trips/${trip.id}`,
      score: 74 - daysToStart,
    });
  });
  return items;
}
