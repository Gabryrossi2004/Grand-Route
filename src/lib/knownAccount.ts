import { cookies } from "next/headers";

// Ricorda sul dispositivo l'email di chi ha già un account nell'area clienti, così la pagina d'ingresso propone
// subito «Accedi» (con l'email già scritta) invece di «Registrati». Cookie tecnico, letto solo dal server.
export const KNOWN_ACCOUNT_COOKIE = "gr_account";

export async function rememberAccount(email: string) {
  const clean = email.trim().toLowerCase();
  if (!clean || clean.length > 254) return;
  (await cookies()).set(KNOWN_ACCOUNT_COOKIE, clean, {
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function forgetAccount() {
  (await cookies()).delete(KNOWN_ACCOUNT_COOKIE);
}

export async function knownAccountEmail(): Promise<string> {
  const v = (await cookies()).get(KNOWN_ACCOUNT_COOKIE)?.value ?? "";
  return /^[^\s@]+@[^\s@]+$/.test(v) && v.length <= 254 ? v : "";
}
