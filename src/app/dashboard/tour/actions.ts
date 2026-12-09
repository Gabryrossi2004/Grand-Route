"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { DEMO_CLIENT_SUFFIX, DEMO_CLIENT_SUFFIX_EN, DEMO_TRIP_PREFIX, DEMO_TRIP_PREFIX_EN } from "@/lib/tour";

// Fine del giro guidato (anche se saltato): non ricomincia da solo. Con cleanup si cancellano i dati di esempio
// creati durante il giro, riconoscibili dal nome («… (esempio)», «Esempio: …»): i dati veri non si toccano.
export async function finishTour(cleanup: boolean): Promise<{ ok: true; removedClients: number; removedTrips: number }> {
  const supabase = await createClient();
  await supabase.rpc("set_onboarding_seen", { p_seen: true });
  let removedClients = 0;
  let removedTrips = 0;
  if (cleanup) {
    const team = await getTeamContext();
    if (team) {
      for (const prefix of [DEMO_TRIP_PREFIX, DEMO_TRIP_PREFIX_EN]) {
        const { data: trips } = await supabase.from("trips").delete().eq("owner_id", team.companyId).ilike("title", `${prefix}%`).select("id");
        removedTrips += trips?.length ?? 0;
      }
      for (const suffix of [DEMO_CLIENT_SUFFIX, DEMO_CLIENT_SUFFIX_EN]) {
        const { data: clients } = await supabase.from("clients").delete().eq("owner_id", team.companyId).ilike("full_name", `%${suffix}`).select("id");
        removedClients += clients?.length ?? 0;
      }
    }
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, removedClients, removedTrips };
}
