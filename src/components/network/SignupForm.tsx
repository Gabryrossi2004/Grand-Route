"use client";

import { areaHref, CLIENT_LOGIN } from "@/lib/areas";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Briefcase, Building2, Camera, Car, Compass, Hotel, MapPinned, Mountain, Palette, Shapes, Ship, User, Users, Wine } from "lucide-react";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import BusinessFields from "@/components/network/BusinessFields";
import { signup } from "@/app/signup/actions";
import { KIND_GROUPS, KIND_INFO, SELECTABLE_KINDS, isTradeKind, type BusinessKind } from "@/lib/network/kinds";
import { useTexts } from "@/components/I18nProvider";
import { SIGNUP_TEXTS } from "@/components/network/business.texts";
import { KINDS_TEXTS } from "@/lib/network/kinds.texts";
import Bold from "@/lib/i18n/Bold";
import LanguageSwitch from "@/components/LanguageSwitch";

const ICONS = { briefcase: Briefcase, building: Building2, map: MapPinned, compass: Compass, car: Car, hotel: Hotel, mountain: Mountain, shapes: Shapes, ship: Ship, wine: Wine, palette: Palette, camera: Camera };
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

export default function SignupForm({ initialKind, referral, inviteCode, inviteEmail }: { initialKind?: string; referral?: string | null; inviteCode?: string; inviteEmail?: string }) {
  const t = useTexts(SIGNUP_TEXTS);
  const tk = useTexts(KINDS_TEXTS);
  const [state, setState] = useState<Awaited<ReturnType<typeof signup>>>();
  const [pending, start] = useTransition();
  // Invio manuale: con l'azione automatica il modulo si svuota dopo un errore e si perderebbe tutto quello che hai scritto
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => setState(await signup(undefined, fd)));
  };
  const [kind, setKind] = useState<BusinessKind>(SELECTABLE_KINDS.includes(initialKind as BusinessKind) ? (initialKind as BusinessKind) : "agenzia");
  const trade = isTradeKind(kind);
  // Account individuale (si lavora da soli) o aziendale (si possono invitare i colleghi): solo per agenzie, TO e DMC
  const [mode, setMode] = useState<"individuale" | "azienda">("individuale");
  const errors = state?.errors ?? {};

  if (state?.success) {
    return (
      <AuthShell>
        <div className="text-center">
          <AuthBrandHeader />
          <h1 className="mb-2 text-xl font-semibold text-slate-900">{t("checkEmail")}</h1>
          <p className="text-sm text-slate-500">{t("linkSent")}</p>
          {!trade && (
            <p className="mt-3 text-sm text-slate-500">
              {t("afterFirst")}
            </p>
          )}
          <Link href="/professionisti" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("goLogin")}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      <div className="-mb-3 -mt-3 flex justify-end"><LanguageSwitch pro /></div>
      <AuthBrandHeader />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("createAccount")}</h1>
      <p className="mb-6 text-sm text-slate-500">{t("forWho")}</p>
      {referral && (
        <p className="-mt-3 mb-6 rounded-xl border border-gr-accent bg-[#fdf6e6] px-4 py-3 text-sm text-gr-primary">
          <Bold text={t("invited")} />
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="accountMode" value={trade ? mode : "individuale"} />
        {referral && <input type="hidden" name="referral" value={referral} />}
        {inviteCode && <input type="hidden" name="signup_invite" value={inviteCode} />}

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">{t("step1")}</h2>
          <div className="flex flex-col gap-4">
            {KIND_GROUPS.map((g, gi) => (
              <div key={g.title}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gr-muted">{tk(gi === 0 ? "group_sell" : "group_services")}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.kinds.map((k) => {
                    const Icon = ICONS[KIND_INFO[k].icon];
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        aria-pressed={kind === k}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                          kind === k ? "border-gr-primary bg-gr-primary/5 ring-2 ring-gr-primary/20" : "border-gr-line bg-white hover:border-gr-accent-strong"
                        }`}
                      >
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${kind === k ? "bg-gr-primary text-white" : "bg-gr-cream text-gr-primary"}`}>
                          <Icon size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900">{tk(`kind_${k}`)}</span>
                          <span className="block text-xs text-slate-500">{tk(`short_${k}`)}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {trade ? t("tradeNote") : t("supplierNote")}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">{t("step2")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">{t("fullName")}</label>
              <input id="fullName" name="fullName" type="text" required className={input} />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">{t("email")}</label>
              <input id="email" name="email" type="email" required className={`${input} ${inviteEmail ? "bg-slate-50 text-slate-600" : ""}`} defaultValue={inviteEmail} readOnly={!!inviteEmail} />
              {inviteEmail && <p className="mt-1 text-xs text-slate-500">{t("personalInvite")}</p>}
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">{t("password")}</label>
              <input id="password" name="password" type="password" required minLength={8} className={input} />
            </div>
          </div>
          {trade && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-slate-700">{t("howWork")}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { id: "individuale", Icon: User, label: t("individual"), text: t("individualText") },
                    { id: "azienda", Icon: Users, label: t("company"), text: t("companyText") },
                  ] as const
                ).map(({ id, Icon, label, text }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    aria-pressed={mode === id}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                      mode === id ? "border-gr-primary bg-gr-primary/5 ring-2 ring-gr-primary/20" : "border-gr-line bg-white hover:border-gr-accent-strong"
                    }`}
                  >
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mode === id ? "bg-gr-primary text-white" : "bg-gr-cream text-gr-primary"}`}>
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{label}</span>
                      <span className="block text-xs text-slate-500">{text}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">{t("switchLater")}</p>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">{t("step3")}</h2>
          {trade ? (
            <details className="rounded-xl border border-gr-line p-4">
              <summary className="cursor-pointer text-sm font-medium text-gr-primary">
                {t("optionalNow")}
              </summary>
              <div className="mt-5">
                <BusinessFields key={kind} kind={kind} errors={errors} />
              </div>
            </details>
          ) : (
            <BusinessFields key={kind} kind={kind} errors={errors} />
          )}
          {trade && Object.keys(errors).length > 0 && <p className="mt-2 text-sm text-red-600">{t("openDetails")}</p>}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-slate-900">{t("step4")}</h2>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-gr-primary focus:ring-gr-accent" />
            <span>
              {t("acceptPre")}
              <Link href="/termini" target="_blank" className="font-medium text-gr-primary hover:underline">{t("terms")}</Link>{t("and")}
              <Link href="/privacy" target="_blank" className="font-medium text-gr-primary hover:underline">{t("privacy")}</Link>.
            </span>
          </label>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" name="acceptTruth" className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-gr-primary focus:ring-gr-accent" />
            <span>
              {t("truth")}
              {errors.acceptTruth && <span className="ml-1 font-medium text-[#c0392b]">{errors.acceptTruth}</span>}
            </span>
          </label>
          <p className="text-xs text-slate-500">
            {t("freeTrial")}
          </p>
        </section>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? t("creating") : t("register")}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {t("haveAccount")}{" "}
        <Link href="/professionisti" className="font-medium text-gr-primary hover:underline">{t("signIn")}</Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-500">
        {t("areYouClient")}{" "}
        <a href={areaHref("client", CLIENT_LOGIN)} className="font-medium hover:underline">{t("clientArea")}</a>
      </p>
    </AuthShell>
  );
}
