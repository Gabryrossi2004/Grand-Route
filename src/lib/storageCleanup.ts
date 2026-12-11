import type { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;

// Pulizia dei file di viaggi e attività eliminati (migrazione 0096).
// Il database tiene la lista dei file rimasti senza riga; qui si tolgono da Supabase Storage con la sessione
// dell'agenzia (le regole dei file le permettono di cancellare solo nelle sue cartelle). Mai bloccante: se qualcosa
// non va, i file restano in lista e si riprova alla prossima eliminazione. Senza la migrazione 0096 non fa nulla.

const TRIP_COVER_MARKER = "/storage/v1/object/public/public-assets/";

// I file di un viaggio (documenti, foto delle attività, copertina): da leggere PRIMA di eliminarlo
export async function tripFilePaths(supabase: Db, tripId: string): Promise<string[]> {
  try {
    const [{ data: docs }, { data: days }, { data: trip }] = await Promise.all([
      supabase.from("documents").select("file_path, cover_image_path").eq("trip_id", tripId),
      supabase.from("trip_days").select("activities(activity_photos(file_path))").eq("trip_id", tripId),
      supabase.from("trips").select("cover_image_url").eq("id", tripId).maybeSingle(),
    ]);
    const paths: string[] = [];
    for (const d of (docs ?? []) as { file_path: string | null; cover_image_path: string | null }[]) {
      if (d.file_path) paths.push(d.file_path);
      if (d.cover_image_path) paths.push(d.cover_image_path);
    }
    type Day = { activities: { activity_photos: { file_path: string | null }[] | null }[] | null };
    for (const day of (days ?? []) as unknown as Day[])
      for (const a of day.activities ?? []) for (const p of a.activity_photos ?? []) if (p.file_path) paths.push(p.file_path);
    const cover = (trip as { cover_image_url?: string | null } | null)?.cover_image_url ?? "";
    if (cover.includes(TRIP_COVER_MARKER)) paths.push(cover.split(TRIP_COVER_MARKER)[1].split("?")[0]);
    return paths;
  } catch {
    return [];
  }
}

// Toglie i file in lista: quelli in attesa da almeno 2 minuti (tempo per «Annulla») e, subito, quelli indicati
export async function purgeStorageTrash(supabase: Db, nowPaths: string[] = []): Promise<void> {
  try {
    const { data, error } = await supabase.rpc("my_storage_trash", { p_minutes: 2, p_paths: nowPaths.length ? nowPaths : null });
    if (error || !Array.isArray(data) || data.length === 0) return;
    const byBucket = new Map<string, { id: number; path: string }[]>();
    for (const row of data as { id: number; bucket: string; path: string }[]) {
      const list = byBucket.get(row.bucket) ?? [];
      list.push({ id: row.id, path: row.path });
      byBucket.set(row.bucket, list);
    }
    const done: number[] = [];
    for (const [bucket, rows] of byBucket) {
      const { error: removeError } = await supabase.storage.from(bucket).remove(rows.map((r) => r.path));
      if (removeError) console.error("[pulizia file]", bucket, removeError.message);
      else done.push(...rows.map((r) => r.id));
    }
    if (done.length) await supabase.rpc("my_storage_trash_done", { p_ids: done });
  } catch (e) {
    console.error("[pulizia file]", e);
  }
}
