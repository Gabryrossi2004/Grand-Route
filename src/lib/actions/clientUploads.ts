"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

// Documenti caricati dal cliente nella scheda che l'agenzia ha di lui (migrazione 0090). Facoltativo: lo decide l'agenzia.
// I file stanno in una cartella privata: li vedono solo il cliente e l'agenzia (con il suo team).

export type UploadResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export type ClientUploadRow = { id: string; kind: string; title: string; mime: string | null; size_bytes: number | null; created_at: string; url: string | null };

const uuid = z.string().uuid();
const NOT_READY = "Il caricamento dei documenti non è ancora attivo. Riprova tra poco.";
const SIGNED_SECONDS = 60 * 10;

const registerSchema = z.object({
  clientId: uuid,
  kind: z.enum(["passaporto", "carta_identita", "altro"]),
  title: z.string().trim().min(1).max(80),
  path: z.string().min(10).max(300),
  size: z.number().int().min(1).max(5 * 1024 * 1024),
  mime: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]),
});

// Il cliente registra un file già caricato dal browser
export async function registerClientUpload(input: z.input<typeof registerSchema>): Promise<UploadResult<{ id: string }>> {
  const parsed = registerSchema.safeParse(input);
  const user = await getCachedUser();
  if (!parsed.success || !user) return { ok: false, error: await serverErr("Dati non validi.") };
  const { clientId, kind, title, path, size, mime } = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("client_upload_register", { p_client: clientId, p_kind: kind, p_title: title, p_path: path, p_size: size, p_mime: mime });
  if (error || !data) {
    // il file non è stato registrato: lo togliamo per non lasciare spazzatura
    await supabase.storage.from("client-uploads").remove([path]);
    const msg = error?.message ?? "";
    if (/non ha attivato|Hai già caricato/.test(msg)) return { ok: false, error: await serverErr(msg) };
    return { ok: false, error: await serverErr(msg.includes("client_upload_register") ? NOT_READY : "Non sono riuscito a salvare il file. Riprova.") };
  }
  revalidatePath("/client/documenti");
  return { ok: true, id: data as string };
}

// Elenco dei file di una scheda (per il cliente o per l'agenzia: lo decide il database) con link temporanei
export async function listClientUploads(clientId: string): Promise<ClientUploadRow[]> {
  if (!uuid.safeParse(clientId).success) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("client_uploads")
    .select("id, kind, title, mime, size_bytes, created_at, path")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as (Omit<ClientUploadRow, "url"> & { path: string })[];
  if (rows.length === 0) return [];
  const { data: signed } = await supabase.storage.from("client-uploads").createSignedUrls(rows.map((r) => r.path), SIGNED_SECONDS);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return rows.map(({ path, ...r }) => ({ ...r, url: urlOf.get(path) ?? null }));
}

// Cancella un file: lo può fare il cliente che l'ha caricato o l'agenzia della scheda
export async function deleteClientUpload(id: string): Promise<UploadResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: await serverErr("Dati non validi.") };
  const user = await getCachedUser();
  if (!user) return { ok: false, error: await serverErr("Accesso non valido.") };
  const supabase = await createClient();
  const { data: row } = await supabase.from("client_uploads").select("path, client_id").eq("id", id).maybeSingle();
  if (!row) return { ok: true };
  const { error } = await supabase.from("client_uploads").delete().eq("id", id);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito a eliminare il file.") };
  await supabase.storage.from("client-uploads").remove([row.path as string]);
  revalidatePath("/client/documenti");
  revalidatePath(`/dashboard/clients/${row.client_id}`);
  return { ok: true };
}

// Impostazione dell'agenzia: permettere ai clienti di caricare i documenti (solo titolari)
export async function setClientUploadsAllowed(on: boolean): Promise<UploadResult> {
  const user = await getCachedUser();
  const ctx = await getTeamContext();
  if (!user || !ctx) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (!ctx.isTitolare) return { ok: false, error: await serverErr("Questa impostazione la cambia il titolare dell'agenzia.") };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ allow_client_uploads: on }).eq("id", ctx.companyId);
  if (error) return { ok: false, error: await serverErr(error.message.includes("allow_client_uploads") ? NOT_READY : "Non è stato possibile salvare. Riprova tra poco.") };
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

// Prima di eliminare una scheda cliente: toglie i suoi file dalla cartella (la tabella si svuota da sola)
export async function removeClientUploadFiles(clientId: string): Promise<void> {
  if (!uuid.safeParse(clientId).success) return;
  const supabase = await createClient();
  const { data, error } = await supabase.from("client_uploads").select("path").eq("client_id", clientId);
  if (error || !data?.length) return;
  await supabase.storage.from("client-uploads").remove(data.map((r) => r.path as string));
}
