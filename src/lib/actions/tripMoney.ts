"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverErr } from "@/lib/i18n/serverErrors";
import { MAX_AMOUNT } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { clientPrice } from "@/lib/tripMoney";
import { moneyMissing } from "@/lib/tripMoneyData";

const amount = z.number().min(0).max(MAX_AMOUNT).nullable();
const money = z.object({
  budget: amount,
  budget_people: z.number().int().min(1).max(999).nullable(),
  net: amount,
  gross: amount,
  pct: z.number().min(-1e13).max(1e13).nullable(),
  calc: z.enum(["net", "gross", "pct"]),
  mode: z.enum(["nessuno", "lordo", "commissioni"]),
});

/** Salva budget, conto della pratica e cosa vede il cliente. */
export async function saveTripMoney(tripId: string, content: unknown): Promise<{ ok: true } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const c = money.safeParse(content);
  if (!z.guid().safeParse(tripId).success || !c.success) return { error: await serverErr("Uno degli importi non è valido: controlla le cifre e riprova.") };
  const { mode, ...row } = c.data;
  if (mode === "commissioni" && row.net !== null && row.gross !== null && row.net > row.gross)
    return { error: await serverErr("Il netto supera il lordo: il cliente vedrebbe una commissione sotto zero. Correggi le cifre o scegli di mostrare solo il totale.") };

  const supabase = await createClient();
  const { data: trip } = await supabase.from("trips").select("id").eq("id", tripId).eq("owner_id", team.companyId).maybeSingle();
  if (!trip) return { error: await serverErr("Viaggio non trovato.") };

  const { error } = await supabase
    .from("trip_money")
    .upsert({ ...row, budget_people: row.budget === null ? null : row.budget_people, trip_id: tripId, owner_id: team.companyId, updated_at: new Date().toISOString() });
  if (error && !moneyMissing(error)) {
    console.error("[saveTripMoney]", error.code, error.message);
    return { error: await serverErr("Non sono riuscito a salvare. Controlla la connessione e riprova.") };
  }
  const { data: updated, error: tripError } = await supabase.from("trips").update(clientPrice(mode, row)).eq("id", tripId).eq("owner_id", team.companyId).select("public_slug").maybeSingle();
  if (tripError) {
    console.error("[saveTripMoney] viaggio", tripError.code, tripError.message);
    return { error: await serverErr("Non sono riuscito a salvare. Controlla la connessione e riprova.") };
  }

  revalidatePath(`/dashboard/trips/${tripId}`);
  revalidatePath("/dashboard/preventivi");
  revalidatePath("/dashboard");
  revalidatePath(`/trips/${tripId}/preview`);
  if (updated?.public_slug) revalidatePath(`/t/${updated.public_slug}`);
  if (error) return { error: await serverErr("Ho salvato solo il prezzo che vede il cliente: per il resto serve l'aggiornamento del database (migrazione 0114).") };
  return { ok: true };
}
