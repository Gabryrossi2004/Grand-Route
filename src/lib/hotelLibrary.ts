import type { createClient } from "@/lib/supabase/server";
import { textKey } from "@/lib/hotelSuggestAi";

// Archivio degli hotel scelti (0105): +1 se c'era già, altrimenti nuovo. Senza la tabella non fa nulla.
export type HotelToKeep = { name: string; area: string; why: string; rating: string; place: string; bookingUrl?: string | null };
export async function rememberHotel(supabase: Awaited<ReturnType<typeof createClient>>, choice: HotelToKeep, budget: string | null): Promise<boolean> {
  const placeKeyText = textKey(choice.place);
  const nameKey = textKey(choice.name);
  if (!placeKeyText || !nameKey) return false;
  const bookingUrl = choice.bookingUrl && choice.bookingUrl.startsWith("https://www.booking.com/hotel/") ? choice.bookingUrl : null;
  const { data: existing, error } = await supabase.from("hotel_library").select("id, times_chosen").eq("place_key", placeKeyText).eq("name_key", nameKey).maybeSingle();
  if (error) return false;
  const fields = { name: choice.name, area: choice.area, why: choice.why, rating: choice.rating, booking_url: bookingUrl, budget, last_chosen_at: new Date().toISOString() };
  const { error: failed } = existing
    ? await supabase.from("hotel_library").update({ ...fields, times_chosen: (existing.times_chosen ?? 1) + 1 }).eq("id", existing.id)
    : await supabase.from("hotel_library").insert({ ...fields, place_key: placeKeyText, place: choice.place, name_key: nameKey });
  return !failed;
}
