"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { joinTeamAsCurrentUser, joinTeamSignup, type JoinState } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { TEAM_INVITE_TEXTS } from "@/components/teamInvite.texts";

const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Registrazione del collaboratore: l'email è quella dell'invito, si sceglie solo nome e password
export function JoinSignupForm({ token, email }: { token: string; email: string }) {
  const t = useTexts(TEAM_INVITE_TEXTS);
  const [state, action, pending] = useActionState<JoinState, FormData>(joinTeamSignup.bind(null, token), undefined);
  if (state?.checkEmail) {
    return (
      <div className="rounded-xl border border-gr-accent bg-[#fdf6e6] px-4 py-3 text-sm text-gr-primary">
        <p className="font-semibold">{t("checkEmail")}</p>
        <p className="mt-1">
          {t("sentA", { email })}{" "}
          <Link href="/professionisti" className="font-medium underline">
            {t("sentLink")}
          </Link>{" "}
          {t("sentB")}
        </p>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">{t("email")}</label>
        <input value={email} readOnly className={`${input} bg-slate-50 text-slate-600`} />
      </div>
      <div>
        <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">{t("fullName")}</label>
        <input id="fullName" name="fullName" required autoComplete="name" className={input} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">{t("choosePassword")}</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
      </div>
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300" />
        <span>
          {t("acceptA")}{" "}
          <Link href="/termini" target="_blank" className="font-medium text-gr-primary hover:underline">{t("terms")}</Link> {t("and")}{" "}
          <Link href="/privacy" target="_blank" className="font-medium text-gr-primary hover:underline">{t("privacy")}</Link>.
        </span>
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60"
      >
        {pending ? t("wait") : t("join")}
      </button>
    </form>
  );
}

// Già collegato: un tocco per entrare
export function JoinAsCurrentUser({ token }: { token: string }) {
  const t = useTexts(TEAM_INVITE_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await joinTeamAsCurrentUser(token);
            if (res?.error) setError(res.error);
          })
        }
        className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60"
      >
        {pending ? t("wait") : t("join")}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
