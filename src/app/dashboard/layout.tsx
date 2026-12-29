import { Suspense } from "react";
import Link from "next/link";
import { I18nProvider } from "@/components/I18nProvider";
import HtmlLang from "@/components/HtmlLang";
import { getProLang } from "@/lib/i18n/server";
import { redirect } from "next/navigation";
import { createClient, getCachedUser, getIsClientOnly } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import type { Profile } from "@/lib/types";
import HeaderAutoHide from "@/components/HeaderAutoHide";
import FontPreference from "@/components/FontPreference";
import DashboardNav from "@/components/DashboardNav";
import AgencyLogo from "@/components/AgencyLogo";
import { parseLogoShape } from "@/lib/logoShape";
import ZefiroFloating from "@/components/ZefiroFloating";
import { getAvatarStyle, isAvatarVisible } from "@/lib/assistant";
import { ZefiroStyleProvider } from "@/components/ZefiroStyle";
import { isTradeKind } from "@/lib/network/kinds";
import { adoptSignupDraft } from "@/lib/network/server";
import { getTeamContext } from "@/lib/team";
import { repliesToRead } from "@/lib/reconfirm/unread";
import GuidedTour from "@/components/tour/GuidedTour";
import { tourStartsAutomatically } from "@/lib/tour";
import { hiddenModuleHrefs } from "@/lib/modules";
import { paletteVars, parsePaletteChoice } from "@/lib/palettes";
import PaletteVars from "@/components/PaletteVars";
import { parsePersonalLayout } from "@/lib/personalLayout";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const user = await getCachedUser();
  const team = await getTeamContext();
  // I collaboratori invitati vedono il profilo dell'agenzia (logo, nome, colori, Zefiro); le preferenze di
  // lettura (dimensione e tipo di carattere) restano personali.
  const isMember = team?.isMember ?? false;

  let profile: Profile | null = null;
  type OwnPrefs = Partial<Pick<Profile, "ui_font_size" | "ui_font_family" | "ai_preferences">> & { suspended_at?: string | null; is_traveler?: boolean };
  let own: OwnPrefs | null = null;
  let unreadMessages = 0;
  let isAdmin = false;
  let ordersTodo = 0;
  let mailUnread = 0;
  let helpUnseen = 0;
  let helpWaiting = 0;
  let tourAuto = false;
  let tourName: string | undefined;
  if (user) {
    const [{ data }, { data: ownData }, { count }, { data: adminFlag }, { data: todo }, { data: mailCount }, { data: tourRow }, { data: helpCounts }, supplierReplies] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", team?.companyId ?? user.id).single(),
      isMember
        ? supabase.from("profiles").select("ui_font_size, ui_font_family, ai_preferences, suspended_at, is_traveler").eq("id", user.id).maybeSingle()
        : Promise.resolve({ data: null }),
      // Messaggi dei clienti non ancora letti (0 se la chat non è ancora attiva). Il filtro sui viaggi dell'agenzia
      // fa leggere al database solo i suoi messaggi: senza, controllava quelli di tutte le agenzie, a ogni pagina.
      supabase
        .from("trip_messages")
        .select("id, trips!inner(owner_id)", { count: "exact", head: true })
        .eq("trips.owner_id", team?.companyId ?? user.id)
        .eq("author_role", "client")
        .is("read_at", null)
        .neq("author_id", user.id),
      supabase.rpc("is_platform_admin"),
      // Ordini, variazioni e fatture dei fornitori da guardare (0 se la migrazione 0065 non c'è ancora).
      // (per i colleghi del team: quelli dell'agenzia)
      supabase.rpc("network_todo_counts"),
      // Posta non letta (0 se la migrazione 0067 non c'è ancora)
      supabase.rpc("mail_unread_count"),
      // Giro guidato di Zefiro: parte da solo per chi si è registrato da poco e non l'ha ancora visto
      supabase.from("profiles").select("created_at, onboarding_seen, full_name").eq("id", user.id).maybeSingle(),
      // Domande a Zefiro: risposte del team non lette; per il team, domande in attesa (0 senza la migrazione 0081)
      supabase.rpc("help_counts"),
      // Risposte dei fornitori alle riconferme da leggere: stanno nella Posta insieme alle altre
      repliesToRead(supabase, team?.companyId ?? user.id),
    ]);
    const hc = helpCounts as { unseen?: number; waiting?: number } | null;
    helpUnseen = Number(hc?.unseen ?? 0) || 0;
    helpWaiting = Number(hc?.waiting ?? 0) || 0;
    const me = tourRow as { created_at?: string; onboarding_seen?: boolean; full_name?: string | null } | null;
    tourAuto = !isMember && tourStartsAutomatically(me?.created_at, me?.onboarding_seen);
    tourName = String(me?.full_name ?? "").trim().split(" ")[0] || undefined;
    own = (ownData as OwnPrefs | null) ?? null;
    mailUnread = (typeof mailCount === "number" ? mailCount : 0) + supplierReplies;
    isAdmin = adminFlag === true;
    ordersTodo = Number((todo as { buyer?: number } | null)?.buyer ?? 0) || 0;
    profile = data;
    unreadMessages = count ?? 0;
  }
  // Account sospeso dall'amministrazione (anche l'agenzia di cui si fa parte)
  if ((profile as { suspended_at?: string | null } | null)?.suspended_at || own?.suspended_at) redirect("/sospeso");
  // I clienti di un'agenzia hanno la loro area (il gestionale è solo per i professionisti)
  if (await getIsClientOnly()) redirect("/client");
  // I viaggiatori privati hanno la loro area
  if ((profile as { is_traveler?: boolean } | null)?.is_traveler || own?.is_traveler) redirect("/viaggiatore");
  // I fornitori (guide, autisti, strutture...) usano solo la sezione Partner: entrano dalla loro Home
  // (non i collaboratori di un team: la rete Partner per loro non è ancora aperta)
  if (!isMember && !isTradeKind((profile as { business_kind?: string | null } | null)?.business_kind)) redirect("/rete/home");
  // Chi si è registrato con i dati dell'attività li trova già nel profilo della Rete
  if (!isMember) await adoptSignupDraft();

  const brandColor = profile?.brand_color || "#233c5e";
  // Funzioni spente dall'agenzia (Impostazioni → Funzioni del gestionale): via dal menu e dal giro guidato
  const moduleHrefs = hiddenModuleHrefs(profile?.ai_preferences);
  // Colori scelti dall'agenzia (Impostazioni → Colori dell'agenzia); null = quelli di sempre
  const palette = paletteVars(parsePaletteChoice(profile?.ai_preferences)).vars;
  // Scelte personali (vista compatta, ordine del menu): dal proprio profilo, come il carattere
  const personal = parsePersonalLayout(isMember ? own?.ai_preferences : profile?.ai_preferences);

  // Lingua del gestionale (scelta personale; l'inglese si accende quando la traduzione è completa)
  const lang = await getProLang();

  return (
    <I18nProvider lang={lang}>
    <HtmlLang lang={lang} />
    <ZefiroStyleProvider mode={getAvatarStyle(profile?.ai_preferences)}>
    <div
      data-ui="agency"
      data-density={personal.density === "compatta" ? "compatta" : undefined}
      style={(palette ?? undefined) as React.CSSProperties | undefined}
      className="relative min-h-screen bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end"
    >
      <PaletteVars vars={palette} />
      <FontPreference
        fontSize={(isMember ? own?.ui_font_size : profile?.ui_font_size) ?? "normale"}
        fontFamily={(isMember ? own?.ui_font_family : profile?.ui_font_family) ?? "predefinito"}
      />
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden print:hidden">
        <div className="absolute -top-32 right-[-8%] h-96 w-96 rounded-full bg-gr-accent/20 blur-3xl" />
      </div>
      <HeaderAutoHide className="border-b border-gr-line bg-gr-cream/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 text-gr-primary">
            {profile?.logo_url ? (
              <AgencyLogo src={profile.logo_url} shape={parseLogoShape(profile.logo_shape)} size={44} />
            ) : (
              // senza logo: le iniziali dell'agenzia nel suo colore (finché non carica il logo)
              <span
                style={{ backgroundColor: brandColor }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold uppercase tracking-wide text-white"
                aria-hidden
              >
                {initialsOf(profile?.agency_name || profile?.full_name || "GR")}
              </span>
            )}
            <span className="min-w-0 truncate font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide sm:text-xl">
              {profile?.agency_name || (lang === "en" ? "My travel dashboard" : "Il mio gestionale viaggi")}
            </span>
          </Link>
          <DashboardNav
            signOut={signOut}
            unreadMessages={unreadMessages}
            ordersTodo={ordersTodo}
            mailUnread={mailUnread}
            helpUnseen={helpUnseen}
            helpWaiting={helpWaiting}
            isAdmin={isAdmin}
            team={{ isMember, isTitolare: team?.isTitolare ?? true, accountMode: team?.accountMode ?? "individuale" }}
            hiddenModuleHrefs={moduleHrefs}
            menuOrder={personal.menu}
          />
        </div>
      </HeaderAutoHide>
      {/* «relative»: la pagina sta sopra le sfumature dello sfondo, altrimenti colorano i riquadri bianchi */}
      <main className="relative mx-auto print:static max-w-7xl px-3 py-10 sm:px-6">{children}</main>
      {isAvatarVisible(profile?.ai_preferences) && <ZefiroFloating />}
      {user && (
        <Suspense fallback={null}>
          <GuidedTour auto={tourAuto} name={tourName} userId={user.id} titolareAzienda={Boolean(team?.isTitolare && team?.accountMode === "azienda")} hiddenRoutes={moduleHrefs} />
        </Suspense>
      )}
    </div>
    </ZefiroStyleProvider>
    </I18nProvider>
  );
}

// Iniziali per il segnaposto del logo: «Viaggi del Sole» → «VS»
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w.length > 2 || /^[A-Z]/.test(w));
  const picked = (words.length ? words : name.trim().split(/\s+/)).slice(0, 2);
  return picked.map((w) => w[0]).join("") || "GR";
}
