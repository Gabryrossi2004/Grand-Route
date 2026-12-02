import { createSign } from "node:crypto";

// Notifiche native delle app (Android e iPhone) con Firebase Cloud Messaging, API HTTP v1.
// Serve la variabile FIREBASE_SERVICE_ACCOUNT su Vercel: il file JSON dell'«account di servizio» del progetto Firebase,
// incollato così com'è (è un segreto: tipo «Secret»/«Sensitive»). Senza, le notifiche native semplicemente non partono.

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

let cached: { token: string; until: number } | null = null;

function account(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as ServiceAccount;
    return a.project_id && a.client_email && a.private_key ? a : null;
  } catch {
    return null;
  }
}

export function fcmConfigured(): boolean {
  return account() !== null;
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

async function accessToken(a: ServiceAccount): Promise<string | null> {
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: a.client_email, scope: "https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }),
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${head}.${claims}`);
  const jwt = `${head}.${claims}.${b64url(signer.sign(a.private_key.replace(/\\n/g, "\n")))}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) {
    console.error("[fcm] token", res.status);
    return null;
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, until: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

export type FcmResult = "sent" | "expired" | "failed" | "off";

// Manda una notifica a un dispositivo. «expired» = il dispositivo non c'è più (app disinstallata): la riga va tolta.
export async function sendFcm(deviceToken: string, msg: { title: string; body: string; url?: string }): Promise<FcmResult> {
  const a = account();
  if (!a) return "off";
  const token = await accessToken(a);
  if (!token) return "failed";
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${a.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token: deviceToken,
        notification: { title: msg.title, body: msg.body },
        data: msg.url ? { url: msg.url } : {},
        android: { priority: "high", notification: { sound: "default" } },
        apns: { payload: { aps: { sound: "default" } } },
      },
    }),
  });
  if (res.ok) return "sent";
  const text = await res.text().catch(() => "");
  if (res.status === 404 || /UNREGISTERED|registration-token-not-registered/i.test(text)) return "expired";
  if (res.status === 400 && /INVALID_ARGUMENT/.test(text) && /token/i.test(text)) return "expired";
  console.error("[fcm] send", res.status, text.slice(0, 200));
  return "failed";
}
