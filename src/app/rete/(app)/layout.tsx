import Link from "next/link";
import { I18nProvider } from "@/components/I18nProvider";
import HtmlLang from "@/components/HtmlLang";
import { getProLang } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/texts";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";
import { redirect } from "next/navigation";
import { Briefcase, CalendarDays, Home, Inbox, LayoutGrid, Mail, Search, UserRound } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import HeaderAutoHide from "@/components/HeaderAutoHide";
import MobileTabBar from "@/components/MobileTabBar";
import PartnerNav from "@/components/network/PartnerNav";
import { adoptSignupDraft } from "@/lib/network/server";
import { isTradeKind } from "@/lib/network/kinds";
import { redirectIfSuspended } from "@/lib/suspension";
import { getTeamContext } from "@/lib/team";

export const metadata = { title: "Partner" };

// Sezione Partner (la rete dei professionisti del turismo): elenco, posta, richieste, servizi e profilo.
// Vi entrano agenzie, tour operator e fornitori (guide, autisti, strutture...). Viaggiatori e clienti no.
export default async function NetworkLayout({ children }: { children: React.ReactNode }) {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/rete");
  await redirectIfSuspended();
  const supabase = await createClient();
  const companyId = (await getTeamContext())?.companyId ?? user.id;
  // tipo di attività: quello dell'agenzia (per i colleghi del team)
  const { data: profile } = await supabase.from("profiles").select("is_traveler, is_professional, business_kind").eq("id", companyId).maybeSingle();
  const p = profile as { is_traveler?: boolean; is_professional?: boolean; business_kind?: string | null } | null;
  if (p?.is_traveler) redirect("/viaggiatore");
  if (p && p.is_professional === false) redirect("/client");

  await adoptSignupDraft();
  const [{ data: unread }, { data: collabPending }, { data: mailCount }, { data: todo }] = await Promise.all([
    supabase.rpc("network_unread_count"),
    supabase.rpc("network_collab_pending_count"),
    supabase.rpc("mail_unread_count"),
    // ordini e variazioni da gestire (0 se la migrazione 0065 non c'è ancora)
    supabase.rpc("network_todo_counts"),
  ]);
  const t = (todo as { seller?: number; buyer?: number } | null) ?? {};
  const jobsCount = (Number(t.seller) || 0) + (Number(t.buyer) || 0);
  const mailUnread = typeof mailCount === "number" ? mailCount : 0;
  const unreadCount = (typeof unread === "number" ? unread : 0) + (typeof collabPending === "number" ? collabPending : 0);
  const trade = isTradeKind(p?.business_kind);

  // Lingua del gestionale (scelta personale; l'inglese si accende quando la traduzione è completa)
  const lang = await getProLang();
  const tx = makeT(PARTNER_TEXTS, lang);

  return (
    <I18nProvider lang={lang}>
    <HtmlLang lang={lang} />
    <div data-ui="client" className="relative min-h-screen bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden print:hidden">
        <div className="absolute -top-32 left-[-8%] h-96 w-96 rounded-full bg-gr-primary/10 blur-3xl" />
        <div className="absolute bottom-[-15%] right-[-8%] h-96 w-96 rounded-full bg-gr-accent/20 blur-3xl" />
      </div>
      <HeaderAutoHide className="bg-gr-cream/80 backdrop-blur print:hidden">
        <div className={`mx-auto flex items-center justify-between gap-2 px-3 py-3 sm:px-4 sm:py-4 ${trade ? "max-w-5xl" : "max-w-6xl"}`}>
          <Link href={trade ? "/rete" : "/rete/home"} className="flex shrink-0 items-center gap-2 text-gr-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-gr-accent" />
            <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-wide sm:text-xl">{tx("brand")}</span>
          </Link>
          <form action={signOut} className="lg:hidden">
            <button type="submit" className="rounded-full border border-gr-line bg-white px-3 py-1.5 text-[13px] font-medium text-gr-muted">
              {tx("logout")}
            </button>
          </form>
          <PartnerNav
            showFrom="lg"
            items={
              trade
                ? [
                    // agenzie e tour operator: la Posta sta nel gestionale, in Messaggi
                    { href: "/rete", label: tx("nav_find") },
                    { href: "/rete/messaggi", label: tx("nav_requests"), badge: unreadCount },
                    { href: "/rete/lavori", label: tx("nav_services"), badge: jobsCount, also: ["/rete/fatture"] },
                    { href: "/rete/profilo", label: tx("nav_myProfile") },
                    { href: "/dashboard", label: tx("nav_backoffice") },
                  ]
                : [
                    // fornitori (guide, autisti, strutture…): la loro Home e l'Agenda prima di tutto
                    { href: "/rete/home", label: tx("nav_home") },
                    { href: "/rete/agenda", label: tx("nav_agenda") },
                    { href: "/rete/posta", label: tx("nav_mail"), badge: mailUnread },
                    { href: "/rete/lavori", label: tx("nav_services"), badge: jobsCount, also: ["/rete/fatture"] },
                    { href: "/rete/statistiche", label: tx("nav_stats") },
                    { href: "/rete/messaggi", label: tx("nav_requests"), badge: unreadCount },
                    { href: "/rete", label: tx("nav_find") },
                    { href: "/rete/profilo", label: tx("nav_profile") },
                  ]
            }
          >
            <form action={signOut}>
              <button type="submit" className="rounded-full px-3 py-1.5 font-medium text-gr-muted transition hover:bg-gr-cream hover:text-gr-primary">{tx("logout")}</button>
            </form>
          </PartnerNav>
        </div>
      </HeaderAutoHide>
      <MobileTabBar
        hideFrom="lg"
        items={
          trade
            ? [
                // agenzie e tour operator: dal telefono si torna al gestionale da qui (sul computer c'è il link in alto)
                { href: "/dashboard", label: tx("nav_backoffice"), icon: <LayoutGrid size={19} />, exact: true, also: [] },
                { href: "/rete", label: tx("nav_find"), icon: <Search size={19} />, exact: true, also: [] },
                { href: "/rete/messaggi", label: tx("nav_requests"), icon: <Inbox size={19} />, badge: unreadCount },
                { href: "/rete/lavori", label: tx("nav_services"), icon: <Briefcase size={19} />, badge: jobsCount, also: ["/rete/fatture"] },
                { href: "/rete/profilo", label: tx("nav_profile"), icon: <UserRound size={19} /> },
              ]
            : [
                // sul telefono le richieste di contatto e «Trova» sono nella Home
                { href: "/rete/home", label: tx("nav_home"), icon: <Home size={19} />, badge: unreadCount },
                { href: "/rete/agenda", label: tx("nav_agenda"), icon: <CalendarDays size={19} /> },
                { href: "/rete/posta", label: tx("nav_mail"), icon: <Mail size={19} />, badge: mailUnread },
                { href: "/rete/lavori", label: tx("nav_services"), icon: <Briefcase size={19} />, badge: jobsCount, also: ["/rete/fatture"] },
                { href: "/rete/profilo", label: tx("nav_profile"), icon: <UserRound size={19} /> },
              ]
        }
      />
      {/* «relative»: la pagina sta sopra le sfumature dello sfondo, altrimenti colorano i riquadri bianchi */}
      <main className={`relative mx-auto print:static px-4 pb-28 pt-4 print:max-w-none print:px-0 print:pb-0 print:pt-0 max-w-4xl lg:pb-12`}>{children}</main>
    </div>
    </I18nProvider>
  );
}
