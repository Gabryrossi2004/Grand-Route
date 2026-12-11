"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { loadTripDays } from "@/lib/tripDays";
import { loadTripRoute, type DayInput, type RouteStop } from "@/lib/destinationInfo";

// Tappe del viaggio per la mappa del percorso. I giorni si leggono con la sessione di chi guarda:
// le regole del database decidono (agenzia, cliente collegato, o viaggio pubblicato), quindi chi non
// può vedere il viaggio riceve un percorso vuoto. La destinazione serve solo a scegliere il paese
// giusto tra località con lo stesso nome.
const Input = z.object({ tripId: z.string().uuid(), destination: z.string().max(200).nullable() });

type DayRow = { day_order: number; day_date: string | null; title: string | null; activities?: { location: string | null; activity_type: string | null; activity_order: number }[] };

export async function getTripRoute(tripId: string, destination: string | null): Promise<RouteStop[]> {
  const parsed = Input.safeParse({ tripId, destination });
  if (!parsed.success) return [];
  const supabase = await createClient();
  const { data } = await loadTripDays(supabase, parsed.data.tripId, false);
  const days = ((data as DayRow[] | null) ?? []).sort((a, b) => a.day_order - b.day_order);
  const inputs: DayInput[] = days.map((day) => ({
    date: day.day_date,
    title: day.title,
    places: [...(day.activities ?? [])]
      .sort((a, b) => a.activity_order - b.activity_order)
      .map((a) => ({ location: a.location, type: a.activity_type })),
  }));
  return loadTripRoute(parsed.data.destination, inputs);
}
