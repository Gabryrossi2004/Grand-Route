import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { romeToday } from "@/lib/destinationInfo";
import { getLang, getProTexts } from "@/lib/i18n/server";
import { fetchLetterhead } from "@/lib/letterhead";
import { readLines } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { loadTripDays } from "@/lib/tripDays";
import type { Activity, ActivityPhoto, Trip, TripDay } from "@/lib/types";
import { fileName, isId } from "./answer";
import { OFFICE_TEXTS } from "./office.texts";
import { photo, photosFor, wordHead } from "./pictures";
import { quoteWord } from "./quoteWord";
import { tripWord } from "./tripWord";

// I documenti Word dell'agenzia di chi è collegato: da scaricare o da allegare a un'email. null = non c'è, o non è suo.

type Row = TripDay & { activities: (Activity & { activity_photos: ActivityPhoto[] | null })[] | null };

/** L'itinerario, con lo stesso contenuto dell'anteprima. In un'email le foto pesano meno: l'allegato cresce di un terzo. */
export async function tripFile(id: string, { photoBytes }: { photoBytes?: number } = {}) {
  const [team, lang, { t }] = await Promise.all([getTeamContext(), getLang(), getProTexts(OFFICE_TEXTS)]);
  if (!team || !isId(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.from("trips").select("*").eq("id", id).eq("owner_id", team.companyId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const trip = data as Trip;
  const [{ data: days, error: daysError }, head, { data: owner }] = await Promise.all([
    loadTripDays(supabase, id),
    fetchLetterhead(supabase, team.companyId),
    supabase.from("profiles").select("terms_and_conditions").eq("id", team.companyId).maybeSingle(),
  ]);
  if (daysError) throw daysError; // un itinerario vuoto per errore non va consegnato
  const rows = ((days as Row[] | null) ?? []).map((d) => ({ ...d, activities: [...(d.activities ?? [])].sort((a, b) => a.activity_order - b.activity_order) }));
  const all = trip.itinerary_mode === "days" ? [] : rows.flatMap((d) => d.activities.flatMap((a) => a.activity_photos ?? []));
  const [paper, cover, pictures] = await Promise.all([wordHead(head), trip.cover_image_url ? photo(trip.cover_image_url, 1400, 480) : null, photosFor(all, { bytes: photoBytes })]);
  const file = await tripWord({
    trip,
    days: rows.map((d) => ({ ...d, activities: d.activities.map((a) => ({ ...a, photos: (a.activity_photos ?? []).flatMap((p) => (pictures.has(p) ? [{ picture: pictures.get(p)!, credit: p.credit ?? null }] : [])) })) })),
    cover,
    head: paper,
    terms: (owner as { terms_and_conditions: string | null } | null)?.terms_and_conditions ?? null,
    lang,
  });
  return { data: file, name: fileName([t("fileTrip"), trip.title], "docx") };
}

/** Il preventivo rapido. Senza altre indicazioni è la versione per il cliente: niente netto, commissione e note. */
export async function quoteFile(id: string, { internal = false, notes = false } = {}) {
  const [team, { t, lang }, { t: to }] = await Promise.all([getTeamContext(), getProTexts(QUICK_TEXTS), getProTexts(OFFICE_TEXTS)]);
  if (!team || !isId(id)) return null;
  const supabase = await createClient();
  const [{ data, error }, head] = await Promise.all([
    supabase.from("quick_quotes").select("title, client_name, notes, lines").eq("id", id).eq("owner_id", team.companyId).maybeSingle(),
    fetchLetterhead(supabase, team.companyId),
  ]);
  if (error) throw error;
  if (!data) return null;
  const q = data as { title: string; client_name: string; notes: string; lines: unknown };
  const file = await quoteWord({ quote: { ...q, lines: readLines(q.lines) }, head: await wordHead(head), lang, t, forClient: !internal, withNotes: notes, today: romeToday() });
  return { data: file, name: fileName([to("fileQuote"), q.title, internal ? to("fileInternal") : null], "docx"), title: q.title.trim(), clientName: q.client_name.trim(), agency: head.name };
}
