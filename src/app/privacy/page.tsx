import Link from "next/link";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import LanguageSwitch from "@/components/LanguageSwitch";
import { getProTexts } from "@/lib/i18n/server";
import { PRIVACY_TEXTS } from "./privacy.texts";
import PrivacyEn from "./testo.en";
import PrivacyIt from "./testo.it";

export async function generateMetadata() {
  const { t } = await getProTexts(PRIVACY_TEXTS);
  return { title: `${t("title")} — Grand Route` };
}

export default async function PrivacyPage() {
  const { t, lang } = await getProTexts(PRIVACY_TEXTS);
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      <AuthShell wide>
        <div className="mb-2 flex justify-end">
          <LanguageSwitch pro />
        </div>
        <AuthBrandHeader />
        <h1 className="mb-1 text-xl font-semibold text-slate-900">{t("title")}</h1>
        <p className="mb-6 text-xs text-slate-500">{t("updated")}</p>
        {lang === "en" && <p className="mb-6 rounded-xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-gr-primary">{t("courtesy")}</p>}
        {lang === "en" ? <PrivacyEn /> : <PrivacyIt />}
        <Link href="/" className="mt-8 inline-block text-sm font-medium text-gr-primary hover:underline">
          ← {t("home")}
        </Link>
      </AuthShell>
    </I18nProvider>
  );
}
