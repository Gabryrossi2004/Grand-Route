"use server";

import { revalidatePath } from "next/cache";
import { addDays } from "@/lib/orders/shared";
import { romeToday } from "@/lib/destinationInfo";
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
  refresh(ids);
  return { ok: true };
}

/** Il giorno in cui richiamare il cliente (AAAA-MM-GG); null: nessuna data, torna la regola dei giorni. Vale per tutte le varianti. */
export async function setCallback(tripId: string, day: string | null): Promise<Result> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const today = romeToday();
  if (day !== null && (!isDay(day) || day < today || day > addDays(today, 731)))
    return { error: await serverErr("Scegli un giorno da oggi in poi, entro due anni.") };
  const supabase = await createClient();

  const { data: trip } = await supabase.from("trips").select("id, group_id").eq("id", tripId).eq("owner_id", team.companyId).maybeSingle();
  if (!trip) return { error: await serverErr("Viaggio non trovato.") };
  let ids = [trip.id as string];
  if (trip.group_id) {
    const { data } = await supabase.from("trips").select("id").eq("group_id", trip.group_id).eq("owner_id", team.companyId);
    if (data?.length) ids = data.map((t) => t.id as string);
  }
  const at = new Date().toISOString();
  const { error } =
    day === null
      ? await supabase.from("trip_callbacks").delete().in("trip_id", ids)
      : await supabase.from("trip_callbacks").upsert(ids.map((id) => ({ trip_id: id, owner_id: team.companyId, call_on: day, set_by: team.userId, set_at: at })));
  if (error) return { error: await dbError(error, "Per scegliere quando richiamare serve l'aggiornamento del database (migrazione 0116).") };
  refresh(ids);
  return { ok: true };
}

export type FollowUpContact = { name: string; phone: string; email: string; agency: string; place: string; start: string | null; end: string | null };

/** Quello che serve per scrivere al cliente di un preventivo: si legge solo quando si apre la finestra. */
export async function followUpContact(tripId: string): Promise<FollowUpContact | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const supabase = await createClient();
  const [{ data: trip }, { data: agency }] = await Promise.all([
    supabase.from("trips").select("title, destination, start_date, end_date, client_id").eq("id", tripId).eq("owner_id", team.companyId).maybeSingle(),
    supabase.from("profiles").select("agency_name, full_name").eq("id", team.companyId).maybeSingle(),
  ]);
  if (!trip) return { error: await serverErr("Viaggio non trovato.") };
  const { data: client } = trip.client_id
    ? await supabase.from("clients").select("full_name, phone, email").eq("id", trip.client_id).eq("owner_id", team.companyId).maybeSingle()
    : { data: null };
  return {
    name: client?.full_name?.trim() ?? "",
    phone: client?.phone?.trim() ?? "",
    email: client?.email?.trim() ?? "",
    agency: agency?.agency_name?.trim() || agency?.full_name?.trim() || "",
    place: trip.destination?.trim() || trip.title,
    start: trip.start_date,
    end: trip.end_date,
  };
}

/** Una data vera, AAAA-MM-GG (il 31 febbraio no). */
function isDay(day: string) {
  const at = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T00:00:00Z`) : null;
  return Boolean(at && !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === day);
}

function refresh(ids: string[]) {
  for (const id of ids) revalidatePath(`/dashboard/trips/${id}`);
  revalidatePath("/dashboard/preventivi");
  revalidatePath("/dashboard");
}

async function dbError(error: { code?: string; message: string }, missingText = "Per cambiare la fase a mano serve l'aggiornamento del database (migrazione 0108)."): Promise<string> {
  console.error("[preventivi]", error.code, error.message);
  const missing = error.code === "PGRST205" || error.code === "42P01";
  return serverErr(missing ? missingText : "Non salvato. Riprova.");
}
