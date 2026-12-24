"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { getProT } from "@/lib/i18n/server";
import { setMailLangFor } from "@/lib/i18n/mailLang";

export async function requestPasswordReset(
  _prevState: { error?: string; success?: boolean } | undefined,
  formData: FormData,
) {
  const email = String(formData.get("email") ?? "").trim();
  const { t, lang } = await getProT();
  if (!email) return { error: t("auth.enterEmail") };

  const host = (await headers()).get("host");
  const protocol = host?.includes("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;

  const supabase = await createClient();
  await setMailLangFor(supabase, email, lang); // l'email esce nella lingua di questa pagina
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  // Mostriamo sempre lo stesso messaggio, anche se l'email non esiste:
  // così nessuno può scoprire se un indirizzo è registrato o no.
  return { success: true };
}
