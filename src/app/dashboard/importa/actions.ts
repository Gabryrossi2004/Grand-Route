"use server";

import { revalidatePath } from "next/cache";
import { serverErr } from "@/lib/i18n/serverErrors";
import { decryptField, encryptField } from "@/lib/encryption";
import { ClientIndex, EMAIL_RE, type ClientImportRow, type Match } from "@/lib/import/clients";
import { fetchAll } from "@/lib/fetchAll";
import { MAX_IMPORT_ROWS } from "@/lib/import/table";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

const MAX_PER_CALL = 400;
const ENCRYPTED = [
  "date_of_birth",
  "place_of_birth",
  "nationality",
  "fiscal_code",
  "residence_address",
  "id_card_number",
  "id_card_expiry",
  "passport_number",
  "passport_expiry",
] as const;
const DATES = new Set<string>(["date_of_birth", "id_card_expiry", "passport_expiry"]);
const UUID = /^[0-9a-f-]{36}$/i;

type CheckInput = Pick<ClientImportRow, "email" | "phone" | "fiscal_code" | "date_of_birth"> & { name: string };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null);

/** I valori arrivano dal browser: si ricontrollano qui prima di salvarli. */
function safeRow(r: ClientImportRow): ClientImportRow | null {
  const full_name = text(r?.full_name, 200);
  if (!full_name) return null;
  const email = text(r.email, 200);
  const out = { full_name, email: email && EMAIL_RE.test(email) ? email.toLowerCase() : null, phone: text(r.phone, 40), notes: text(r.notes, 4000) } as ClientImportRow;
  for (const f of ENCRYPTED) {
    const v = text(r[f], f === "residence_address" ? 400 : 200);
    out[f] = v && DATES.has(f) && !/^\d{4}-\d{2}-\d{2}$/.test(v) ? null : v;
  }
  return out;
}

/** Confronta le righe del file con la rubrica e tra loro. I codici fiscali salvati non escono dal server. */
export async function checkClientRows(rows: CheckInput[]): Promise<{ matches: (Match | null)[] } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(rows) || rows.length > MAX_IMPORT_ROWS) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  const supabase = await createClient();
  try {
    const known = await fetchAll<{ id: string; full_name: string; email: string | null; phone: string | null; fiscal_code: string | null; date_of_birth: string | null }>((from, to) =>
      supabase.from("clients").select("id, full_name, email, phone, fiscal_code, date_of_birth").eq("owner_id", team.companyId).order("id").range(from, to),
    );
    const index = new ClientIndex();
    for (const k of known)
      index.add({ ref: k.id, name: k.full_name, email: k.email, phone: k.phone, fiscal_code: decryptField(k.fiscal_code), date_of_birth: decryptField(k.date_of_birth) });
    const matches = rows.map((r, i) => {
      const c = { name: String(r.name ?? ""), email: text(r.email, 200), phone: text(r.phone, 40), fiscal_code: text(r.fiscal_code, 40), date_of_birth: text(r.date_of_birth, 10) };
      const hit = index.find(c);
      if (!hit || hit.kind === "shared") index.add({ ref: `row:${i}`, ...c });
      return hit;
    });
    return { matches };
  } catch (error) {
    console.error("[importa] confronto clienti", error);
    return { error: await serverErr("Non sono riuscito a leggere la rubrica. Riprova.") };
  }
}

/** Salva i clienti nuovi (a gruppi). Restituisce gli id, che servono per annullare. */
export async function importClientRows(rows: ClientImportRow[]): Promise<{ ids: string[] } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(rows) || rows.length > MAX_PER_CALL) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  try {
    const insert = rows.flatMap((r) => {
      const s = safeRow(r);
      if (!s) return [];
      const row: Record<string, unknown> = { owner_id: team.companyId, full_name: s.full_name, email: s.email, phone: s.phone, notes: s.notes };
      for (const f of ENCRYPTED) row[f] = encryptField(s[f]);
      return [row];
    });
    if (insert.length === 0) return { ids: [] };
    const supabase = await createClient();
    const { data, error } = await supabase.from("clients").insert(insert).select("id");
    if (error) throw new Error(error.message);
    return { ids: (data ?? []).map((d) => d.id as string) };
  } catch (error) {
    console.error("[importa] salvataggio clienti", error);
    return { error: await serverErr("Non è stato possibile salvare i clienti. Riprova.") };
  }
}

