import Link from "next/link";
import { Mail } from "lucide-react";
import { cleanReferralCode } from "@/lib/referral";
import { checkSignupInvite, cleanInviteCode, signupInviteOnly } from "@/lib/signupInvite";
import { getProTexts } from "@/lib/i18n/server";
import { AUTH_TEXTS } from "@/components/auth.texts";
import LanguageSwitch from "@/components/LanguageSwitch";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import SignupForm from "@/components/network/SignupForm";

export async function generateMetadata() {
  const { t } = await getProTexts(AUTH_TEXTS);
  return { title: t("signupMeta") };
}

const INVITE_STATES = ["non_trovato", "revocato", "usato", "scaduto", "email_diversa"] as const;

// Registrazione dei professionisti del turismo. «?tipo=guida» apre la pagina già sul tipo giusto.
// Nella fase di prova (migrazione 0086) si entra solo con un link personale: «?codice=…», valido per una sola email.
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ tipo?: string; invito?: string; codice?: string }> }) {
  const { tipo, invito, codice } = await searchParams;
  const { t } = await getProTexts(AUTH_TEXTS);
  const referral = cleanReferralCode(invito);
  if (!(await signupInviteOnly())) return <SignupForm initialKind={tipo} referral={referral} />;

  const code = cleanInviteCode(codice);
  const check = code ? await checkSignupInvite(code) : null;
  if (!code || !check || check.state !== "ok" || !check.email) {
    return (
      <AuthShell>
        <div className="-mb-3 -mt-3 flex justify-end"><LanguageSwitch pro /></div>
        <div className="text-center">
          <AuthBrandHeader />
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gr-cream text-gr-primary"><Mail size={22} aria-hidden /></span>
          <h1 className="mb-2 text-xl font-semibold text-slate-900">{t("inviteTitle")}</h1>
          <p className="text-sm text-slate-600">
            {code && check ? t(`inv_${(INVITE_STATES as readonly string[]).includes(check.state) ? (check.state as (typeof INVITE_STATES)[number]) : "non_trovato"}`) : t("inviteOnly")}
          </p>
          {!code && <p className="mt-3 text-sm text-slate-500">{t("inviteHint")}</p>}
          <Link href="/professionisti" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("haveAccount")}
          </Link>
        </div>
      </AuthShell>
    );
  }
  return <SignupForm initialKind={tipo} referral={referral} inviteCode={code} inviteEmail={check.email} />;
}
