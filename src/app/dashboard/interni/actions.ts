"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { DEPARTMENTS } from "@/lib/mail/shared";

type Result = { ok: true } | { error: string };

const TEXT: Record<string, string> = {
  non_autorizzato: "Puoi modificare solo il tuo interno; i titolari quelli di tutti.",
  reparto: "Reparto non valido.",
  date: "Scegli le date di inizio e di fine delle ferie (la fine non può essere prima dell'inizio).",
  sostituto: "Scegli un sostituto del team, diverso da te.",
  persona: "Scegli una persona del team.",
  modo: "Scelta non valida.",
  destinazione: "Destinazione non valida.",
};

async function fail(message?: string): Promise<{ error: string }> {
  const m = message ?? "";
  for (const key of Object.keys(TEXT)) if (m.includes(key)) return { error: await serverErr(TEXT[key]) };
  if (/function|schema cache|does not exist|permission denied/i.test(m)) return { error: await serverErr("Serve l'aggiornamento del database (migrazione 0078, in Supabase → SQL Editor).") };
  return { error: await serverErr("Non è stato possibile salvare. Riprova.") };
}

const DEPTS: string[] = DEPARTMENTS.map((d) => d.id);
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function saveInterno(userId: string, input: { jobTitle: string; department: string; extension: string; visible: boolean }): Promise<Result> {
  if (!UUID.test(userId)) return { error: await serverErr("Persona non valida.") };
  if (input.department && !DEPTS.includes(input.department)) return { error: await serverErr(TEXT.reparto) };
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("team_interno_save", {
    p_user: userId,
    p_job_title: input.jobTitle.trim().slice(0, 80) || null,
    p_department: input.department || null,
    p_extension: input.extension.trim().slice(0, 12) || null,
    p_visible: !!input.visible,
  });
  if (error) return fail(error.message);
  revalidatePath("/dashboard/interni");
  return { ok: true };
}

export async function saveAway(userId: string, input: { from: string; until: string; substitute: string }): Promise<Result> {
  if (!UUID.test(userId)) return { error: await serverErr("Persona non valida.") };
  const clear = !input.from && !input.until;
  if (!clear && (!ISO.test(input.from) || !ISO.test(input.until))) return { error: await serverErr(TEXT.date) };
  if (!clear && !UUID.test(input.substitute)) return { error: await serverErr(TEXT.sostituto) };
  const supabase = await createClient();
  const { error } = await supabase.rpc("team_away_save", {
    p_user: userId,
    p_from: clear ? null : input.from,
    p_until: clear ? null : input.until,
    p_substitute: clear ? null : input.substitute,
  });
  if (error) return fail(error.message);
  revalidatePath("/dashboard/interni");
  revalidatePath("/dashboard/posta");
  return { ok: true };
}

export type RoutingInput = { mode: "own" | "person"; person: string; copy: boolean; orders: string; invoices: string; general: string };

export async function saveRouting(input: RoutingInput): Promise<Result> {
  if (input.mode !== "own" && input.mode !== "person") return { error: await serverErr(TEXT.modo) };
  if (input.person && !UUID.test(input.person)) return { error: await serverErr(TEXT.persona) };
  const team = await getTeamContext();
  if (!team?.isTitolare) return { error: await serverErr("Solo il titolare può cambiare lo Smistamento.") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("team_routing_save", {
    p_mode: input.mode,
    p_person: input.person || null,
    p_copy: !!input.copy,
    p_orders: input.orders,
    p_invoices: input.invoices,
    p_general: input.general,
  });
  if (error) return fail(error.message);
  revalidatePath("/dashboard/interni");
  return { ok: true };
}
