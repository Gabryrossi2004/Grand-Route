"use server";

import { createClient } from "@/lib/supabase/server";
import { NATIVE_ENDPOINT_PREFIX, NATIVE_TOKEN_RE } from "@/lib/nativePush";
import { fcmConfigured } from "@/lib/fcm";

export async function savePushSubscription(subscription: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Devi essere loggato." };

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      profile_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
    { onConflict: "endpoint" },
  );

  if (error) return { error: "Errore durante l'attivazione delle notifiche." };
  return { error: undefined };
}

export async function removePushSubscription(endpoint: string) {
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

// App native (Android/iPhone): il codice del dispositivo dato da Firebase diventa un'iscrizione come quelle del browser
export async function saveNativePushToken(token: string, platform: "android" | "ios") {
  if (!NATIVE_TOKEN_RE.test(token) || (platform !== "android" && platform !== "ios")) return { error: "Dati non validi." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Devi essere loggato." };
  const endpoint = `${NATIVE_ENDPOINT_PREFIX}${token}`;
  // stesso telefono, altro account: l'iscrizione passa al nuovo account
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ profile_id: user.id, endpoint, p256dh: "native", auth: platform }, { onConflict: "endpoint" });
  if (error) return { error: "Errore durante l'attivazione delle notifiche." };
  return { error: undefined };
}

export async function removeNativePushToken(token: string) {
  if (!NATIVE_TOKEN_RE.test(token)) return;
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", `${NATIVE_ENDPOINT_PREFIX}${token}`);
}

// Le notifiche delle app (Android/iPhone) sono pronte quando sul server c'è la chiave di Firebase (FIREBASE_SERVICE_ACCOUNT).
// Si decide a ogni richiesta, senza variabili da inserire nel sito al momento della costruzione.
export async function nativePushReady(): Promise<boolean> {
  return fcmConfigured();
}
