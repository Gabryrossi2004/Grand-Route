"use client";

// Notifiche nelle app native (Android/iPhone), dal lato della pagina. Nel browser non si usa: lì valgono le notifiche web.
import { PushNotifications } from "@capacitor/push-notifications";
import { nativePlatform } from "@/lib/nativeApp";
import { nativePushReady, removeNativePushToken, saveNativePushToken } from "@/lib/actions/push";

const KEY = "gr-native-push-token";

// Il server dice se Firebase è configurato; la risposta si ricorda per la durata della pagina
let ready: Promise<boolean> | null = null;
export function nativePushAvailable(): Promise<boolean> {
  ready ??= nativePushReady().catch(() => false);
  return ready;
}

const readToken = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const writeToken = (t: string | null) => {
  try {
    if (t) localStorage.setItem(KEY, t);
    else localStorage.removeItem(KEY);
  } catch {
    /* niente memoria locale: pazienza */
  }
};

export type NativePushStatus = "off" | "on" | "denied";

export async function nativePushStatus(): Promise<NativePushStatus> {
  const p = await PushNotifications.checkPermissions();
  if (p.receive === "denied") return "denied";
  return p.receive === "granted" && readToken() ? "on" : "off";
}

// Chiede il permesso, registra il telefono presso Firebase e salva il suo codice sul server
export async function enableNativePush(): Promise<{ ok: boolean; error?: string }> {
  const platform = nativePlatform();
  if (!platform || !(await nativePushAvailable())) return { ok: false };
  let perm = await PushNotifications.checkPermissions();
  if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") perm = await PushNotifications.requestPermissions();
  if (perm.receive !== "granted") return { ok: false, error: "denied" };
  return new Promise((resolve) => {
    let settled = false;
    const done = (r: { ok: boolean; error?: string }) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    void PushNotifications.addListener("registration", async ({ value }) => {
      const saved = await saveNativePushToken(value, platform);
      if (saved.error) return done({ ok: false, error: saved.error });
      writeToken(value);
      done({ ok: true });
    });
    void PushNotifications.addListener("registrationError", () => done({ ok: false, error: "register" }));
    void PushNotifications.register();
    setTimeout(() => done({ ok: false, error: "timeout" }), 20_000);
  });
}

export async function disableNativePush(): Promise<void> {
  const t = readToken();
  if (t) await removeNativePushToken(t);
  writeToken(null);
  await PushNotifications.unregister().catch(() => {});
}

// All'apertura dell'app: se le notifiche erano attive, rinnova il codice (Firebase a volte lo cambia)
// e apre la pagina giusta quando si tocca una notifica.
export function startNativePush(go: (url: string) => void): () => void {
  const platform = nativePlatform();
  if (!platform) return () => {};
  const subs: { remove: () => Promise<void> }[] = [];
  void PushNotifications.addListener("pushNotificationActionPerformed", (a) => {
    const url = (a.notification.data as { url?: string } | undefined)?.url;
    if (url && url.startsWith("/") && !url.startsWith("//")) go(url);
  }).then((s) => subs.push(s));
  void (async () => {
    if (!(await nativePushAvailable())) return;
    const p = await PushNotifications.checkPermissions();
    if (p.receive !== "granted" || !readToken()) return;
    const s = await PushNotifications.addListener("registration", async ({ value }) => {
      // a ogni apertura si ripete il salvataggio: tiene aggiornati il codice e l'app a cui appartiene l'iscrizione
      const old = readToken();
      const saved = await saveNativePushToken(value, platform);
      if (!saved.error) {
        writeToken(value);
        if (old && old !== value) await removeNativePushToken(old);
      }
    });
    subs.push(s);
    await PushNotifications.register();
  })();
  return () => subs.forEach((s) => void s.remove());
}
