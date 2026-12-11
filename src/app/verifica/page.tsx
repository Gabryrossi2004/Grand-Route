import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import { CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";
import { needsSecondStep } from "@/lib/mfa";
import { afterVerifyPath } from "@/lib/verifyDest";
import VerifyForm from "./VerifyForm";
import { I18nProvider } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import { getLang, getProLang } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/texts";

export async function generateMetadata() {
  return { title: makeT(AUTH_TEXTS, await getProLang())("verifyMeta") };
}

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
  // l'area clienti segue la sua lingua, i professionisti quella del gestionale
  const lang = porta === "client" ? await getLang() : await getProLang();
  const t = makeT(AUTH_TEXTS, lang);

  return (
    <I18nProvider lang={lang}>
    <AuthShell>
      <AuthBrandHeader />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("verifyTitle")}</h1>
      <p className="mb-6 text-sm text-slate-500">
        {t("verifyIntro")}
      </p>
      <VerifyForm dest={dest} door={porta} next={next} />
    </AuthShell>
    </I18nProvider>
  );
}
