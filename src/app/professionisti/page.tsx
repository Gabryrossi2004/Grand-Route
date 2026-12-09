"use client";

import { Suspense, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import { areaHref, CLIENT_LOGIN } from "@/lib/areas";
import { professionalLogin } from "./actions";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useTexts } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";

const field = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Ingresso dei professionisti del turismo: agenzie, tour operator, agenzie locali e fornitori di ogni tipo.
export default function ProfessionalsPage() {
  return (
    <Suspense>
      <ProfessionalsLogin />
    </Suspense>
  );
}

function ProfessionalsLogin() {
  const t = useTexts(AUTH_TEXTS);
  const [state, formAction, pending] = useActionState(professionalLogin, undefined);
  const next = useSearchParams().get("next") ?? "";
  const clientsUrl = areaHref("client", CLIENT_LOGIN);

  return (
    <AuthShell>
      <div className="-mb-3 -mt-3 flex justify-end"><LanguageSwitch pro /></div>
      <AuthBrandHeader area="pro" label={t("proBadge")} />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("signIn")}</h1>
      <p className="mb-6 text-sm text-slate-500">{t("loginIntro")}</p>

      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">{t("email")}</label>
          <input id="email" name="email" type="email" required autoComplete="username" className={field} />
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">{t("password")}</label>
            <Link href="/forgot-password?area=professionisti" className="text-xs font-medium text-gr-primary hover:underline">{t("forgot")}</Link>
          </div>
          <input id="password" name="password" type="password" required autoComplete="current-password" className={field} />
        </div>

        {state?.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
            {state.otherDoor && (
              <>
                {" "}
                <a href={clientsUrl} className="font-semibold underline">{t("goClients")}</a>.
              </>
            )}
          </p>
        )}

        <button type="submit" disabled={pending} className="mt-2 rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60">
          {pending ? t("signingIn") : t("signIn")}
        </button>
      </form>

      <div className="mt-6 rounded-xl bg-gr-paper p-3 text-center text-sm text-slate-600">
        <p className="font-medium text-slate-800">{t("firstTime")}</p>
        <p className="mt-1">
          <Link href="/signup" className="font-semibold text-gr-primary hover:underline">{t("registerAgency")}</Link>
        </p>
        <p className="mt-1">
          <Link href="/signup?tipo=guida" className="font-semibold text-gr-primary hover:underline">{t("registerSupplier")}</Link>
        </p>
      </div>
      <p className="mt-5 text-center text-xs text-slate-500">
        {t("areYouClient")}{" "}
        <a href={clientsUrl} className="font-medium hover:underline">{t("clientArea")}</a>
      </p>
    </AuthShell>
  );
}
