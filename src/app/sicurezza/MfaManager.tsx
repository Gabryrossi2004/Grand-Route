"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, ShieldCheck, ShieldOff, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cleanCode } from "@/lib/mfa";
import { verifyFactor } from "@/lib/mfaClient";

type Factor = { id: string; name: string; createdAt: string };
type Setup = { factorId: string; qr: string; secret: string };

const MAX_DEVICES = 2;
const date = (iso: string) => new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Rome" });

// Attiva, aggiunge o toglie i dispositivi del secondo passaggio. Il QR si genera nel browser: il segreto non passa dal nostro server.
export default function MfaManager({ initial, home, forced }: { initial: Factor[]; home: string; signInUrl: string; forced: boolean }) {
  const router = useRouter();
  const [factors, setFactors] = useState<Factor[]>(initial);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const friendly = (message: string) => {
    if (/disabled|not enabled|not allowed/i.test(message)) return "La verifica in due passaggi non è ancora attivata sul servizio. Scrivici a privacy@grandroute.it e la attiviamo.";
    if (/aal2|assurance/i.test(message)) return "Per fare questa modifica devi prima inserire il codice dell'app: esci e rientra.";
    if (/rate|too many|limit/i.test(message)) return "Troppi tentativi. Aspetta qualche minuto e riprova.";
    return "Qualcosa non ha funzionato. Riprova tra un attimo.";
  };

  async function start() {
    setBusy(true);
    setError("");
    setDone("");
    const supabase = createClient();
    try {
      // tentativi lasciati a metà: si tolgono
      const { data: all } = await supabase.auth.mfa.listFactors();
      for (const f of all?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      const { data, error: e } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        issuer: "Grand Route",
        friendlyName: `Dispositivo ${factors.length + 1} · ${Date.now().toString(36).slice(-4)}`,
      });
      if (e || !data) throw new Error(e?.message ?? "enroll");
      setSetup({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
      setCode("");
    } catch (e) {
      setError(friendly(e instanceof Error ? e.message : ""));
    }
    setBusy(false);
  }

  async function confirm(ev: React.FormEvent) {
    ev.preventDefault();
    if (!setup) return;
    const clean = cleanCode(code);
    if (!clean) return setError("Scrivi le 6 cifre che vedi nell'app.");
    setBusy(true);
    setError("");
    const result = await verifyFactor(setup.factorId, clean);
    setBusy(false);
    if (!result.ok) {
      return setError(result.reason === "rate" ? friendly("rate limit") : result.reason === "error" ? "Non sono riuscito a controllare il codice (la connessione è cambiata). Riprova." : "Codice non corretto: controlla quello attuale nell'app (cambia ogni 30 secondi).");
    }
    const supabase = createClient();
    const { data: list } = await supabase.auth.mfa.listFactors();
    setFactors((list?.totp ?? []).map((f) => ({ id: f.id, name: f.friendly_name ?? "Dispositivo", createdAt: f.created_at })));
    setSetup(null);
    setCode("");
    setDone("Fatto! Da ora, dopo la password ti chiederemo il codice dell'app.");
    // obbligatoria: ora si può entrare (ricarico la pagina così il server legge la sessione rinnovata)
    if (forced) {
      window.location.assign(home);
      return;
    }
    router.refresh();
  }

  async function cancel() {
    if (setup) await createClient().auth.mfa.unenroll({ factorId: setup.factorId }).catch(() => {});
    setSetup(null);
    setError("");
  }

  async function remove(f: Factor) {
    const last = factors.length === 1;
    if (!window.confirm(last ? "Togliere questo dispositivo? Senza altri dispositivi l'accesso tornerà a richiedere solo la password." : "Togliere questo dispositivo?")) return;
    setBusy(true);
    setError("");
    setDone("");
    const { error: e } = await createClient().auth.mfa.unenroll({ factorId: f.id });
    setBusy(false);
    if (e) return setError(friendly(e.message));
    setFactors((list) => list.filter((x) => x.id !== f.id));
    setDone("Dispositivo tolto.");
    router.refresh();
  }

  const active = factors.length > 0;

  return (
    <div className="mt-6">
      <div className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${active ? "bg-emerald-50 text-emerald-900" : "bg-gr-cream text-gr-muted-2"}`}>
        {active ? <ShieldCheck size={20} className="shrink-0" aria-hidden /> : <ShieldOff size={20} className="shrink-0" aria-hidden />}
        <span>
          <strong>{active ? "Attiva" : "Non attiva"}</strong>
          {active ? " · il tuo account chiede il codice dell'app a ogni accesso." : " · oggi per entrare basta la password."}
        </span>
      </div>

      {factors.length > 0 && (
        <ul className="mt-4 divide-y divide-gr-sand-2 overflow-hidden rounded-xl border border-gr-line">
          {factors.map((f, i) => (
            <li key={f.id} className="flex items-center gap-3 px-4 py-3 text-sm">
              <Smartphone size={18} className="shrink-0 text-gr-primary" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-slate-800">Dispositivo {i + 1}</span>
                <span className="block text-xs text-slate-500">Aggiunto il {date(f.createdAt)}</span>
              </span>
              <button type="button" disabled={busy} onClick={() => remove(f)} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-[#b0413e] transition hover:bg-red-50 disabled:opacity-50">
                Togli
              </button>
            </li>
          ))}
        </ul>
      )}

      {setup ? (
        <form onSubmit={confirm} className="mt-5 rounded-xl border border-gr-line p-4">
          <ol className="space-y-3 text-sm text-slate-700">
            <li>
              <strong>1.</strong> Apri un&apos;app di autenticazione (Google Authenticator, Microsoft Authenticator, 1Password, Authy) e scegli «Aggiungi account».
            </li>
            <li>
              <strong>2.</strong> Inquadra questo codice:
              <span className="mt-2 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={setup.qr} alt="Codice QR per l'app di autenticazione" width={176} height={176} className="rounded-lg border border-gr-line bg-white p-1.5" />
              </span>
              <span className="mt-2 block text-xs text-slate-500">
                Se sei sul telefono e non puoi inquadrarlo, scegli «Inserisci una chiave» e scrivi:
              </span>
              <code className="mt-1 block break-all rounded-lg bg-gr-cream px-3 py-2 text-center text-[13px] font-semibold tracking-wider text-gr-primary select-all">{setup.secret}</code>
            </li>
            <li>
              <strong>3.</strong> Scrivi qui il codice di 6 cifre che compare nell&apos;app:
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                placeholder="000000"
                aria-label="Codice a 6 cifre"
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-center text-xl font-semibold tracking-[0.4em] outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
              />
            </li>
          </ol>
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60">
              {busy && <Loader2 size={15} className="animate-spin" aria-hidden />} Attiva
            </button>
            <button type="button" onClick={cancel} disabled={busy} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-gr-cream">
              Annulla
            </button>
          </div>
        </form>
      ) : (
        <>
          {factors.length < MAX_DEVICES && (
            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60"
            >
              {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <ShieldCheck size={15} aria-hidden />}
              {active ? "Aggiungi un secondo dispositivo" : "Attiva la verifica in due passaggi"}
            </button>
          )}
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          {done && (
            <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" role="status">
              <Check size={15} className="shrink-0" aria-hidden /> {done}
            </p>
          )}
        </>
      )}

      <div className="mt-6 rounded-xl bg-gr-cream px-4 py-3 text-[13px] leading-relaxed text-gr-muted-2">
        <strong className="text-gr-primary">Se perdi il telefono.</strong> Consigliamo di registrare <strong>due dispositivi</strong> (per esempio telefono e tablet): con uno qualunque dei due si entra. Se non hai più nessun dispositivo, scrivici a privacy@grandroute.it: dopo aver verificato che sei tu, togliamo il secondo passaggio dal tuo account.
      </div>
    </div>
  );
}
