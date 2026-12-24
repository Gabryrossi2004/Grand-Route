import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import { getProLang } from "@/lib/i18n/server";

// Registrazione dei professionisti: nella lingua del gestionale (cookie, altrimenti la lingua del browser)
export default async function SignupLayout({ children }: { children: React.ReactNode }) {
  const lang = await getProLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      {children}
    </I18nProvider>
  );
}
