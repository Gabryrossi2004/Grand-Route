"use client";

import { useState } from "react";
import { completeLogin, leaveVerify } from "./actions";
import { cleanCode } from "@/lib/mfa";
import { verifyAnyDevice } from "@/lib/mfaClient";
import { useTexts } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";

const field =
  "w-full rounded-lg border border-slate-300 px-3 py-3 text-center text-2xl font-semibold tracking-[0.4em] text-slate-900 outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";


// Il codice si controlla dal browser (vedi src/lib/mfaClient.ts). Poi il server finisce l'accesso (completeLogin: profilo,
// inviti, porta giusta) e dice dove andare; «dest» resta come riserva se quel passo non risponde.
export default function VerifyForm({ dest, door, next }: { dest: string; door: string; next: string }) {
  const t = useTexts(AUTH_TEXTS);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const code = cleanCode(new FormData(event.currentTarget).get("code"));
    if (!code) return setError(t("sixDigits"));
    setPending(true);
    setError("");
    const result = await verifyAnyDevice(code);
    if (result.ok) {
      let to = dest;
      try {
        const outcome = await completeLogin(door, next);
        if ("error" in outcome) {
          setError(outcome.error);
          setPending(false);
          return;
        }
        to = outcome.to;
      } catch {
        /* si va comunque alla pagina prevista */
      }
      window.location.assign(to); // ricarico la pagina: il server legge la sessione appena rinnovata
      return;
    }
    setError(t(`v_${result.reason}`));
    setPending(false);
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="code" className="mb-1.5 block text-sm font-medium text-slate-700">{t("codeLabel")}</label>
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
          {pending ? t("checking") : t("confirm")}
        </button>
      </form>
      <form action={leaveVerify} className="mt-5 text-center">
        <input type="hidden" name="door" value={door} />
        <button type="submit" className="text-xs font-medium text-slate-500 underline underline-offset-2 hover:text-gr-primary">
          {t("otherAccount")}
        </button>
      </form>
    </>
  );
}
