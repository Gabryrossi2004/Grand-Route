import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { getProLang } from "@/lib/i18n/server";
import { getAvatarStyle, isDesktopOn } from "@/lib/assistant";
import { isTradeKind } from "@/lib/network/kinds";
import { paletteVars, parsePaletteChoice } from "@/lib/palettes";
import { desktopAlerts, siteVersion } from "@/lib/zefiroDesktop";
import { I18nProvider } from "@/components/I18nProvider";
import HtmlLang from "@/components/HtmlLang";
import { ZefiroStyleProvider } from "@/components/ZefiroStyle";
import DesktopZefiro from "@/components/desktop/DesktopZefiro";

export const metadata: Metadata = { title: "Zefiro", robots: { index: false, follow: false } };

// La pagina che il programma per Windows (cartella desktop/) mostra in una finestra trasparente, sempre in primo piano:
// solo Zefiro e il suo riquadro, senza menu. Le pagine del gestionale si aprono nel browser di chi lo usa.
export default async function Page() {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/zefiro-desktop");
  const [supabase, team, lang, clientOnly] = await Promise.all([createClient(), getTeamContext(), getProLang(), getIsClientOnly()]);
  const companyId = team?.companyId ?? user.id;
  const { data } = await supabase.from("profiles").select("ai_preferences, business_kind, is_traveler, suspended_at").eq("id", companyId).maybeSingle();
  const profile = data as { ai_preferences: Record<string, string> | null; business_kind: string | null; is_traveler: boolean | null; suspended_at: string | null } | null;
  // è per le agenzie e i tour operator: gli altri account hanno le loro pagine
  const forAgency = !!profile && !clientOnly && !profile.is_traveler && !profile.suspended_at && (!!team?.isMember || isTradeKind(profile.business_kind));
  const on = forAgency && isDesktopOn(profile.ai_preferences);

  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      {/* lo sfondo è quello del computer */}
      <style>{"html,body{background:transparent!important;overflow:hidden}"}</style>
      <ZefiroStyleProvider mode={getAvatarStyle(profile?.ai_preferences)}>
        <div data-ui="agency" style={(paletteVars(parsePaletteChoice(profile?.ai_preferences)).vars ?? undefined) as React.CSSProperties | undefined}>
          <DesktopZefiro
            state={on ? "on" : forAgency ? "off" : "other"}
            isTitolare={team?.isTitolare ?? true}
            userId={user.id}
            version={siteVersion()}
            initialAlerts={on ? await desktopAlerts(supabase, companyId, user.id) : []}
          />
        </div>
      </ZefiroStyleProvider>
    </I18nProvider>
  );
}
