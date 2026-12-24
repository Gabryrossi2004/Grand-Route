"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { syncMailLang } from "@/lib/i18n/mailLang";
import { LANGUAGE_SWITCH_ENABLED, LANG_COOKIE, PRO_ENGLISH_ENABLED, normalizeLang } from "@/lib/i18n";

// Salva la lingua scelta (un anno) e aggiorna le pagine. Cliente e viaggiatore la ritrovano anche su un altro dispositivo:
// resta nel loro profilo, come per i professionisti (che la scelgono in Impostazioni).
export async function setLanguage(lang: string) {
  if (!LANGUAGE_SWITCH_ENABLED && !PRO_ENGLISH_ENABLED) return;
  const valid = normalizeLang(lang);
  if (!valid) return;
  (await cookies()).set(LANG_COOKIE, valid, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax" });
  const user = await getCachedUser();
  if (user) {
    const db = await createClient();
    const { data } = await db.from("profiles").select("ai_preferences, is_professional").eq("id", user.id).maybeSingle();
    if (data && !data.is_professional) await db.from("profiles").update({ ai_preferences: { ...((data.ai_preferences as object | null) ?? {}), ui_lang: valid } }).eq("id", user.id);
  }
  if (user) {
    const db = await createClient();
    const { data } = await db.auth.getUser(); // serve l'account intero: la lingua delle email sta lì
    if (data.user) await syncMailLang(db, data.user, valid);
  }
  revalidatePath("/", "layout");
}
