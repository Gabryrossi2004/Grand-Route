"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { serverErr } from "@/lib/i18n/serverErrors";
import { isBlankLine, MAX_AMOUNT, MAX_LINES, MAX_QTY } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

const amount = z.number().min(-MAX_AMOUNT * 100).max(MAX_AMOUNT * 100).nullable(); // più largo delle caselle: un lordo può essere calcolato
const line = z.object({ id: z.string().min(1).max(60), label: z.string().max(500), qty: z.number().int().min(1).max(MAX_QTY).default(1), net: amount, gross: amount, pct: amount, calc: z.enum(["net", "gross", "pct"]) });
const quote = z.object({
  title: z.string().max(200),
  client_name: z.string().max(200),
  notes: z.string().max(10000),
  lines: z.array(line).max(MAX_LINES),
});
const revs = z.object({
  id: z.uuid(),
  rev: z.uuid(), // il numero di questo salvataggio
  prev: z.array(z.uuid()).max(20), // l'ultimo salvataggio riuscito e quelli di cui non è arrivata la risposta
  isNew: z.boolean(),
});

type Fail = { ok: false; conflict?: true; error: string };
const CHANGED = "Questo preventivo è stato cambiato o eliminato da un'altra parte (un collega o un'altra scheda). Ricarica la pagina per vedere la versione aggiornata.";
const SAVE_ERROR = "Non sono riuscito a salvare. Controlla la connessione e riprova.";

/** Salva tutto il preventivo rapido. Se intanto l'ha cambiato qualcun altro non scrive niente e lo dice. */
export async function saveQuickQuote(which: unknown, content: unknown): Promise<{ ok: true } | Fail> {
  const w = revs.safeParse(which);
  const c = quote.safeParse(content);
  const team = await getTeamContext();
  if (!team) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (!w.success || !c.success) return { ok: false, error: await serverErr("Dati non validi.") };
  const { id, rev, prev, isNew } = w.data;
  const row = { ...c.data, lines: c.data.lines.filter((l) => !isBlankLine(l)), rev, updated_at: new Date().toISOString() };
  const supabase = await createClient();

  if (prev.length > 0) {
    const { data, error } = await supabase.from("quick_quotes").update(row).eq("id", id).eq("owner_id", team.companyId).in("rev", prev).select("id");
    if (error) return failed(error);
    if (data.length > 0) return done();
  }
  if (!isNew) return { ok: false, conflict: true, error: await serverErr(CHANGED) };
  const { error } = await supabase.from("quick_quotes").insert({ ...row, id, owner_id: team.companyId, created_by: team.userId });
  if (error?.code === "23505") return { ok: false, conflict: true, error: await serverErr(CHANGED) };
  return error ? failed(error) : done();
}

export async function deleteQuickQuote(id: string): Promise<{ ok: true } | Fail> {
  const team = await getTeamContext();
  if (!team) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (!z.uuid().safeParse(id).success) return { ok: false, error: await serverErr("Dati non validi.") };
  const supabase = await createClient();
  const { error } = await supabase.from("quick_quotes").delete().eq("id", id).eq("owner_id", team.companyId);
  if (error) {
    console.error("[deleteQuickQuote]", error.code, error.message);
    return { ok: false, error: await serverErr("Eliminazione non riuscita, riprova.") };
  }
  return done();
}

// Le pagine già viste si rileggono: tornando indietro non deve comparire la versione di prima
function done(): { ok: true } {
  revalidatePath("/dashboard/preventivi/rapidi", "layout");
  return { ok: true };
}

async function failed(error: { code?: string; message: string }): Promise<Fail> {
  console.error("[saveQuickQuote]", error.code, error.message);
  const missing = error.code === "PGRST205" || error.code === "42P01";
  return { ok: false, error: await serverErr(missing ? "Il preventivo rapido non è ancora attivo: serve l'aggiornamento del database (migrazione 0113)." : SAVE_ERROR) };
}
