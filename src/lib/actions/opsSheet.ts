"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { z } from "zod";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { OPS_COLORS, OPS_SOURCE_KEYS, OPS_STATUS_IDS, OPS_TEXT_KEYS, opsRange, type OpsRow, type OpsStatus, type OpsView } from "@/lib/opsSheet";
import { DAY_BLOCK_TITLE } from "@/lib/itineraryMode";
import { chunks, loadServices, nightsBetween, sourceFromActivity, syncImportedRows, type ImportActivity, type ImportDay } from "@/lib/opsImport";
import { isModuleOn } from "@/lib/modules";

type Fail = { ok: false; error: string };
const NOT_READY = "La scheda operativa non è ancora attiva: serve l'aggiornamento del database (SQL 0046).";
const SAVE_ERROR = "Non sono riuscito a salvare. Controlla la connessione e riprova.";

const color = z.enum(OPS_COLORS).nullable();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const textFields = Object.fromEntries(OPS_TEXT_KEYS.map((k) => [k, z.string().max(k === "notes" || k === "service" ? 4000 : 500)])) as Record<
  (typeof OPS_TEXT_KEYS)[number],
  z.ZodString
>;
const cellColors = z.partialRecord(z.enum(OPS_TEXT_KEYS), z.enum(OPS_COLORS));

const status = z.enum(["", ...OPS_STATUS_IDS]);
const change = z.object({ from: z.string().max(4000), to: z.string().max(4000), applied: z.boolean() });
const changesSchema = z.partialRecord(z.enum([...OPS_SOURCE_KEYS, "_removed"]), change);

const patchSchema = z
  .object({ service_date: date, row_color: color, cell_colors: cellColors, trip_id: z.string().uuid().nullable(), status, changes: changesSchema, ...textFields })
  .partial()
  .strict();

const rowSchema = z
  .object({
    id: z.string().uuid(),
    service_date: date,
    row_color: color.optional(),
    cell_colors: cellColors.optional(),
    status: status.optional(),
    trip_id: z.string().uuid().nullable().optional(),
    activity_id: z.string().uuid().nullable().optional(),
    ...Object.fromEntries(OPS_TEXT_KEYS.map((k) => [k, textFields[k].optional()])),
  })
  .strict();

const SELECT =
  "id, service_date, trip_code, client, agent, supplier, supplier_contact, pax, service, meeting_time, meeting_point, notes, responsible, status, changes, row_color, cell_colors, trip_id, activity_id, created_at";

// companyId: l'agenzia (per un collaboratore: quella in cui lavora), a cui appartengono le righe
async function ctx() {
  const user = await getCachedUser();
  if (!user) return null;
  return { user, companyId: await companyIdOf(user.id), supabase: await createClient() };
}

export async function createOpsRow(input: unknown): Promise<{ ok: true; row: OpsRow } | Fail> {
  const parsed = rowSchema.safeParse(input);
  const c = await ctx();
  if (!c || !parsed.success) return { ok: false, error: await serverErr("Dati non validi.") };
  const { data, error } = await c.supabase
    .from("ops_rows")
    .insert({ ...parsed.data, owner_id: c.companyId })
    .select(SELECT)
    .single();
  if (error) {
    console.error("[operativo] create", error.message);
    return { ok: false, error: await serverErr(error.code === "42P01" ? NOT_READY : SAVE_ERROR) };
  }
  return { ok: true, row: data as OpsRow };
}

export async function updateOpsRow(id: string, patch: unknown): Promise<{ ok: true } | Fail> {
  const parsed = patchSchema.safeParse(patch);
  const c = await ctx();
  if (!c || !parsed.success || !z.string().uuid().safeParse(id).success) return { ok: false, error: await serverErr("Dati non validi.") };
  const { error } = await c.supabase
    .from("ops_rows")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("owner_id", c.companyId);
  if (error) {
    console.error("[operativo] update", error.message);
    return { ok: false, error: await serverErr(SAVE_ERROR) };
  }
  return { ok: true };
}

