import Link from "next/link";
import { Mail } from "lucide-react";
import { cleanReferralCode } from "@/lib/referral";
import { INVITE_MESSAGES, checkSignupInvite, cleanInviteCode, signupInviteOnly } from "@/lib/signupInvite";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import SignupForm from "@/components/network/SignupForm";

export const metadata = { title: "Registrazione" };

// Registrazione dei professionisti del turismo. «?tipo=guida» apre la pagina già sul tipo giusto.
// Nella fase di prova (migrazione 0086) si entra solo con un link personale: «?codice=…», valido per una sola email.
export default async function SignupPage({ searchParams }: { searchParams: Promise<{ tipo?: string; invito?: string; codice?: string }> }) {
  const { tipo, invito, codice } = await searchParams;
  const referral = cleanReferralCode(invito);
  if (!(await signupInviteOnly())) return <SignupForm initialKind={tipo} referral={referral} />;

  const code = cleanInviteCode(codice);
  const check = code ? await checkSignupInvite(code) : null;
  if (!code || !check || check.state !== "ok" || !check.email) {
    return (
      <AuthShell>
        <div className="text-center">
          <AuthBrandHeader />
          <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gr-cream text-gr-primary"><Mail size={22} aria-hidden /></span>
          <h1 className="mb-2 text-xl font-semibold text-slate-900">Registrazione su invito</h1>
          <p className="text-sm text-slate-600">
            {code && check ? INVITE_MESSAGES[check.state] ?? INVITE_MESSAGES.non_trovato : "In questa fase Grand Route è aperto solo a chi ha ricevuto un invito personale."}
          </p>
          {!code && <p className="mt-3 text-sm text-slate-500">Se hai ricevuto un link, aprilo dal messaggio che ti è arrivato. Se vuoi provare Grand Route, scrivici: ti mandiamo un invito.</p>}
          <Link href="/professionisti" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
            Hai già un account? Accedi
          </Link>
        </div>
      </AuthShell>
    );
  }
  return <SignupForm initialKind={tipo} referral={referral} inviteCode={code} inviteEmail={check.email} />;
}
