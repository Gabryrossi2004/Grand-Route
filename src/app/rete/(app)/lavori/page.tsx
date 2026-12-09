import Link from "next/link";
import OrdersHome from "@/components/orders/OrdersHome";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_jobs") };
}

// Servizi che svolgo (sono il fornitore) e ordini che faccio (compro da un fornitore)
export default async function NetworkJobs({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { vista } = await searchParams;
  const { t } = await getProTexts(PARTNER_TEXTS);
  const role = vista === "ordini" ? "buyer" : "seller";
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>{label}</Link>
  );
  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{role === "seller" ? t("myServices") : t("myOrders")}</h1>
      <p className="mt-2 max-w-2xl text-base text-slate-600">
        {role === "seller" ? t("servicesIntro") : t("ordersIntro")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {tab("/rete/lavori", t("tabServices"), role === "seller")}
        {tab("/rete/lavori?vista=ordini", t("tabOrders"), role === "buyer")}
        {tab("/rete/fatture", t("tabInvoices"), false)}
      </div>
      <div className="mt-6">
        <OrdersHome role={role} base="/rete/lavori" invoiceBase="/rete/fatture" />
      </div>
    </div>
  );
}
