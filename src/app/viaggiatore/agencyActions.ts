"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { langOf } from "@/lib/i18n/recipientLang";

type Result = { ok: true } | { ok: false; error: string };

const NOT_READY = "Questa funzione richiede l'aggiornamento del database (migrazione 0093).";
const notReady = (code?: string) => code === "PGRST202" || code === "42883" || code === "42P01";

const RequestInput = z.object({
  agencyId: z.string().uuid(),
  tripId: z.string().uuid().nullable(),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/)
    .nullable(),
  period: z.string().trim().max(80).nullable(),
  people: z.number().int().min(1).max(60).nullable(),
  budget: z.string().trim().max(60).nullable(),
  message: z.string().trim().max(800).default(""),
  contact: z.string().trim().min(3).max(160),
  exclusive: z.boolean(),
  consent: z.literal(true),
});

// Richiesta a un'agenzia della vetrina: con un viaggio già preparato oppure solo con paese, periodo, persone e budget.
// Le regole (esclusiva di 7 giorni, al massimo 3 agenzie per destinazione) le controlla il database.
export async function sendAgencyRequest(input: z.input<typeof RequestInput>): Promise<Result> {
  const parsed = RequestInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: await serverErr("Controlla i dati: servono un contatto (email o telefono) e il consenso.") };
  const user = await getCachedUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const d = parsed.data;
  const db = await createClient();
  const { data: leadId, error } = await db.rpc("submit_agency_request", {
    p_agency_id: d.agencyId,
    p_trip_id: d.tripId,
    p_country: d.country,
    p_period: d.period,
    p_people: d.people,
    p_budget: d.budget,
    p_message: d.message,
    p_contact: d.contact,
    p_exclusive: d.exclusive,
  });
  if (error) {
    if (notReady(error.code)) return { ok: false, error: await serverErr(NOT_READY) };
    // i messaggi scritti nella funzione del database sono già pensati per chi li legge (serverErr li mette in inglese se serve)
    return { ok: false, error: await serverErr(error.code === "P0001" && error.message && error.message.length < 240 ? error.message : "Non sono riuscito a mandare la richiesta. Riprova.") };
  }

  // Avviso sul telefono all'agenzia (se non arriva, la richiesta c'è comunque tra le «Nuove richieste»)
  try {
    const { data: targets } = await db.rpc("traveler_request_push_targets", { p_lead: leadId });
    const list = (targets as PushTarget[] | null) ?? [];
    if (list.length) {
      const en = (await langOf(db, d.agencyId)) === "en";
      await sendPushToTargets(list, {
        title: en ? (d.exclusive ? "New exclusive request" : "New request from a traveller") : d.exclusive ? "Nuova richiesta in esclusiva" : "Nuova richiesta da un viaggiatore",
        body: en
          ? d.exclusive ? "A traveller has chosen only you: you have 7 days to reply." : "A traveller is asking you for a quote from the Grand Route showcase."
          : d.exclusive ? "Un viaggiatore ha scelto solo voi: avete 7 giorni per rispondere." : "Un viaggiatore vi chiede un preventivo dalla vetrina di Grand Route.",
        url: "/dashboard/clients",
      });
    }
  } catch {
    /* la notifica è un di più */
  }

  revalidatePath("/viaggiatore/agenzie");
  if (d.tripId) revalidatePath(`/viaggiatore/viaggi/${d.tripId}/agenzia`);
  return { ok: true };
}

// Il viaggiatore ritira una richiesta: l'agenzia non la vede più e, se era in esclusiva, può scrivere ad altre
export async function withdrawAgencyRequest(id: string): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: await serverErr("Richiesta non trovata.") };
  const db = await createClient();
  const { error } = await db.rpc("withdraw_traveler_request", { p_id: id });
  if (error) return { ok: false, error: await serverErr(notReady(error.code) ? NOT_READY : "Non sono riuscito a ritirare la richiesta. Riprova.") };
  revalidatePath("/viaggiatore/agenzie", "layout");
  revalidatePath("/viaggiatore/viaggi", "layout");
  return { ok: true };
}
