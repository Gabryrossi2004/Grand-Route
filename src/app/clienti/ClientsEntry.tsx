"use client";

import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Briefcase, Compass } from "lucide-react";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useI18n } from "@/components/I18nProvider";
import { areaHref, PRO_LOGIN } from "@/lib/areas";
import { clientsLogin, notMyAccount } from "./actions";
import ResendConfirm from "@/components/ResendConfirm";

const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Ingresso dei clienti: chi viaggia con un'agenzia e chi organizza il viaggio da solo, con un solo accesso.
// Chi si è già registrato o è già entrato da questo dispositivo (knownEmail) vede solo «Accedi», con l'email già scritta.
export default function ClientsEntry({ knownEmail }: { knownEmail: string }) {
  return (
    <Suspense>
      <ClientsLogin knownEmail={knownEmail} />
    </Suspense>
  );
}

function ClientsLogin({ knownEmail }: { knownEmail: string }) {
  const [state, formAction, pending] = useActionState(clientsLogin, undefined);
  const next = useSearchParams().get("next") ?? "";
  const { t } = useI18n();
  const proUrl = areaHref("pro", PRO_LOGIN);
  const [showSignup, setShowSignup] = useState(!knownEmail);
  const startEmail = state?.email ?? knownEmail;

  return (
    <AuthShell>
      <AuthBrandHeader area="client" label={t("auth.travellersLabel")} />
      <div className="mb-3 flex justify-end"><LanguageSwitch pro /></div>
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("auth.clientArea")}</h1>
      <p className="mb-5 text-sm text-slate-500">{knownEmail && !showSignup ? t("auth.welcomeBackLogin") : t("auth.clientEntryIntro")}</p>

      {/* Prima la registrazione (chi arriva qui la prima volta), sotto l'accesso per chi ha già un account */}
      {showSignup && (
      <section aria-labelledby="signup-title" className="mb-7">
        <h2 id="signup-title" className="mb-2 text-base font-semibold text-gr-primary">{t("auth.register")}</h2>
        <div className="space-y-2">
          <Link href="/client/signup" className="flex items-start gap-3 rounded-xl border border-gr-line p-3 text-left transition hover:border-gr-accent-strong hover:bg-gr-cream">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gr-primary text-gr-cream"><Briefcase size={16} /></span>
            <span>
              <span className="block text-sm font-semibold text-gr-primary">{t("auth.optAgency")}</span>
              <span className="block text-xs text-slate-500">{t("auth.optAgencyHint")}</span>
            </span>
          </Link>
          <Link href="/viaggiatore/signup" className="flex items-start gap-3 rounded-xl border border-gr-line p-3 text-left transition hover:border-gr-accent-strong hover:bg-gr-cream">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gr-accent text-gr-primary"><Compass size={16} /></span>
            <span>
              <span className="block text-sm font-semibold text-gr-primary">{t("auth.optSolo")}</span>
              <span className="block text-xs text-slate-500">{t("auth.optSoloHint")}</span>
            </span>
          </Link>
        </div>
      </section>
      )}

      <section aria-labelledby="login-title" className={showSignup ? "border-t border-gr-line pt-5" : ""}>
        <h2 id="login-title" className={`${showSignup ? "mb-1" : "mb-3"} text-base font-semibold text-gr-primary`}>{t("auth.loginButton")}</h2>
        {showSignup && <p className="mb-4 text-sm text-slate-500">{t("auth.haveAccountLogin")}</p>}

        <form action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="next" value={next} />
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">{t("auth.email")}</label>
            <input key={startEmail} id="email" name="email" type="email" required autoComplete="username" defaultValue={startEmail} className={field} />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">{t("auth.password")}</label>
              <Link href="/forgot-password?area=clienti" className="text-xs font-medium text-gr-primary hover:underline">{t("auth.forgot")}</Link>
            </div>
            <input id="password" name="password" type="password" required autoComplete="current-password" className={field} />
          </div>

          {state?.error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
              {state.otherDoor && (
                <>
                  {" "}
                  <a href={proUrl} className="font-semibold underline">{t("auth.proLogin")}</a>
                </>
              )}
            </p>
          )}
          {state?.wrongCredentials && (
            <p className="-mt-2 text-sm text-slate-600">
              {t("auth.firstTimeCreate")}{" "}
              <Link href={`/client/signup?email=${encodeURIComponent(state.email ?? "")}`} className="font-semibold text-gr-primary underline">
                {t("auth.createAccountCta")}
              </Link>
            </p>
          )}
          {state?.unconfirmedEmail && <ResendConfirm email={state.unconfirmedEmail} />}

          <button type="submit" disabled={pending} className="mt-2 rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60">
            {pending ? t("auth.loggingIn") : t("auth.loginButton")}
          </button>
        </form>

        {!showSignup && (
          <p className="mt-5 text-center text-sm text-slate-600">
            {t("auth.notYou")}{" "}
            <button
              type="button"
              onClick={() => {
                setShowSignup(true);
                void notMyAccount();
              }}
              className="font-semibold text-gr-primary underline"
            >
              {t("auth.createAccountCta")}
            </button>
          </p>
        )}
      </section>
      <p className="mt-5 text-center text-xs text-slate-500">
        {t("auth.proQ")}{" "}
        <a href={proUrl} className="font-medium hover:underline">{t("auth.proLogin")}</a>
      </p>
    </AuthShell>
  );
}
