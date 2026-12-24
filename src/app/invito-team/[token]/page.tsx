import HtmlLang from "@/components/HtmlLang";
import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { ACCEPT_MESSAGES } from "@/lib/teamInvite";
import { isTeamRole, roleLabel } from "@/lib/teamRoles";
import { I18nProvider } from "@/components/I18nProvider";
import { TEAM_INVITE_TEXTS } from "@/components/teamInvite.texts";
import { getProTexts } from "@/lib/i18n/server";
import { errIn } from "@/lib/i18n/serverErrors";
import Bold from "@/lib/i18n/Bold";
import { JoinAsCurrentUser, JoinSignupForm } from "./JoinTeamForms";

export async function generateMetadata() {
  const { t } = await getProTexts(TEAM_INVITE_TEXTS);
  return { title: t("meta") };
}

type InviteInfo = { agency: string; email: string; role: string; state: string } | null;

// Pagina del link d'invito: chi è stato invitato crea qui il suo account (o entra con quello che ha)
export default async function TeamInvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ esito?: string }> }) {
  const { token } = await params;
  const { esito } = await searchParams;
  const { t, lang } = await getProTexts(TEAM_INVITE_TEXTS);
  const msg = (key: string) => errIn(ACCEPT_MESSAGES[key], lang);
  const supabase = await createClient();
  const [{ data }, user] = await Promise.all([supabase.rpc("team_invite_info", { p_token: token }), getCachedUser()]);
  const info = (data as InviteInfo) ?? null;
  const role = info && isTeamRole(info.role) ? roleLabel(info.role, lang) : null;

  const message = (text: string) => (
    <p className="rounded-xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-gr-muted-2">{text}</p>
  );

  let body: React.ReactNode;
  if (esito && ACCEPT_MESSAGES[esito]) {
    body = message(msg(esito));
  } else if (!info) {
    body = message(msg("non_trovato"));
  } else if (info.state !== "valido") {
    body = message(msg(info.state === "usato" ? "usato" : info.state === "scaduto" ? "scaduto" : "revocato"));
  } else if (user) {
    const sameEmail = (user.email ?? "").toLowerCase() === info.email.toLowerCase();
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-slate-600">
          <Bold text={t("signedInAs", { email: user.email ?? "" })} />
        </p>
        {sameEmail ? <JoinAsCurrentUser token={token} /> : message(msg("email"))}
        <form action={signOut}>
          <button type="submit" className="text-xs font-medium text-gr-primary hover:underline">
            {t("notYou")}
          </button>
        </form>
      </div>
    );
  } else {
    body = <JoinSignupForm token={token} email={info.email} />;
  }

  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
    <AuthShell>
      <AuthBrandHeader />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">{info ? t("invites", { agency: info.agency }) : t("title")}</h1>
      {info && role && (
        <p className="mb-5 text-sm text-slate-500">
          <Bold text={t("role", { role })} />
        </p>
      )}
      {body}
      <p className="mt-6 text-center text-sm text-slate-500">
        {t("haveAccount")}{" "}
        <Link href="/professionisti" className="font-medium text-gr-primary hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </AuthShell>
    </I18nProvider>
  );
}
