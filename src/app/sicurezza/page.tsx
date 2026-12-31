import HtmlLang from "@/components/HtmlLang";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";
import { MFA_PATH, needsSecondStep } from "@/lib/mfa";
import { isTradeKind } from "@/lib/network/kinds";
import MfaManager from "./MfaManager";
import DeleteAccount from "./DeleteAccount";
import LoginEmail from "./LoginEmail";
import { getMyAccountDeletion } from "@/lib/actions/account";
import { I18nProvider } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import { getLang, getProLang } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/texts";
import Bold from "@/lib/i18n/Bold";

export async function generateMetadata() {
  return { title: makeT(AUTH_TEXTS, await getProLang())("secMeta") };
}

// Sicurezza dell'account: verifica in due passaggi con un'app di autenticazione. Uguale per tutte le aree.
export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ obbligatoria?: string; next?: string }> }) {
  const { obbligatoria, next = "" } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) redirect(PRO_LOGIN + "?next=/sicurezza");
  const meta = (claims.user_metadata ?? {}) as { account_kind?: string; business_kind?: string };
  const isPro = meta.account_kind !== "traveler" && Boolean(meta.business_kind);
  // professionisti e viaggiatori nella lingua che hanno scelto, i clienti in quella della loro area
  const lang = isPro || meta.account_kind === "traveler" ? await getProLang() : await getLang();
  const t = makeT(AUTH_TEXTS, lang);

  const { data: sess } = await supabase.auth.getSession();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(sess.session?.access_token);
  if (needsSecondStep(aal)) redirect(`${MFA_PATH}?porta=${isPro ? "pro" : "client"}&next=${encodeURIComponent("/sicurezza")}`);

  // l'utente si chiede a Supabase: l'email nel token può essere ancora quella di prima di un cambio
  const [{ data: factors }, { data: fresh }, { data: profile }] = await Promise.all([
    supabase.auth.mfa.listFactors(),
    supabase.auth.getUser(),
    supabase.from("profiles").select("is_professional, is_traveler").eq("id", claims.sub).maybeSingle(),
  ]);
  // gli account più vecchi non hanno il tipo di attività nell'account, ma nel profilo sono professionisti
  const worksHere = isPro || Boolean(profile?.is_professional && !profile.is_traveler);
  const email = fresh.user?.email ?? "";
  const list = (factors?.totp ?? []).map((f) => ({ id: f.id, name: f.friendly_name ?? t("device"), createdAt: f.created_at }));

  // dove tornare
  const home = meta.account_kind === "traveler" ? "/viaggiatore" : isPro ? (isTradeKind(meta.business_kind) ? "/dashboard" : "/rete/home") : worksHere ? "/dashboard" : "/client";
  const signInUrl = worksHere ? PRO_LOGIN : CLIENT_LOGIN;
  const deletion = await getMyAccountDeletion();

  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
    <div className="relative min-h-screen overflow-hidden bg-gr-cream px-4 py-8">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 right-[-8%] h-96 w-96 rounded-full bg-gr-accent/20 blur-3xl" />
        <div className="absolute bottom-[-15%] left-[-8%] h-96 w-96 rounded-full bg-gr-primary/10 blur-3xl" />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-lg">
        <Link href={home} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} aria-hidden /> {t("back")}
        </Link>
        <div className="overflow-hidden rounded-2xl border border-gr-line bg-white shadow-lg shadow-gr-line/40">
          <div className="h-1.5 bg-gradient-to-r from-gr-accent via-gr-accent-pale to-gr-accent" />
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gr-muted">{t("secKicker")}</p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-medium text-gr-primary">{t("verifyTitle")}</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t("secIntro")}
            </p>
            {obbligatoria && list.length === 0 && (
              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                <Bold text={t("secForced")} />
              </p>
            )}
            <MfaManager initial={list} home={home} signInUrl={signInUrl} forced={Boolean(obbligatoria)} next={next} />
          </div>
        </div>
        {email && !obbligatoria && (
          <section id="email" className="mt-6 scroll-mt-6 rounded-2xl border border-gr-line bg-white p-6 shadow-sm sm:p-8" aria-labelledby="email-titolo">
            <h2 id="email-titolo" className="mb-4 font-[family-name:var(--font-display)] text-xl font-medium text-gr-primary">{t("e_title")}</h2>
            <LoginEmail key={email} email={email} waiting={fresh.user?.new_email || null} stale={claims.email !== email} isPro={worksHere} />
          </section>
        )}
        {deletion && (
          <section id="elimina" className="mt-6 scroll-mt-6 rounded-2xl border border-gr-line bg-white p-6 shadow-sm sm:p-8" aria-labelledby="elimina-titolo">
            <h2 id="elimina-titolo" className="font-[family-name:var(--font-display)] text-xl font-medium text-gr-primary">{t("deleteTitle")}</h2>
            <p className="mb-4 mt-1 text-sm text-slate-600">{t("deleteIntro")}</p>
            <DeleteAccount initial={deletion} exitUrl={signInUrl} />
          </section>
        )}
      </div>
    </div>
    </I18nProvider>
  );
}
