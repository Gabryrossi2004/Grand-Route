"use client";

import { areaHref, PRO_LOGIN } from "@/lib/areas";
import { useActionState } from "react";
import Link from "next/link";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import { travelerSignup } from "../actions";
import ResendConfirm from "@/components/ResendConfirm";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useTexts } from "@/components/I18nProvider";
import { TRAVELER_SIGNUP_TEXTS } from "./signup.texts";

const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

export default function TravelerSignupPage() {
  const t = useTexts(TRAVELER_SIGNUP_TEXTS);
  const [state, formAction, pending] = useActionState(travelerSignup, undefined);

  if (state?.success) {
    return (
      <AuthShell>
        <div className="text-center">
          <AuthBrandHeader />
          <h1 className="mb-2 text-xl font-semibold text-slate-900">{t("checkEmail")}</h1>
          <p className="text-sm text-slate-500">{t("checkEmailText")}</p>
          <ResendConfirm email={state.email ?? ""} />
          <Link href="/clienti" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("goLogin")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <AuthBrandHeader />
      <div className="mb-3 flex justify-end"><LanguageSwitch pro /></div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("title")}</h1>
      <p className="mb-6 text-sm text-slate-500">
        {t("intro")}
      </p>
      <form action={formAction} className="flex flex-col gap-4">
        <div>
          <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">
            {t("fullName")}
          </label>
          <input key={`n-${state?.fullName ?? ""}`} id="fullName" name="fullName" type="text" required defaultValue={state?.fullName ?? ""} className={field} />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
            {t("email")}
          </label>
          <input key={`e-${state?.email ?? ""}`} id="email" name="email" type="email" required defaultValue={state?.email ?? ""} className={field} />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
            {t("password")}
          </label>
          <input id="password" name="password" type="password" required minLength={8} className={field} />
        </div>
        <label className="flex items-start gap-2 text-xs text-slate-500">
          <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-gr-primary focus:ring-gr-accent" />
          <span>
            {t("accept1")}{" "}
            <Link href="/termini" target="_blank" className="font-medium text-gr-primary hover:underline">
              {t("terms")}
            </Link>{" "}
            {t("accept2")}
            <Link href="/privacy" target="_blank" className="font-medium text-gr-primary hover:underline">
              {t("privacy")}
            </Link>
          </span>
        </label>
        {state?.error && (
          <p className="text-sm text-red-600">
            {state.error}
            {state.emailTaken && (
              <>
                {" "}
                <Link href="/forgot-password?area=clienti" className="font-semibold underline">{t("forgot")}</Link>
              </>
            )}
          </p>
        )}
        <button type="submit" disabled={pending} className="mt-2 rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60">
          {pending ? t("signingUp") : t("signUp")}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        {t("haveAccount")}{" "}
        <Link href="/clienti" className="font-medium text-gr-primary hover:underline">
          {t("login")}
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-500">
        {t("invitedByAgency")}{" "}
        <Link href="/client/signup" className="font-medium text-slate-500 hover:underline">
          {t("clientArea")}
        </Link>
        {" · "}
        <a href={areaHref("pro", PRO_LOGIN)} className="font-medium text-slate-500 hover:underline">
          {t("imPro")}
        </a>
      </p>
    </AuthShell>
  );
}
