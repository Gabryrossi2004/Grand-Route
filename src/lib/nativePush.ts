// Le iscrizioni alle notifiche delle app native stanno nella stessa tabella di quelle del browser (push_subscriptions),
// con l'indirizzo «fcm:<codice del dispositivo>»: così tutte le funzioni che trovano i destinatari valgono anche per le app.
export const NATIVE_ENDPOINT_PREFIX = "fcm:";
export const NATIVE_TOKEN_RE = /^[A-Za-z0-9:_\-.]{20,4096}$/;

// Quale app ha registrato l'iscrizione: lo dice il campo «p256dh» (che per le app non serve): «native:pro» o «native:viaggi».
// Le notifiche indirizzate a un'area (professionisti o clienti) arrivano solo all'app di quell'area.
export type NativeApp = "pro" | "viaggi";
export const nativeAppTag = (app: NativeApp | null) => (app ? `native:${app}` : "native");
export function nativeAppOf(p256dh: string | null | undefined): NativeApp | null {
  const m = /^native:(pro|viaggi)$/.exec(p256dh ?? "");
  return m ? (m[1] as NativeApp) : null;
}
// Dallo user agent dell'app: «GrandRouteApp/1 (pro)»
export function nativeAppFromUserAgent(ua: string | null | undefined): NativeApp | null {
  const m = /GrandRouteApp\/\d+ \((pro|viaggi)\)/.exec(ua ?? "");
  return m ? (m[1] as NativeApp) : null;
}
// L'area a cui appartiene l'app: i professionisti o i clienti
export const AREA_OF_NATIVE_APP: Record<NativeApp, "pro" | "client"> = { pro: "pro", viaggi: "client" };
