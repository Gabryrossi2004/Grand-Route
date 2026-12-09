"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import { DOC_KINDS, DOC_FILE_TYPES, MAX_DOC_BYTES } from "@/lib/network/documents";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const FILES_BUCKET = "network-files"; // lo stesso dei listini: ogni file sta nella cartella personale, leggibile solo da chi l'ha caricato
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const NOT_READY = "Serve l'aggiornamento del database (migrazione 0083, in Supabase → SQL Editor).";
const msg = (m?: string) => (m && !/function|relation|schema cache|does not exist|permission denied|violates|policy/i.test(m) ? m : NOT_READY);
const ownPath = (userId: string, path: string) => path.startsWith(`${userId}/`) && !path.includes("..") && path.length <= 300;

function refresh() {
  revalidatePath("/rete/documenti");
  revalidatePath("/rete/home");
}

const cleanDate = (v: string | null | undefined) => (v && ISO.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) && v >= "2000-01-01" && v <= "2100-12-31" ? v : null);

export async function addDocument(input: { kind: string; title: string; expires_on: string | null; note: string; path: string | null; size: number; mime: string | null }): Promise<Result> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const kind = DOC_KINDS.find((k) => k.value === input.kind)?.value ?? "altro";
  const title = input.title.trim().slice(0, 80);
  if (title.length < 2) return { ok: false, error: await serverErr("Scrivi un nome per il documento.") };
  if (input.expires_on && !cleanDate(input.expires_on)) return { ok: false, error: await serverErr("La data di scadenza non è valida.") };
  // Per scelta non si conservano copie dei documenti: solo nome, scadenza e una nota breve (il file resta predisposto nel database ma non si usa)
  if (input.path) return { ok: false, error: await serverErr("Non carichiamo copie dei documenti: segna solo la scadenza.") };
  const supabase = await createClient();
  const { error } = await supabase.from("network_documents").insert({
    user_id: user.id,
    kind,
    title,
    expires_on: cleanDate(input.expires_on),
    note: input.note.trim().slice(0, 300) || null,
    path: input.path,
    size_bytes: input.path ? Math.min(Math.max(0, Math.round(input.size)), 50_000_000) : null,
    mime: input.path && input.mime && Object.values(DOC_FILE_TYPES).includes(input.mime) ? input.mime : null,
  });
  if (error) return { ok: false, error: await serverErr(/massimo 40/i.test(error.message) ? "Puoi tenere al massimo 40 documenti." : msg(error.message)) };
  refresh();
  return { ok: true };
}

// Rinnovo: nuova scadenza (e, se serve, nuovo nome o nota). I promemoria ripartono da soli.
export async function updateDocument(id: string, patch: { expires_on?: string | null; title?: string; note?: string }): Promise<Result> {
  const user = await getNetworkUser();
  if (!user || !UUID.test(id)) return { ok: false, error: await serverErr("Documento non trovato.") };
  const upd: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.expires_on !== undefined) {
    if (patch.expires_on && !cleanDate(patch.expires_on)) return { ok: false, error: await serverErr("La data di scadenza non è valida.") };
    upd.expires_on = cleanDate(patch.expires_on);
  }
  if (patch.title !== undefined) {
    const t = patch.title.trim().slice(0, 80);
    if (t.length < 2) return { ok: false, error: await serverErr("Scrivi un nome per il documento.") };
    upd.title = t;
  }
  if (patch.note !== undefined) upd.note = patch.note.trim().slice(0, 300) || null;
  const supabase = await createClient();
  const { error } = await supabase.from("network_documents").update(upd).eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: await serverErr(msg(error.message)) };
  refresh();
  return { ok: true };
}

export async function removeDocument(id: string): Promise<Result> {
  const user = await getNetworkUser();
  if (!user || !UUID.test(id)) return { ok: false, error: await serverErr("Documento non trovato.") };
  const supabase = await createClient();
  const { data } = await supabase.from("network_documents").select("path").eq("id", id).eq("user_id", user.id).maybeSingle();
  const { error } = await supabase.from("network_documents").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { ok: false, error: await serverErr(msg(error.message)) };
  const path = (data as { path?: string | null } | null)?.path;
  if (path && ownPath(user.id, path)) await supabase.storage.from(FILES_BUCKET).remove([path]);
  refresh();
  return { ok: true };
}

// Indirizzo temporaneo (10 minuti) per aprire il file del documento
export async function getDocumentUrl(id: string): Promise<Result<{ url: string }>> {
  const user = await getNetworkUser();
  if (!user || !UUID.test(id)) return { ok: false, error: await serverErr("Documento non trovato.") };
  const supabase = await createClient();
  const { data } = await supabase.from("network_documents").select("path").eq("id", id).eq("user_id", user.id).maybeSingle();
  const path = (data as { path?: string | null } | null)?.path;
  if (!path || !ownPath(user.id, path)) return { ok: false, error: await serverErr("Questo documento non ha un file.") };
  const { data: signed, error } = await supabase.storage.from(FILES_BUCKET).createSignedUrl(path, 600);
  if (error || !signed?.signedUrl) return { ok: false, error: await serverErr("Non riesco ad aprire il file. Riprova.") };
  return { ok: true, url: signed.signedUrl };
}
