import { I18nProvider } from "@/components/I18nProvider";
import HtmlLang from "@/components/HtmlLang";
import { getLang } from "@/lib/i18n/server";
import { clientAppMetadata } from "@/lib/appIdentity";

export const metadata = clientAppMetadata;

// Tutte le pagine dell'area clienti (accesso, registrazione, viaggi) parlano
// la lingua scelta dal visitatore.
export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      <div lang={lang}>{children}</div>
    </I18nProvider>
  );
}
