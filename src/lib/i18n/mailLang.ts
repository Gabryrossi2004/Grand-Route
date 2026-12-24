import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Lang } from "./index";

// Le email dell'account (conferma della registrazione, nuova password, cambio indirizzo) le spedisce Supabase con i modelli di
// docs/email_templates.md: scelgono l'inglese se nell'account c'è «mail_en». Chi usa l'italiano non ha niente da segnare.
export const mailLangData = (lang: Lang) => (lang === "en" ? { mail_en: true } : {});

/** Dopo un cambio di lingua o all'accesso: scrive solo se è cambiata. Se non riesce, le email restano com'erano. */
export async function syncMailLang(supabase: SupabaseClient, user: User, lang: Lang) {
  const now = (user.user_metadata as { mail_en?: unknown } | null)?.mail_en === true;
  if (now === (lang === "en")) return;
  const { error } = await supabase.auth.updateUser({ data: { mail_en: lang === "en" } });
  if (error) console.error("[syncMailLang]", error.message);
}

/**
 * Chi chiede una nuova password non è ancora entrato: la lingua della pagina si segna nell'account con il segreto del server
 * (migrazione 0111). Se non riesce, l'email parte lo stesso nella lingua di prima; non si dice mai se l'indirizzo esiste.
 */
export async function setMailLangFor(supabase: SupabaseClient, email: string, lang: Lang) {
  if (!process.env.CRON_SECRET) return;
  const { error } = await supabase.rpc("set_mail_lang", { p_secret: process.env.CRON_SECRET, p_email: email, p_lang: lang });
  if (error && !/function|schema cache/i.test(error.message)) console.error("[setMailLangFor]", error.message);
}