export async function deleteOpsRow(id: string): Promise<{ ok: true } | Fail> {
  const c = await ctx();
  if (!c || !z.string().uuid().safeParse(id).success) return { ok: false, error: await serverErr("Dati non validi.") };
  const { error } = await c.supabase.from("ops_rows").delete().eq("id", id).eq("owner_id", c.companyId);
  if (error) {
    console.error("[operativo] delete", error.message);
    return { ok: false, error: await serverErr("Non sono riuscito a eliminare la riga. Riprova.") };
  }
  return { ok: true };
}

// ── Stato e riconferme ──────────────────────────────────────────────────────

/** Cambia lo stato di più righe insieme (es. «Riconferma inviata» a tutti i servizi di un fornitore). */
export async function setOpsStatus(ids: string[], next: OpsStatus | ""): Promise<{ ok: true } | Fail> {
  const c = await ctx();
  const parsedIds = z.array(z.string().uuid()).min(1).max(500).safeParse(ids);
  if (!c || !parsedIds.success || !status.safeParse(next).success) return { ok: false, error: await serverErr("Dati non validi.") };
  const { error } = await c.supabase
    .from("ops_rows")
    .update({ status: next, updated_at: new Date().toISOString() })
    .in("id", parsedIds.data)
    .eq("owner_id", c.companyId);
  if (error) {
    console.error("[operativo] stato", error.message);
    return { ok: false, error: await serverErr(error.message.includes("status") ? "Serve l'aggiornamento del database (SQL 0048)." : SAVE_ERROR) };
  }
  return { ok: true };
}

/** Righe dei giorni da riconfermare (i servizi cancellati no). */
export async function getRiconferme(dates: string[]): Promise<{ ok: true; rows: OpsRow[] } | Fail> {
  const c = await ctx();
  const parsed = z.array(date).min(1).max(7).safeParse(dates);
  if (!c || !parsed.success) return { ok: false, error: await serverErr("Giorni non validi.") };
  const { data, error } = await c.supabase
    .from("ops_rows")
    .select(SELECT)
    .eq("owner_id", c.companyId)
    .in("service_date", parsed.data)
    .neq("status", "cancellato")
    .order("service_date")
    .limit(2000);
  if (error) {
    console.error("[operativo] riconferme", error.message);
    return { ok: false, error: await serverErr(error.message.includes("status") ? "Serve l'aggiornamento del database (SQL 0048)." : "Non sono riuscito a leggere i servizi. Riprova.") };
  }
  return { ok: true, rows: (data ?? []) as OpsRow[] };
}

// ── Importazione dagli itinerari ────────────────────────────────────────────

/** Crea una riga per ogni attività degli itinerari nel periodo (quelle già importate restano come sono). */
export async function importOpsFromTrips(
  from: string,
  to: string,
  includeUnconfirmed: boolean,
  tripId?: string,
  markConfirmed = false,
): Promise<{ ok: true; rows: OpsRow[]; skipped: number } | Fail> {
  const c = await ctx();
  if (!c || !date.safeParse(from).success || !date.safeParse(to).success || from > to) return { ok: false, error: await serverErr("Periodo non valido.") };
  if (tripId !== undefined && !z.string().uuid().safeParse(tripId).success) return { ok: false, error: await serverErr("Viaggio non valido.") };
  if (nightsBetween(from, to) > (tripId ? 400 : 62)) return { ok: false, error: await serverErr("Importa al massimo due mesi alla volta.") };

  // il pulsante «Importa dai viaggi» si attiva nelle Impostazioni (serve ai tour operator, non alle agenzie)
  const { data: profile } = await c.supabase.from("profiles").select("ai_preferences").eq("id", c.companyId).maybeSingle();
  if ((profile?.ai_preferences as Record<string, string> | null)?.ops_import !== "on")
    return { ok: false, error: await serverErr("L'importazione dai viaggi è spenta: puoi attivarla in Impostazioni → Operativo day by day.") };
  return importRows(c, from, to, includeUnconfirmed, tripId, markConfirmed);
}

