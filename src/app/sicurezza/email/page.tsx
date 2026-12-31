import Link from "next/link";
import HtmlLang from "@/components/HtmlLang";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import { I18nProvider } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import { getProLang } from "@/lib/i18n/server";
import { makeT } from "@/lib/i18n/texts";
import LinkOutcome from "./LinkOutcome";

export async function generateMetadata() {
  return { title: makeT(AUTH_TEXTS, await getProLang())("e_title"), robots: { index: false }, referrer: "no-referrer" as const };
}

// Dove portano i link delle email «cambio indirizzo». Si apre anche da un altro dispositivo, senza essere entrati.
export default async function EmailLinkPage() {
  const lang = await getProLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      <AuthShell>
        <div className="text-center">
          <AuthBrandHeader />
          <LinkOutcome />
          <Link href="/sicurezza" className="inline-block rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark">
            {makeT(AUTH_TEXTS, lang)("el_open")}
          </Link>
        </div>
      </AuthShell>
    </I18nProvider>
  );
}
