"use server";

import { getTexts } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { REFERRAL_TEXTS } from "./referral.texts";

export async function sendReferral(code: string, _prev: { ok?: boolean; error?: string } | undefined, formData: FormData) {
  if (String(formData.get("website") ?? "")) return { ok: true }; // campo trappola per i robot
  const { t } = await getTexts(REFERRAL_TEXTS);
  if (formData.get("consent") !== "on") return { error: t("errConsent") };
  const name = String(formData.get("name") ?? "").trim();
  const contact = String(formData.get("contact") ?? "").trim();
  if (name.length < 2) return { error: t("errName") };
  if (contact.length < 3) return { error: t("errContact") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_referral", {
    p_code: code,
    p_name: name.slice(0, 120),
    p_contact: contact.slice(0, 160),
    p_message: String(formData.get("message") ?? "").slice(0, 1000),
  });
  if (error || data !== true) return { error: t("errSend") };
  return { ok: true };
}
