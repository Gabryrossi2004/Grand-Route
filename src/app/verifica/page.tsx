import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import { CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";
import { needsSecondStep } from "@/lib/mfa";
import { afterVerifyPath } from "@/lib/verifyDest";
import VerifyForm from "./VerifyForm";

export const metadata = { title: "Verifica in due passaggi" };

// Secondo passaggio dell'accesso: il codice dell'app di autenticazione. Vale per tutte le aree.
export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string; porta?: string }> }) {
  const { next = "", porta = "" } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect(porta === "client" ? CLIENT_LOGIN : PRO_LOGIN);

  const { data: sess } = await supabase.auth.getSession();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(sess.session?.access_token);
  // niente da verificare (non ha attivato il secondo passaggio, o l'ha già superato): si va avanti
  const dest = await afterVerifyPath(next, porta);
  if (!needsSecondStep(aal)) redirect(dest);

  return (
    <AuthShell>
      <AuthBrandHeader />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Verifica in due passaggi</h1>
      <p className="mb-6 text-sm text-slate-500">
        Apri l&apos;app di autenticazione sul telefono (Google Authenticator, Microsoft Authenticator, 1Password…) e scrivi il codice di Grand Route.
      </p>
      <VerifyForm dest={dest} door={porta} />
    </AuthShell>
  );
}
