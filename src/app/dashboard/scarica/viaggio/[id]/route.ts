import { getLang, getProTexts } from "@/lib/i18n/server";
import { fetchLetterhead } from "@/lib/letterhead";
import { fileName, isId, sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import { photo, photosFor, wordHead } from "@/lib/office/pictures";
import { tripWord } from "@/lib/office/tripWord";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { loadTripDays } from "@/lib/tripDays";
import type { Activity, ActivityPhoto, Trip, TripDay } from "@/lib/types";

export const maxDuration = 60; // le foto si scaricano una per una

type Row = TripDay & { activities: (Activity & { activity_photos: ActivityPhoto[] | null })[] | null };

// L'itinerario in Word, con la carta intestata: lo stesso contenuto dell'anteprima, da ritoccare prima di mandarlo.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, team, lang, { t }] = await Promise.all([params, getTeamContext(), getLang(), getProTexts(OFFICE_TEXTS)]);
  if (!team || !isId(id)) return sendProblem("missing");
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("trips").select("*").eq("id", id).eq("owner_id", team.companyId).maybeSingle();
    if (error) throw error;
    if (!data) return sendProblem("missing");
    const trip = data as Trip;
    const [{ data: days, error: daysError }, head, { data: owner }] = await Promise.all([
      loadTripDays(supabase, id),
      fetchLetterhead(supabase, team.companyId),
      supabase.from("profiles").select("terms_and_conditions").eq("id", team.companyId).maybeSingle(),
    ]);
    if (daysError) throw daysError; // un itinerario vuoto per errore non va consegnato
    const rows = ((days as Row[] | null) ?? []).map((d) => ({ ...d, activities: [...(d.activities ?? [])].sort((a, b) => a.activity_order - b.activity_order) }));
    const all = trip.itinerary_mode === "days" ? [] : rows.flatMap((d) => d.activities.flatMap((a) => a.activity_photos ?? []));
    const [paper, cover, pictures] = await Promise.all([wordHead(head), trip.cover_image_url ? photo(trip.cover_image_url, 1400, 480) : null, photosFor(all)]);
    const file = await tripWord({
      trip,
      days: rows.map((d) => ({ ...d, activities: d.activities.map((a) => ({ ...a, photos: (a.activity_photos ?? []).flatMap((p) => (pictures.has(p) ? [{ picture: pictures.get(p)!, credit: p.credit ?? null }] : [])) })) })),
      cover,
      head: paper,
      terms: (owner as { terms_and_conditions: string | null } | null)?.terms_and_conditions ?? null,
      lang,
    });
    return sendFile(file, WORD, fileName([t("fileTrip"), trip.title], "docx"));
  } catch (error) {
    console.error("[word] viaggio", error);
    return sendProblem("failed");
  }
}
