import HtmlLang from "@/components/HtmlLang";
import { ShieldAlert } from "lucide-react";
import AuthShell from "@/components/AuthShell";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import { signOut } from "@/lib/actions/auth";
import { getProTexts } from "@/lib/i18n/server";
import { getSuspension } from "@/lib/suspension";
import { SUSPENDED_TEXTS } from "./suspended.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(SUSPENDED_TEXTS);
  return { title: t("title") };
}

// Dove finisce chi è stato sospeso dall'amministrazione
export default async function SuspendedPage() {
  const [s, { t, lang }] = await Promise.all([getSuspension(), getProTexts(SUSPENDED_TEXTS)]);
  return (
    <AuthShell>
      <HtmlLang lang={lang} />
      <div className="text-center">
        <AuthBrandHeader />
        <ShieldAlert className="mx-auto mb-3 text-[#b0413e]" size={36} />
        <h1 className="mb-2 text-xl font-semibold text-slate-900">{t("title")}</h1>
        <p className="text-sm text-slate-600">
          {t("text")}
          {s?.reason ? ` ${t("reason", { reason: s.reason })}` : ""}
        </p>
        <p className="mt-3 text-sm text-slate-600">
          {t("write")}{" "}
          <a href="mailto:privacy@grandroute.it" className="font-medium text-gr-primary hover:underline">
            privacy@grandroute.it
          </a>
          .
        </p>
        <form action={signOut} className="mt-6">
          <button type="submit" className="rounded-lg border border-gr-line bg-white px-5 py-2 text-sm font-semibold text-gr-primary hover:bg-gr-cream">
            {t("signOut")}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
