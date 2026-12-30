"use server";

import { z } from "zod";
import { rememberHotel } from "@/lib/hotelLibrary";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";

const Hotel = z.object({ name: z.string().trim().min(1).max(160), area: z.string().max(200), why: z.string().max(400), rating: z.string().max(40), place: z.string().trim().min(1).max(160), bookingUrl: z.string().max(300).nullable() });

/** Un hotel trovato su internet entra nell'archivio dell'agenzia: lo stesso da cui «Suggerisci strutture ricettive» pesca per prima cosa. */
export async function keepHotel(input: z.input<typeof Hotel>): Promise<boolean> {
  const hotel = Hotel.safeParse(input);
  if (!hotel.success || !(await getCachedUser()) || (await getIsClientOnly())) return false;
  return rememberHotel(await createClient(), hotel.data, null);
}
