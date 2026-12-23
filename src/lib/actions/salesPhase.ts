"use server";

import { revalidatePath } from "next/cache";
import { serverErr } from "@/lib/i18n/serverErrors";
import { autoKey, autoPhase, firstIncomes, isLostReason, isPhase, SALES_TRIP_COLUMNS, type SalesTrip } from "@/lib/salesPhase";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

type Result = { ok: true } | { error: string };

/**
 * Sposta un preventivo in una fase; phase = null: torna a cambiare da sola.
 * Le varianti di un viaggio sono un preventivo solo: la fase vale per tutte, tranne «vinto», che è della variante scelta.
 */
export async function setSalesPhase(tripId: string, phase: string | null, lost?: { reason?: string | null; note?: string | null }): Promise<Result> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (phase !== null && !isPhase(phase)) return { error: await serverErr("Non salvato. Riprova.") };
  const supabase = await createClient();

  const { data: one } = await supabase.from("trips").select(SALES_TRIP_COLUMNS).eq("id", tripId).eq("owner_id", team.companyId).maybeSingle();
  const trip = one as SalesTrip | null;
  if (!trip) return { error: await serverErr("Viaggio non trovato.") };
  let trips = [trip];
  if (trip.group_id && phase !== "vinto") {
    const { data } = await supabase.from("trips").select(SALES_TRIP_COLUMNS).eq("group_id", trip.group_id).eq("owner_id", team.companyId);
    trips = (data as SalesTrip[] | null) ?? trips;
  }
  const ids = trips.map((t) => t.id);

  if (phase === null) {
    const { error } = await supabase.from("trip_sales").delete().in("trip_id", ids);
    if (error) return { error: await dbError(error) };
  } else {
    const { data: paid } = await supabase.from("trip_payments").select("trip_id, paid_date").in("trip_id", ids).eq("direction", "incasso").not("paid_date", "is", null);
    const first = firstIncomes((paid as { trip_id: string; paid_date: string }[] | null) ?? []);
    const at = new Date().toISOString();
    const { error } = await supabase.from("trip_sales").upsert(
      trips.map((t) => ({
        trip_id: t.id,
        owner_id: team.companyId,
        phase,
        lost_reason: phase === "perso" && isLostReason(lost?.reason) ? lost.reason : null,
        note: phase === "perso" ? lost?.note?.trim().slice(0, 500) || null : null,
        auto_key: autoKey(autoPhase(t, first.get(t.id) ?? null)),
        set_by: team.userId,
        set_at: at,
      })),
    );
    if (error) return { error: await dbError(error) };
  }
  for (const id of ids) revalidatePath(`/dashboard/trips/${id}`);
  revalidatePath("/dashboard/preventivi");
  revalidatePath("/dashboard");
  return { ok: true };
}

async function dbError(error: { code?: string; message: string }): Promise<string> {
  console.error("[setSalesPhase]", error.code, error.message);
  const missing = error.code === "PGRST205" || error.code === "42P01";
  return serverErr(missing ? "Per cambiare la fase a mano serve l'aggiornamento del database (migrazione 0108)." : "Non salvato. Riprova.");
}
