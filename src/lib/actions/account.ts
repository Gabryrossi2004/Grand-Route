"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { createClient, getCachedUser } from "@/lib/supabase/server";

// Eliminazione dell'account (migrazione 0092). Clienti e viaggiatori: subito, con i loro file. Professionisti: richiesta,
// che l'amministrazione chiude entro 30 giorni (ordini e fatture sono anche dell'altra parte e vanno conservati).

export type DeletionState = { mode: "subito" | "su_richiesta"; pending: boolean; requested_at: string | null } | null;
type Result = { ok: true; outcome: "eliminato" | "richiesta" | "annullata" } | { ok: false; error: string };

// Cartelle personali nei contenitori dei file: tutte hanno per nome l'id dell'utente
const BUCKETS = ["client-photos", "client-uploads", "trip-documents", "public-assets"];

async function removeOwnFiles(userId: string) {
  const supabase = await createClient();
  for (const bucket of BUCKETS) {
    const store = supabase.storage.from(bucket);
    const queue = [userId];
    const files: string[] = [];
    // al massimo 4 livelli di cartelle e 2000 file: abbastanza per i dati di un cliente
    for (let depth = 0; queue.length && depth < 4 && files.length < 2000; depth++) {
      const level = queue.splice(0);
      for (const dir of level) {
        const { data } = await store.list(dir, { limit: 1000 });
        for (const item of data ?? []) {
          const path = `${dir}/${item.name}`;
          if (item.id) files.push(path);
          else queue.push(path);
        }
      }
    }
    for (let i = 0; i < files.length; i += 100) await store.remove(files.slice(i, i + 100));
  }
}

export async function getMyAccountDeletion(): Promise<DeletionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_account_deletion");
  if (error || !data) return null;
  return data as DeletionState;
}

export async function deleteMyAccount(confirm: string, reason: string): Promise<Result> {
  const user = await getCachedUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  // in inglese si scrive DELETE: al database arriva sempre la parola italiana
  const word = confirm.trim().toUpperCase();
  if (word !== "ELIMINA" && word !== "DELETE") return { ok: false, error: await serverErr("Per confermare scrivi ELIMINA.") };
  const state = await getMyAccountDeletion();
  if (!state) return { ok: false, error: await serverErr("L'eliminazione dell'account non è ancora attiva. Riprova tra poco.") };
  const supabase = await createClient();
  // prima i file (foto, documenti): dopo, senza account, non si potrebbero più togliere
  if (state.mode === "subito") await removeOwnFiles(user.id).catch(() => {});
  const { data, error } = await supabase.rpc("delete_my_account", { p_confirm: "ELIMINA", p_reason: reason.slice(0, 500) || null });
  if (error) return { ok: false, error: await serverErr(error.message.includes("ELIMINA") ? error.message : "Non è stato possibile completare la richiesta. Riprova.") };
  if (data === "eliminato") {
    await supabase.auth.signOut().catch(() => {});
    return { ok: true, outcome: "eliminato" };
  }
  return { ok: true, outcome: "richiesta" };
}

export async function cancelMyAccountDeletion(): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_my_account_deletion");
  return error ? { ok: false, error: await serverErr("Non è stato possibile annullare. Riprova.") } : { ok: true, outcome: "annullata" };
}