async function importRows(
  c: NonNullable<Awaited<ReturnType<typeof ctx>>>,
  from: string,
  to: string,
  includeUnconfirmed: boolean,
  tripId: string | undefined,
  markConfirmed: boolean,
): Promise<{ ok: true; rows: OpsRow[]; skipped: number } | Fail> {
  const { supabase, companyId } = c;

  let dayQuery = supabase
    .from("trip_days")
    .select("id, trip_id, day_date, trips!inner(id, code, title, owner_id, itinerary_stage, approval_status, clients(full_name))")
    .eq("trips.owner_id", companyId)
    .gte("day_date", from)
    .lte("day_date", to);
  if (tripId) dayQuery = dayQuery.eq("trip_id", tripId);
  const { data: dayData, error: dayErr } = await dayQuery.limit(5000);
  if (dayErr) {
    console.error("[operativo] import days", dayErr.message);
    return { ok: false, error: await serverErr("Non sono riuscito a leggere i viaggi. Riprova.") };
  }
  const days = ((dayData ?? []) as unknown as ImportDay[]).filter(
    (d) => d.trips && (includeUnconfirmed || tripId || d.trips.itinerary_stage === "finale" || d.trips.approval_status === "approved"),
  );
  if (days.length === 0) return { ok: true, rows: [], skipped: 0 };
  const dayById = new Map(days.map((d) => [d.id, d]));

  const acts: ImportActivity[] = [];
  for (const ids of chunks([...dayById.keys()], 150)) {
    const { data, error } = await supabase
      .from("activities")
      .select("id, trip_day_id, start_time, title, location, activity_type, details")
      .in("trip_day_id", ids)
      .neq("activity_type", "info")
      .order("activity_order");
    if (error) return { ok: false, error: await serverErr("Non sono riuscito a leggere gli itinerari. Riprova.") };
    // il blocco «Programma della giornata» degli itinerari a giornata intera non è un servizio
    acts.push(...((data ?? []) as ImportActivity[]).filter((a) => a.title !== DAY_BLOCK_TITLE));
  }
  if (acts.length === 0) return { ok: true, rows: [], skipped: 0 };

  const already = new Set<string>();
  for (const ids of chunks(acts.map((a) => a.id), 150)) {
    const { data: existing, error: exErr } = await supabase.from("ops_rows").select("activity_id").eq("owner_id", companyId).in("activity_id", ids);
    if (exErr) return { ok: false, error: await serverErr(exErr.code === "42P01" ? NOT_READY : "Non sono riuscito a leggere la scheda. Riprova.") };
    for (const r of existing ?? []) if (r.activity_id) already.add(r.activity_id);
  }
  const services = await loadServices(supabase, acts.map((a) => a.id));

  const toInsert = acts
    .filter((a) => !already.has(a.id))
    .map((a) => {
      const day = dayById.get(a.trip_day_id)!;
      const source = sourceFromActivity(a, day, services.get(a.id));
      return {
        owner_id: companyId,
        ...source,
        agent: "",
        responsible: "",
        source,
        trip_id: day.trips!.id,
        activity_id: a.id,
        // viaggio appena segnato «finale»: si presume che i servizi siano confermati
        ...(markConfirmed || day.trips!.itinerary_stage === "finale" ? { status: "confermato" as const } : {}),
      };
    });

  const rows: OpsRow[] = [];
  for (const part of chunks(toInsert, 200)) {
    const { data, error } = await supabase.from("ops_rows").insert(part).select(SELECT);
    if (error) {
      console.error("[operativo] import insert", error.message);
      // doppio clic o importazione già in corso: le righe ci sono già
      if (error.code === "23505") continue;
      return { ok: false, error: rows.length ? `Importate ${rows.length} righe, poi c'è stato un errore. Riprova per completare.` : SAVE_ERROR };
    }
    rows.push(...((data ?? []) as OpsRow[]));
  }
  return { ok: true, rows, skipped: already.size };
}

export type AutoImportResult =
  | { status: "added"; count: number }
  | { status: "none" } // nessun servizio nuovo (già tutti nell'Operativo, o itinerario senza attività da importare)
  | { status: "import_off" } // pulsante «Importa i servizi dagli itinerari» spento nelle Impostazioni
  | { status: "off" } // aggiunta automatica spenta nelle Impostazioni
  | { status: "no_dates" } // il viaggio non ha le date
  | { status: "error" };

