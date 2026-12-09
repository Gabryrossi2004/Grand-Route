"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { createClient } from "@/lib/supabase/server";
import { NATIVE_ENDPOINT_PREFIX, NATIVE_TOKEN_RE, nativeAppFromUserAgent, nativeAppTag } from "@/lib/nativePush";
import { headers } from "next/headers";
import { fcmConfigured } from "@/lib/fcm";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { getProLang } from "@/lib/i18n/server";

export async function savePushSubscription(subscription: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: await serverErr("Devi essere loggato.") };

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      profile_id: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    },
    { onConflict: "endpoint" },
  );

  if (error) return { error: await serverErr("Errore durante l'attivazione delle notifiche.") };
  return { error: undefined };
}

export async function removePushSubscription(endpoint: string) {
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

// App native (Android/iPhone): il codice del dispositivo dato da Firebase diventa un'iscrizione come quelle del browser
export async function saveNativePushToken(token: string, platform: "android" | "ios") {
  if (!NATIVE_TOKEN_RE.test(token) || (platform !== "android" && platform !== "ios")) return { error: await serverErr("Dati non validi.") };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: await serverErr("Devi essere loggato.") };
  const endpoint = `${NATIVE_ENDPOINT_PREFIX}${token}`;
  // stesso telefono, altro account: l'iscrizione passa al nuovo account
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ profile_id: user.id, endpoint, p256dh: nativeAppTag(nativeAppFromUserAgent((await headers()).get("user-agent"))), auth: platform }, { onConflict: "endpoint" });
  if (error) return { error: await serverErr("Errore durante l'attivazione delle notifiche.") };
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

// «Invia una notifica di prova» a tutti i dispositivi dell'utente (browser e app). Al massimo una ogni 10 secondi.
const lastTest = new Map<string, number>();
export async function sendTestPush(only?: "pro" | "client"): Promise<{ ok: boolean; sent: number; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, sent: 0, error: await serverErr("Devi essere loggato.") };
  const now = Date.now();
  if (now - (lastTest.get(user.id) ?? 0) < 10_000) return { ok: false, sent: 0, error: await serverErr("Aspetta qualche secondo prima di riprovare.") };
  lastTest.set(user.id, now);
  const { data } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth").eq("profile_id", user.id);
  const targets: PushTarget[] = (data ?? []).map((r) => ({ endpoint: r.endpoint as string, p256dh: r.p256dh as string, auth_key: r.auth as string }));
  if (targets.length === 0) return { ok: false, sent: 0, error: await serverErr("Nessun dispositivo con le notifiche attive.") };
  const en = only !== "client" && (await getProLang()) === "en";
  const { expiredEndpoints } = await sendPushToTargets(targets, {
    title: "Grand Route",
    body: en
      ? only ? "It works! This notification is only for this app." : "It works! This is a test notification."
      : only ? "Funziona! Questa notifica è solo per quest'app." : "Funziona! Questa è una notifica di prova.",
    // con «solo per quest'app» porta a una pagina della sua area: arriva solo all'app dei professionisti o dei clienti
    url: only === "client" ? "/client/account" : only === "pro" ? "/dashboard" : "/",
  });
  if (expiredEndpoints.length) await supabase.from("push_subscriptions").delete().in("endpoint", expiredEndpoints);
  return { ok: true, sent: targets.length - expiredEndpoints.length };
}
