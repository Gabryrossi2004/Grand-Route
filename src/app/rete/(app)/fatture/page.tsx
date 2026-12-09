import Link from "next/link";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import InvoiceTable from "@/components/orders/InvoiceTable";
import type { InvoiceListRow } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_invoices") };
}

export default async function NetworkInvoices({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { vista } = await searchParams;
  const { t } = await getProTexts(PARTNER_TEXTS);
  const role = vista === "ricevute" ? "buyer" : "seller";
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/rete/fatture");
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_invoices_list", { p_role: role });
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>{label}</Link>
  );
  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("t_invoices")}</h1>
      <p className="mt-2 max-w-2xl text-base text-slate-600">{t("invoicesIntro")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tab("/rete/fatture", t("issuedByMe"), role === "seller")}
        {tab("/rete/fatture?vista=ricevute", t("received"), role === "buyer")}
        {tab("/rete/lavori", t("services"), false)}
        <Link href="/rete/fatture/impostazioni" className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-gr-primary underline"><Settings size={15} /> {t("billingSettings")}</Link>
      </div>
      <div className="mt-6">
        {error ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0065")}</p>
        ) : (
          <InvoiceTable rows={(data ?? []) as InvoiceListRow[]} role={role} base="/rete/fatture" />
        )}
      </div>
    </div>
  );
}
