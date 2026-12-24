import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import { getProLang, getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getProTexts(AUTH_TEXTS);
  return { title: t("loginMeta") };
}

// Accesso dei professionisti: nella lingua del gestionale (cookie, altrimenti la lingua del browser)
export default async function ProfessionalsLayout({ children }: { children: React.ReactNode }) {
  const lang = await getProLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      {children}
    </I18nProvider>
  );
}
