"use client";

import { createClient } from "@/lib/supabase/client";

// Controlla un codice dell'app dal browser. Supabase lega la «sfida» all'indirizzo di rete da cui parte e la rifiuta se la
// conferma arriva da un altro: dal browser dell'utente l'indirizzo è uno solo (da un server di Vercel potrebbe cambiare).
// Se comunque capita (rete che passa da Wi-Fi a dati, IPv4/IPv6), si riprova da capo.

export type VerifyResult = { ok: true } | { ok: false; reason: "wrong" | "rate" | "none" | "error" };

type AuthLikeError = { message?: string; code?: string } | null | undefined;
const isMismatch = (e: AuthLikeError) => e?.code === "mfa_ip_address_mismatch" || /ip address/i.test(e?.message ?? "");
const isRate = (e: AuthLikeError) => /rate|too many|limit/i.test(`${e?.code ?? ""} ${e?.message ?? ""}`);

export async function verifyFactor(factorId: string, code: string): Promise<VerifyResult> {
  const supabase = createClient();
  let last: AuthLikeError;
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
    if (challengeError || !challenge) {
      if (isRate(challengeError)) return { ok: false, reason: "rate" };
      last = challengeError;
      continue;
    }
    const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code });
    if (!error) return { ok: true };
    if (isMismatch(error)) {
      last = error;
      continue;
    }
    if (isRate(error)) return { ok: false, reason: "rate" };
    return { ok: false, reason: "wrong" };
  }
  return { ok: false, reason: last ? "error" : "wrong" };
}

// Prova il codice con ciascun dispositivo registrato (il codice vale solo per il suo)
export async function verifyAnyDevice(code: string): Promise<VerifyResult> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error || !data?.totp?.length) return { ok: false, reason: "none" };
  let worst: VerifyResult = { ok: false, reason: "wrong" };
  for (const factor of data.totp) {
    const r = await verifyFactor(factor.id, code);
    if (r.ok) return r;
    if (r.reason === "rate" || r.reason === "error") worst = r;
  }
  return worst;
}