/** Viaggio appena segnato «finale»: se in Impostazioni → Operativo day by day è attiva l'importazione dagli itinerari
 *  (e non è stata spenta l'aggiunta automatica), i suoi servizi entrano da soli nella scheda operativa, già «Confermato».
 *  Quelli già presenti non si duplicano.
 *  Non fa mai fallire il cambio di stato del viaggio: dice solo com'è andata. */
export async function autoImportOnFinal(tripId: string): Promise<AutoImportResult> {
  try {
    const c = await ctx();
    if (!c || !z.string().uuid().safeParse(tripId).success) return { status: "error" };
    const { supabase, companyId } = c;
    const [{ data: profile }, { data: trip }] = await Promise.all([
      supabase.from("profiles").select("ai_preferences").eq("id", companyId).maybeSingle(),
      supabase.from("trips").select("start_date, end_date").eq("id", tripId).eq("owner_id", companyId).maybeSingle(),
    ]);
    const prefs = (profile?.ai_preferences as Record<string, string> | null) ?? {};
    // Operativo spento in Impostazioni → Funzioni del gestionale: niente servizi e nessun suggerimento
    if (!isModuleOn(prefs, "operativo")) return { status: "off" };
    if (prefs.ops_import !== "on") return { status: "import_off" };
    if (prefs.ops_auto === "off") return { status: "off" };
    const from = (trip as { start_date?: string | null } | null)?.start_date;
    const to = (trip as { end_date?: string | null } | null)?.end_date ?? from;
    if (!from || !to || from > to) return { status: "no_dates" };
    const res = await importRows(c, from, to, false, tripId, true);
    if (!res.ok) return { status: "error" };
    return res.rows.length > 0 ? { status: "added", count: res.rows.length } : { status: "none" };
  } catch (error) {
    console.error("[operativo] importazione automatica", error);
    return { status: "error" };
  }
}

/** Quanti servizi (non cancellati) ci sono in ogni giorno del periodo: per l'agenda dell'Operativo. */
export async function opsServiceDays(from: string, to: string): Promise<Record<string, number>> {
  const c = await ctx();
  if (!c || !date.safeParse(from).success || !date.safeParse(to).success || from > to || nightsBetween(from, to) > 62) return {};
  const { data, error } = await c.supabase
    .from("ops_rows")
    .select("service_date, status")
    .eq("owner_id", c.companyId)
    .gte("service_date", from)
    .lte("service_date", to)
    .limit(5000);
  if (error) return {};
  const out: Record<string, number> = {};
  for (const r of (data ?? []) as { service_date: string; status: string | null }[]) {
    if (r.status === "cancellato") continue;
    out[r.service_date] = (out[r.service_date] ?? 0) + 1;
  }
  return out;
}

const PERIOD_FIELDS =
  "id, service_date, trip_code, client, agent, supplier, supplier_contact, pax, service, meeting_time, meeting_point, notes, responsible, status, changes, source, row_color, cell_colors, trip_id, activity_id, created_at";

/** Righe di un periodo (giorno, settimana o mese): l'Operativo cambia periodo senza ricaricare tutta la pagina. */
export async function loadOpsPeriod(view: OpsView, anchor: string): Promise<{ ok: true; view: OpsView; anchor: string; from: string; to: string; rows: OpsRow[] } | Fail> {
  const c = await ctx();
  if (!c || !["giorno", "settimana", "mese"].includes(view) || !date.safeParse(anchor).success) return { ok: false, error: await serverErr("Periodo non valido.") };
  const { from, to } = opsRange(view, anchor);
  const { data, error } = await c.supabase
    .from("ops_rows")
    .select(PERIOD_FIELDS)
    .eq("owner_id", c.companyId)
    .gte("service_date", from)
    .lte("service_date", to)
    .order("service_date")
    .limit(5000);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito a leggere la scheda. Riprova.") };
  // righe importate: si allineano all'itinerario di adesso (le modifiche fatte a mano restano)
  const rows = await syncImportedRows(c.supabase, (data ?? []) as unknown as Parameters<typeof syncImportedRows>[1]);
  return { ok: true, view, anchor, from, to, rows };
}
