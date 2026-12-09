import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import BillingSettingsForm from "@/components/orders/BillingSettingsForm";
import { DEFAULT_SETTINGS, type BillingSettings } from "@/lib/invoicing/draft";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";
import Bold from "@/lib/i18n/Bold";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_billing") };
}

export default async function BillingSettingsPage() {
  const user = await getNetworkUser();
  const { t } = await getProTexts(PARTNER_TEXTS);
  if (!user) redirect("/professionisti?next=/rete/fatture/impostazioni");
  const supabase = await createClient();
  const [{ data, error }, { data: profile }] = await Promise.all([
    supabase.from("network_billing_settings").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("network_profiles").select("legal_form, business_name, vat_number, country").eq("user_id", user.id).maybeSingle(),
  ]);
  if (error) return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0065")}</p>;
  const p = profile as { legal_form: string | null; business_name: string; vat_number: string; country: string } | null;
  const initial = { ...DEFAULT_SETTINGS, ...((data as Partial<BillingSettings> | null) ?? {}) } as BillingSettings;
  return (
    <div>
      <Link href="/rete/fatture" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"><ArrowLeft size={14} /> {t("t_invoices")}</Link>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("billingSettings")}</h1>
      {p ? (
        <p className="mt-2 text-base text-slate-600"><Bold text={t("invoicedAs", { name: p.business_name, vat: p.vat_number })} /><Link href="/rete/profilo" className="underline">{t("profileLink")}</Link>).</p>
      ) : (
        <p className="mt-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("completeFirst")}<Link href="/rete/profilo" className="font-semibold underline">{t("yourProfile")}</Link>{t("needVat")}</p>
      )}
      {p && p.country !== "IT" && (
        <p className="mt-3 rounded-xl bg-gr-cream px-4 py-3 text-sm text-slate-700">{t("outsideItaly")}</p>
      )}
      <div className="mt-6">
        <BillingSettingsForm initial={initial} legalForm={p?.legal_form ?? null} />
      </div>
    </div>
  );
}
