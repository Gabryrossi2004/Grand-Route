import "server-only";
import { decryptField, encryptField } from "./encryption";
import { gmailReady } from "./gmail";
import type { createClient } from "./supabase/server";

// La casella collegata, nel database (0120): è della persona, non dell'agenzia, e la chiave è cifrata.
type Db = Awaited<ReturnType<typeof createClient>>;

/** Finché Google non ha approvato il programma la vede solo chi amministra il sito; poi GMAIL_APERTA=1 la mostra a tutti. */
export async function gmailOffered(db: Db): Promise<boolean> {
  if (!gmailReady()) return false;
  return process.env.GMAIL_APERTA === "1" || (await db.rpc("is_platform_admin")).data === true;
}
export async function linkedAddress(db: Db, userId: string): Promise<string | null> {
  if (!gmailReady()) return null;
  const { data } = await db.from("gmail_links").select("address").eq("user_id", userId).maybeSingle();
  return (data as { address: string } | null)?.address ?? null;
}
export async function linkedKey(db: Db, userId: string): Promise<string | null> {
  const { data } = await db.from("gmail_links").select("token").eq("user_id", userId).maybeSingle();
  return decryptField((data as { token: string } | null)?.token);
}
export async function saveLink(db: Db, userId: string, address: string, refresh: string): Promise<boolean> {
  const { error } = await db.from("gmail_links").upsert({ user_id: userId, address, token: encryptField(refresh), linked_at: new Date().toISOString() });
  if (error) console.error("[gmail] collegamento non salvato", error.message);
  return !error;
}
export const dropLink = async (db: Db, userId: string) => !(await db.from("gmail_links").delete().eq("user_id", userId)).error;
