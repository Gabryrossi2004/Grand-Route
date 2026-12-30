"use server";

import { revalidatePath } from "next/cache";
import { revokeLink, sendWithGmail } from "@/lib/gmail";
import { dropLink, linkedKey } from "@/lib/gmailLink";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { addresses } from "@/lib/zefiroMail";

export type GmailAnswer = "sent" | "relink" | "limit" | "no" | "unsure" | "signedOut";

/** Invia l'email riletta nella scheda di Zefiro dalla casella Gmail di chi è entrato. Parte solo premendo il pulsante. */
export async function sendGmail(mail: { to: string[]; subject: string; text: string }): Promise<GmailAnswer> {
  const user = await getCachedUser();
  if (!user) return "signedOut";
  const to = Array.isArray(mail?.to) ? addresses(mail.to.join(",")) : null;
  const text = String(mail?.text ?? "").trim();
  if (!to || !text || text.length > 20_000) return "no";
  const db = await createClient();
  const key = await linkedKey(db, user.id);
  if (!key) return "relink";
  const answer = await sendWithGmail(key, { to, subject: String(mail.subject ?? ""), text });
  if (answer === "relink") await dropLink(db, user.id); // il permesso è stato tolto da Google: si può collegare di nuovo
  return answer;
}

export async function unlinkGmail(): Promise<{ ok: boolean }> {
  const user = await getCachedUser();
  if (!user) return { ok: false };
  const db = await createClient();
  const key = await linkedKey(db, user.id);
  if (key) await revokeLink(key);
  const ok = await dropLink(db, user.id);
  revalidatePath("/dashboard/settings/personalizza");
  return { ok };
}
