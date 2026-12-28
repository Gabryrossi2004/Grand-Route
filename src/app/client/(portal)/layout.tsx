import Link from "next/link";
import HeaderAutoHide from "@/components/HeaderAutoHide";
import { clientSignOut } from "./actions";
import { ClientSignOutForm, RegisterServiceWorker } from "@/components/ClientOfflineSupport";
import LanguageSwitch from "@/components/LanguageSwitch";
import { Gift, Globe2, IdCard, Luggage, UserRound } from "lucide-react";
import MobileTabBar from "@/components/MobileTabBar";
import { CLIENT_TEXTS } from "@/app/client/client.texts";
import { getT, getTexts } from "@/lib/i18n/server";
import { redirectIfSuspended } from "@/lib/suspension";

export default async function ClientPortalLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getT();
  const { t: tc } = await getTexts(CLIENT_TEXTS);
  await redirectIfSuspended();

  return (
    <div
      data-ui="client"
      className="relative min-h-screen bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end"
    >
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden print:hidden">
        <div className="absolute -top-32 left-[-8%] h-96 w-96 rounded-full bg-gr-primary/10 blur-3xl" />
        <div className="absolute bottom-[-15%] right-[-8%] h-96 w-96 rounded-full bg-gr-accent/20 blur-3xl" />
      </div>
      <HeaderAutoHide className="bg-gr-cream/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center lg:max-w-4xl justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-4 sm:py-4">
          <Link href="/client" className="flex shrink-0 items-center gap-2 whitespace-nowrap text-gr-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-gr-accent" />
            <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-wide sm:text-xl">
              {t("portal.title")}
            </span>
          </Link>
          <ClientSignOutForm
            action={clientSignOut}
            label={t("common.logout")}
            className="rounded-full border border-gr-line bg-white px-3 py-1.5 text-[13px] font-medium text-gr-muted transition hover:text-gr-primary lg:hidden"
          />
          <nav className="hidden shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-gr-line bg-white p-1 text-sm lg:flex">
            <Link
              href="/client"
              className="rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted-2 transition hover:bg-gr-cream hover:text-gr-primary"
            >
              {t("portal.nav.trips")}
            </Link>
            <Link
              href="/client/mappamondo"
              className="rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted-2 transition hover:bg-gr-cream hover:text-gr-primary"
            >
              {tc("navGlobe")}
            </Link>
            <Link
              href="/client/documenti"
              className="rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted-2 transition hover:bg-gr-cream hover:text-gr-primary"
            >
              {t("portal.nav.data")}
            </Link>
            <Link
              href="/client/vantaggi"
              aria-label={tc("navBenefits")}
              className="flex items-center gap-1 rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted-2 transition hover:bg-gr-cream hover:text-gr-primary"
            >
              <Gift size={15} className="text-gr-accent-strong" />
              <span className="hidden sm:inline">{tc("navBenefits")}</span>
            </Link>
            <Link
              href="/client/account"
              className="rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted-2 transition hover:bg-gr-cream hover:text-gr-primary"
            >
              {t("portal.nav.account")}
            </Link>
            <ClientSignOutForm
              action={clientSignOut}
              label={t("common.logout")}
              className="rounded-full px-2.5 py-1.5 font-medium sm:px-3.5 text-gr-muted transition hover:bg-gr-cream hover:text-gr-primary"
            />
          </nav>
        </div>
      </HeaderAutoHide>
      <RegisterServiceWorker />
      <MobileTabBar
        hideFrom="lg"
        items={[
          { href: "/client", label: t("portal.nav.trips"), icon: <Luggage size={19} />, exact: true, also: ["/client/trips", "/client/diario"] },
          { href: "/client/mappamondo", label: tc("navGlobe"), icon: <Globe2 size={19} /> },
          { href: "/client/documenti", label: t("portal.nav.data"), icon: <IdCard size={19} /> },
          { href: "/client/vantaggi", label: tc("navBenefits"), icon: <Gift size={19} /> },
          { href: "/client/account", label: t("portal.nav.account"), icon: <UserRound size={19} /> },
        ]}
      />
      {/* «relative»: la pagina sta sopra le sfumature dello sfondo, altrimenti colorano i riquadri bianchi */}
      <main className="relative mx-auto print:static max-w-3xl px-4 pb-28 pt-4 lg:pb-12 print:max-w-none print:p-0">
        <div className="mb-3 flex justify-end print:hidden">
          <LanguageSwitch />
        </div>
        {children}
        <p className="mt-10 text-center text-xs text-slate-400 print:hidden">
          <Link href="/sicurezza" className="underline underline-offset-2 hover:text-gr-primary">{tc("security")}</Link>
        </p>
      </main>
    </div>
  );
}
