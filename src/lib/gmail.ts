import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { isAddress } from "./zefiroMail";

// La casella Gmail di chi usa Zefiro, collegata con il permesso di Google. Solo per INVIARE: la posta non si può leggere.
// Regole, costi e come si registra: docs/GMAIL.md
export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const SCOPES = ["openid", "email", GMAIL_SCOPE];
const TEST = process.env.GOOGLE_API_ORIGIN; // solo per le prove: un finto Google
const AUTH = TEST ? `${TEST}/auth` : "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = TEST ? `${TEST}/token` : "https://oauth2.googleapis.com/token";
const REVOKE = TEST ? `${TEST}/revoke` : "https://oauth2.googleapis.com/revoke";
const SEND = TEST ? `${TEST}/send` : "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

const keys = () => ({ id: process.env.GOOGLE_CLIENT_ID ?? "", secret: process.env.GOOGLE_CLIENT_SECRET ?? "" });
export const gmailReady = () => Boolean(keys().id && keys().secret);

const post = (url: string, body: Record<string, string>) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body), cache: "no-store", signal: AbortSignal.timeout(15_000) });

/** L'andata: l'indirizzo di Google e i due segreti da ritrovare al ritorno. */
export function startLink(back: string, lang: string) {
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const url = new URL(AUTH);
  url.search = new URLSearchParams({
    client_id: keys().id, redirect_uri: back, response_type: "code", scope: SCOPES.join(" "), state, hl: lang,
    access_type: "offline", prompt: "consent select_account",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "S256",
  }).toString();
  return { url: url.href, state, verifier };
}

/** Il ritorno: la chiave che resta e l'indirizzo della casella. «refused»: manca il permesso di inviare (su Google si può togliere la spunta). */
export async function finishLink(code: string, verifier: string, back: string): Promise<{ address: string; refresh: string } | "refused" | null> {
  const answer = await post(TOKEN, { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: back, client_id: keys().id, client_secret: keys().secret });
  if (!answer.ok) return null;
  const got = (await answer.json()) as { refresh_token?: string; scope?: string; id_token?: string };
  if (!got.refresh_token || !got.id_token) return null;
  if (!got.scope?.split(" ").includes(GMAIL_SCOPE)) {
    await revokeLink(got.refresh_token);
    return "refused";
  }
  // arriva direttamente da Google, su una connessione cifrata: la firma non serve ricontrollarla
  const { email } = JSON.parse(Buffer.from(got.id_token.split(".")[1] ?? "", "base64url").toString("utf8")) as { email?: string };
  return email && isAddress(email) ? { address: email, refresh: got.refresh_token } : null;
}

/** Toglie il permesso anche da Google. Se non riesce, la chiave la cancelliamo comunque. */
export const revokeLink = (refresh: string) => post(REVOKE, { token: refresh }).then((a) => a.ok, () => false);

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
/** L'oggetto con gli accenti, a pezzi: ogni riga di un'email ha una lunghezza massima. */
export function subjectHeader(subject: string): string {
  const clean = subject.replace(/[\p{Cc}\s]+/gu, " ").trim().slice(0, 200);
  if (/^[\x20-\x7e]{0,60}$/.test(clean)) return clean;
  const parts: string[] = [];
  let part = "";
  for (const letter of clean) {
    if (Buffer.byteLength(part + letter) > 42) {
      parts.push(part);
      part = "";
    }
    part += letter;
  }
  return [...parts, part].map((p) => `=?UTF-8?B?${b64(p)}?=`).join("\r\n ");
}
export function rawMail(to: string[], subject: string, text: string): string {
  const body = b64(text.replace(/\r\n?|\n/g, "\r\n")).replace(/.{76}/g, "$&\r\n");
  return [`To: ${to.join(",\r\n ")}`, `Subject: ${subjectHeader(subject)}`, "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64", "", body].join("\r\n");
}

/** «relink»: il permesso non vale più. «no»: non è partita. «unsure»: potrebbe essere partita, non va riprovata da sola. */
export async function sendWithGmail(refresh: string, mail: { to: string[]; subject: string; text: string }): Promise<"sent" | "relink" | "limit" | "no" | "unsure"> {
  let access: string;
  try {
    const answer = await post(TOKEN, { grant_type: "refresh_token", refresh_token: refresh, client_id: keys().id, client_secret: keys().secret });
    const got = (await answer.json().catch(() => ({}))) as { access_token?: string; error?: string };
    if (got.error === "invalid_grant") return "relink";
    if (!answer.ok || !got.access_token) return "no";
    access = got.access_token;
  } catch {
    return "no";
  }
  try {
    const answer = await fetch(SEND, {
      method: "POST",
      headers: { Authorization: `Bearer ${access}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: Buffer.from(rawMail(mail.to, mail.subject, mail.text)).toString("base64url") }),
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    if (answer.ok) return "sent";
    if (answer.status === 401) return "relink";
    if (answer.status === 429) return "limit";
    if (answer.status === 403) return /insufficient|scope/i.test(await answer.text()) ? "relink" : "limit";
    console.error("[gmail] invio rifiutato", answer.status);
    return answer.status >= 500 ? "unsure" : "no";
  } catch {
    return "unsure";
  }
}
