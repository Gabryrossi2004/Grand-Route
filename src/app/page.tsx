import Image from "next/image";
import Link from "next/link";
import { Briefcase, ClipboardList, Compass, Mail, Map as MapIcon, Sparkles } from "lucide-react";
import { cookies } from "next/headers";
import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import LanguageSwitch from "@/components/LanguageSwitch";
import { areaHosts, areaHref, CLIENT_LOGIN, PRO_LOGIN, type Area } from "@/lib/areas";
import { LANG_COOKIE, LANG_PARAM, normalizeLang } from "@/lib/i18n";
import { getProTexts } from "@/lib/i18n/server";
import { HOME_TEXTS } from "./home.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(HOME_TEXTS);
  return { description: t("description") };
}

// Ingresso del sito: due porte separate. I professionisti del turismo da una parte, i clienti e i viaggiatori dall'altra.
// Quando le due aree diventeranno due siti, ognuno mostrerà direttamente la propria porta (vedi proxy.ts).
export default async function Home() {
  const { t, lang } = await getProTexts(HOME_TEXTS);
  // Il cookie della lingua vale solo per questo sito: chi l'ha scelta qui la porta con sé aprendo gli altri due (proxy.ts la salva là).
  const chosen = areaHosts() ? normalizeLang((await cookies()).get(LANG_COOKIE)?.value) : null;
  const door = (area: Area, path: string) => areaHref(area, path) + (chosen ? `?${LANG_PARAM}=${chosen}` : "");

  return (
    <I18nProvider lang={lang}>
    <HtmlLang lang={lang} />
    <div className="flex min-h-screen flex-col bg-gr-cream">
      <header className="relative flex items-center justify-between gap-2.5 border-b border-gr-line bg-gr-cream px-4 py-5 sm:justify-center">
        <div className="flex items-center gap-2.5">
          <Image src="/grand-route-logo.jpg" alt="Grand Route" width={36} height={36} className="rounded-lg shadow-sm" />
          <h1 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-gr-primary">
            Grand Route
          </h1>
        </div>
        <LanguageSwitch pro className="sm:absolute sm:right-6" />
      </header>

      <main className="grid flex-1 grid-cols-1 bg-gradient-to-b from-gr-sand via-gr-accent to-gr-primary md:grid-cols-2 md:bg-gradient-to-r">
        {/* Professionisti */}
        <section className="flex flex-col items-center justify-center gap-5 px-6 py-14 text-center md:py-20">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gr-primary text-gr-line shadow-sm">
            <Briefcase size={24} />
          </span>
          <div>
            <h2 className="text-2xl font-semibold text-gr-primary">{t("proTitle")}</h2>
            <p className="mx-auto mt-2 max-w-xs text-balance text-sm text-[#3d3424]">
              {t("proText")}
            </p>
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <a
              href={door("pro", PRO_LOGIN)}
              className="rounded-lg bg-gr-primary px-7 py-3 text-sm font-semibold text-gr-cream shadow-sm transition hover:bg-gr-primary-dark hover:shadow-md"
            >
              {t("signIn")}
            </a>
            <a href={door("pro", "/signup")} className="text-sm font-medium text-gr-primary hover:underline">
              {t("proFirst")}
            </a>
          </div>
        </section>

        {/* Clienti e viaggiatori */}
        <section className="flex flex-col items-center justify-center gap-5 px-6 py-14 text-center md:py-20">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gr-cream text-gr-primary shadow-sm">
            <Compass size={24} />
          </span>
          <div>
            <h2 className="text-2xl font-semibold text-gr-cream">{t("travelerTitle")}</h2>
            <p className="mx-auto mt-2 max-w-xs text-balance text-sm text-[#f2e9d8]">
              {t("travelerText")}
            </p>
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <a
              href={door("client", CLIENT_LOGIN)}
              className="rounded-lg bg-gr-cream px-7 py-3 text-sm font-semibold text-gr-primary shadow-sm transition hover:bg-white hover:shadow-md"
            >
              {t("signIn")}
            </a>
            <a href={door("client", CLIENT_LOGIN)} className="text-sm font-medium text-gr-cream hover:underline">
              {t("travelerFirst")}
            </a>
          </div>
        </section>
      </main>

      {/* Cosa fa il sito, anche per chi non ha un account: Google lo chiede per approvare il collegamento a Gmail (docs/GMAIL.md) */}
      <section aria-labelledby="cosa-fai" className="border-t border-gr-line bg-gr-cream px-6 py-10">
        <h2 id="cosa-fai" className="text-center font-[family-name:var(--font-display)] text-xl font-semibold text-gr-primary">{t("whatTitle")}</h2>
        <ul className="mx-auto mt-6 grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {([[MapIcon, "tripsTitle", "tripsText"], [ClipboardList, "workTitle", "workText"], [Sparkles, "zefiroTitle", "zefiroText"], [Mail, "mailTitle", "mailText"]] as const).map(([Icon, title, text]) => (
            <li key={title}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-gr-primary"><Icon size={16} className="shrink-0 text-gr-accent-strong" aria-hidden /> {t(title)}</h3>
              <p className="mt-1.5 text-sm text-slate-700">{t(text)}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-gr-line bg-gr-cream px-4 py-4 text-xs font-medium text-gr-muted">
        <span className="flex items-center gap-2"><Sparkles size={13} className="text-gr-accent" aria-hidden /> {t("footer")}</span>
        <Link href="/privacy" className="text-gr-primary hover:underline">{t("privacy")}</Link>
        <Link href="/termini" className="text-gr-primary hover:underline">{t("terms")}</Link>
      </footer>
    </div>
    </I18nProvider>
  );
}
