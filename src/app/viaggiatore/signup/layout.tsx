import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import { getProLang } from "@/lib/i18n/server";

// La registrazione del viaggiatore parla la lingua scelta dal visitatore (o quella del browser), come la sua area.
export default async function TravelerSignupLayout({ children }: { children: React.ReactNode }) {
  const lang = await getProLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      <div lang={lang}>{children}</div>
    </I18nProvider>
  );
}
