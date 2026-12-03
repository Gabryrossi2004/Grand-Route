import * as webpush from "web-push";
import { sendFcm } from "@/lib/fcm";
import { AREA_OF_NATIVE_APP, NATIVE_ENDPOINT_PREFIX, nativeAppOf } from "@/lib/nativePush";
import { areaOfPath } from "@/lib/areas";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails("mailto:privacy@grandroute.it", vapidPublicKey, vapidPrivateKey);
}

export type PushTarget = { endpoint: string; p256dh: string; auth_key: string };

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
};

// Invia la stessa notifica a più iscrizioni (browser con web push, app native con Firebase), senza far fallire le altre se
// una fallisce (es. il browser ha revocato il permesso): in quel caso
// restituiamo l'endpoint così chi chiama può rimuovere la riga scaduta.
export async function sendPushToTargets(
  targets: PushTarget[],
  payload: PushPayload,
): Promise<{ expiredEndpoints: string[] }> {
  const expiredEndpoints: string[] = [];
  const body = JSON.stringify(payload);
  // Una notifica che porta a una pagina dei professionisti o dei clienti arriva solo all'app di quell'area
  // (se l'app è sconosciuta o la pagina è condivisa, a tutte)
  const area = payload.url ? areaOfPath(payload.url.split(/[?#]/)[0]) : null;

  await Promise.all(
    targets.map(async (target) => {
      // iscrizioni delle app native (Android/iPhone): passano da Firebase invece che dal browser
      if (target.endpoint.startsWith(NATIVE_ENDPOINT_PREFIX)) {
        const app = nativeAppOf(target.p256dh);
        if (area && app && AREA_OF_NATIVE_APP[app] !== area) return;
        const r = await sendFcm(target.endpoint.slice(NATIVE_ENDPOINT_PREFIX.length), payload);
        if (r === "expired") expiredEndpoints.push(target.endpoint);
        return;
      }
      if (!vapidPublicKey || !vapidPrivateKey) return;
      try {
        await webpush.sendNotification(
          {
            endpoint: target.endpoint,
            keys: { p256dh: target.p256dh, auth: target.auth_key },
          },
          body,
        );
      } catch (error) {
        const statusCode = (error as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.push(target.endpoint);
        }
      }
    }),
  );

  return { expiredEndpoints };
}
