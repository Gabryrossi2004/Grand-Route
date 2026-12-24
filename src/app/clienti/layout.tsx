import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import { getProLang, getProT } from "@/lib/i18n/server";
import { clientAppMetadata } from "@/lib/appIdentity";

export async function generateMetadata() {
  const { t } = await getProT();
  return { ...clientAppMetadata, title: t("portal.title") };
}

// L'accesso dei clienti parla la lingua scelta dal visitatore (o quella del browser): da qui entrano anche i viaggiatori, che hanno l'area in inglese.
export default async function ClientsLayout({ children }: { children: React.ReactNode }) {
  const lang = await getProLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      <div lang={lang}>{children}</div>
    </I18nProvider>
  );
}
