"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";

// «Lo segue»: assegna il viaggio a una persona del team (o a nessuno)
export async function assignTrip(tripId: string, userId: string | null): Promise<{ ok: true } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (userId) {
    const people = await getTeamPeople();
    if (!people.some((p) => p.id === userId)) return { error: await serverErr("Questa persona non fa parte del team.") };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("trips")
    .update({ assigned_to: userId })
    .eq("id", tripId)
    .eq("owner_id", team.companyId)
    .select("id");
  if (error) return { error: await serverErr(/assigned_to/.test(error.message) ? "Serve l'aggiornamento del database (migrazione 0075)." : "Non salvato. Riprova.") };
  if (!data || data.length === 0) return { error: await serverErr("Viaggio non trovato.") };
  revalidatePath(`/dashboard/trips/${tripId}`);
  revalidatePath("/dashboard/trips");
  return { ok: true };
}
