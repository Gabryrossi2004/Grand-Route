"use client";

import { useState } from "react";
import { leaveVerify } from "./actions";
import { cleanCode } from "@/lib/mfa";
import { verifyAnyDevice } from "@/lib/mfaClient";

const field =
  "w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-2xl font-semibold tracking-[0.4em] text-slate-900 outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

const MESSAGES = {
  wrong: "Codice non corretto. Controlla che sia quello attuale (cambia ogni 30 secondi) e che l'ora del telefono sia automatica.",
  rate: "Troppi tentativi. Aspetta qualche minuto e riprova.",
  none: "Non trovo un dispositivo registrato per questo account. Esci e riprova.",
  error: "Non sono riuscito a controllare il codice (la connessione è cambiata mentre lo verificavo). Riprova.",
} as const;

// Il codice si controlla dal browser (vedi src/lib/mfaClient.ts); «dest» è la pagina dove andare dopo.
export default function VerifyForm({ dest, door }: { dest: string; door: string }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const code = cleanCode(new FormData(event.currentTarget).get("code"));
    if (!code) return setError("Scrivi le 6 cifre che vedi nell'app.");
    setPending(true);
    setError("");
    const result = await verifyAnyDevice(code);
    if (result.ok) {
      window.location.assign(dest); // ricarico la pagina: il server legge la sessione appena rinnovata
      return;
    }
    setError(MESSAGES[result.reason]);
    setPending(false);
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-slate-700">Codice a 6 cifre</label>
          <input
            id="code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            required
            autoFocus
            placeholder="000000"
            className={field}
          />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? "Controllo…" : "Conferma"}
        </button>
      </form>
      <form action={leaveVerify} className="mt-5 text-center">
        <input type="hidden" name="door" value={door} />
        <button type="submit" className="text-xs font-medium text-slate-500 underline underline-offset-2 hover:text-gr-primary">
          Esci e usa un altro account
        </button>
      </form>
    </>
  );
}
