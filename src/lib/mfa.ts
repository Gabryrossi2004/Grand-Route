// Verifica in due passaggi (app di autenticazione, codice a 6 cifre).
// Facoltativa per tutti. Per renderla obbligatoria alle agenzie e agli altri professionisti basta impostare su Vercel
// la variabile MFA_REQUIRED_PRO=1 (e rifare il deploy): chi non l'ha ancora attivata viene portato a «Sicurezza» prima di entrare.

export const MFA_PATH = "/verifica";
export const SECURITY_PATH = "/sicurezza";

// ATTENZIONE (promemoria di Gabriele, 01/12): accendere MFA_REQUIRED_PRO=1 NON basta a proteggere i dati. Questo controllo vale
// per le pagine del sito. Nello stesso momento va aggiunta la regola nel database (policy RLS «restrictive» che richiede
// aal2 a chi ha un secondo passaggio attivo, anche nelle funzioni richiamabili dall'esterno): vedi «BLOCCANTE PRIMA DEL LANCIO»
// in docs/ROADMAP.md. Senza quella regola chi conosce la password può ancora interrogare direttamente l'API del database.
// Obbligatoria per i professionisti? (solo lato server: legge una variabile d'ambiente)
export function mfaRequiredForPros(): boolean {
  return process.env.MFA_REQUIRED_PRO === "1";
}

export type Aal = { currentLevel: string | null; nextLevel: string | null } | null | undefined;

// Ha attivato il secondo passaggio ma non l'ha ancora superato in questa sessione
export const needsSecondStep = (aal: Aal) => aal?.nextLevel === "aal2" && aal?.currentLevel !== "aal2";
// Non ha attivato nessun secondo passaggio
export const hasNoSecondStep = (aal: Aal) => aal?.nextLevel !== "aal2" && aal?.currentLevel !== "aal2";

// Il codice scritto dall'utente: tolti spazi e trattini, devono restare 6 cifre
export function cleanCode(raw: unknown): string | null {
  const code = String(raw ?? "").replace(/[\s-]/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

// ---- Memoria firmata («nessun secondo passaggio richiesto») ----
// Chiedere a Supabase se l'utente ha un secondo passaggio costa una chiamata di rete. Per non farla a ogni pagina, chi risulta
// senza secondo passaggio riceve per pochi minuti un cookie firmato con un segreto del server (non falsificabile dal browser).
export const MFA_OK_COOKIE = "gr-mfa-ok";
const MFA_OK_MINUTES = 5;

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const cookieSecret = () => process.env.MFA_COOKIE_SECRET || process.env.CRON_SECRET || "";

export async function makeMfaOkCookie(userId: string): Promise<{ value: string; maxAge: number } | null> {
  const secret = cookieSecret();
  if (!secret) return null;
  const exp = Math.floor(Date.now() / 1000) + MFA_OK_MINUTES * 60;
  return { value: `${exp}.${await sign(`${userId}.${exp}`, secret)}`, maxAge: MFA_OK_MINUTES * 60 };
}

export async function isMfaOkCookieValid(value: string | undefined, userId: string): Promise<boolean> {
  const secret = cookieSecret();
  if (!secret || !value) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = await sign(`${userId}.${exp}`, secret);
  if (expected.length !== sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