/** Clienti già in rubrica: si riempiono solo i campi vuoti, niente di già scritto viene cambiato. */
export async function completeClientRows(items: { id: string; row: ClientImportRow }[]): Promise<{ updated: number } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  if (!Array.isArray(items) || items.length > MAX_PER_CALL) return { error: await serverErr("Il file è troppo grande: dividilo in più parti.") };
  const valid = items.filter((i) => UUID.test(i?.id ?? ""));
  if (valid.length === 0) return { updated: 0 };
  try {
    const supabase = await createClient();
    const current = new Map<string, Record<string, string | null>>();
    for (let i = 0; i < valid.length; i += 100) {
      const { data, error } = await supabase
        .from("clients")
        .select(`id, email, phone, notes, ${ENCRYPTED.join(", ")}`)
        .eq("owner_id", team.companyId)
        .in("id", valid.slice(i, i + 100).map((x) => x.id));
      if (error) throw new Error(error.message);
      for (const d of (data ?? []) as unknown as Record<string, string | null>[]) current.set(d.id as string, d);
    }
    let updated = 0;
    const todo = valid.flatMap(({ id, row }) => {
      const now = current.get(id);
      const s = safeRow(row);
      if (!now || !s) return [];
      const patch: Record<string, unknown> = {};
      for (const f of ["email", "phone", "notes"] as const) if (!now[f] && s[f]) patch[f] = s[f];
      for (const f of ENCRYPTED) if (!now[f] && s[f]) patch[f] = encryptField(s[f]);
      return Object.keys(patch).length ? [{ id, patch }] : [];
    });
    for (let i = 0; i < todo.length; i += 10) {
      const done = await Promise.all(todo.slice(i, i + 10).map((x) => supabase.from("clients").update(x.patch).eq("id", x.id).eq("owner_id", team.companyId)));
      const failed = done.find((r) => r.error);
      if (failed?.error) throw new Error(failed.error.message);
      updated += done.length;
    }
    return { updated };
  } catch (error) {
    console.error("[importa] completamento clienti", error);
    return { error: await serverErr("Non è stato possibile completare i clienti già in rubrica. Riprova.") };
  }
}

export async function refreshClients() {
  revalidatePath("/dashboard/clients");
}

/** Annulla l'importazione appena fatta: solo schede create nelle ultime ore, senza account collegato e senza viaggi. */
export async function undoClientImport(ids: string[]): Promise<{ removed: number } | { error: string }> {
  const team = await getTeamContext();
  if (!team) return { error: await serverErr("Devi essere loggato.") };
  const valid = (Array.isArray(ids) ? ids : []).filter((i) => UUID.test(i)).slice(0, MAX_IMPORT_ROWS);
  const supabase = await createClient();
  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
  let removed = 0;
  for (let i = 0; i < valid.length; i += 100) {
    const part = valid.slice(i, i + 100);
    const { data: used } = await supabase.from("trips").select("client_id").eq("owner_id", team.companyId).in("client_id", part);
    const busy = new Set((used ?? []).map((u) => u.client_id as string));
    const { data, error } = await supabase
      .from("clients")
      .delete()
      .eq("owner_id", team.companyId)
      .is("user_id", null)
      .gte("created_at", since)
      .in("id", part.filter((id) => !busy.has(id)))
      .select("id");
    if (error) {
      console.error("[importa] annullamento", error.message);
      return { error: await serverErr("Non è stato possibile annullare tutto. Riprova.") };
    }
    removed += data?.length ?? 0;
  }
  revalidatePath("/dashboard/clients");
  return { removed };
}
