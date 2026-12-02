// Le app di Grand Route per Google Play e App Store (cartella mobile/) aprono il sito dentro un «involucro» nativo
// (Capacitor). Qui si riconosce se la pagina gira dentro l'app, per usare le funzioni del telefono (notifiche native)
// invece di quelle del browser.
import { Capacitor } from "@capacitor/core";

export const NATIVE_UA = /GrandRouteApp\/\d+/;

export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function nativePlatform(): "android" | "ios" | null {
  if (!isNativeApp()) return null;
  const p = Capacitor.getPlatform();
  return p === "android" || p === "ios" ? p : null;
}

// Lato server (o prima che il ponte nativo sia pronto): l'app aggiunge «GrandRouteApp/1 (pro|viaggi)» allo user agent
export function isNativeUserAgent(ua: string | null | undefined): boolean {
  return !!ua && NATIVE_UA.test(ua);
}

// Le notifiche native richiedono Firebase (file google-services.json nell'app e FIREBASE_SERVICE_ACCOUNT sul server).
// Finché non è configurato, NEXT_PUBLIC_NATIVE_PUSH resta spenta e l'app non prova nemmeno a registrarsi.
export const nativePushEnabled = process.env.NEXT_PUBLIC_NATIVE_PUSH === "1";
