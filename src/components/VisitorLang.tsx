import type { ReactNode } from "react";
import HtmlLang from "@/components/HtmlLang";
import { I18nProvider } from "@/components/I18nProvider";
import { getLang } from "@/lib/i18n/server";

// Pagine pubbliche aperte da un link (viaggio condiviso, scheda paese, invito di un amico): lingua scelta da chi guarda
// o, senza una scelta, quella del suo browser.
export default async function VisitorLang({ children }: { children: ReactNode }) {
  const lang = await getLang();
  return (
    <I18nProvider lang={lang}>
      <HtmlLang lang={lang} />
      {children}
    </I18nProvider>
  );
}
