import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import OrdersHome from "@/components/orders/OrdersHome";
import InvoiceTable from "@/components/orders/InvoiceTable";
import type { InvoiceListRow } from "@/lib/orders/shared";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("pageTitle") };
}

// Per l'agenzia: ordini ai fornitori della Rete e fatture ricevute, collegati ai viaggi
export default async function DashboardOrders({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { vista } = await searchParams;
  const { t } = await getProTexts(ORDERS_TEXTS);
  const invoices = vista === "fatture";
  let rows: InvoiceListRow[] = [];
  let failed = false;
  if (invoices) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("network_invoices_list", { p_role: "buyer" });
    rows = (data ?? []) as InvoiceListRow[];
    failed = !!error;
  }
  const tab = (href: string, label: string, on: boolean) => (
    <Link href={href} className={`rounded-full px-4 py-2 text-sm font-semibold ${on ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>{label}</Link>
  );
  return (
    <div>
      <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("pageTitle")}</h1>
      <p className="mt-1 max-w-2xl text-sm text-slate-500">
        {t("pageIntro")} {t("pageIntro2")}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {tab("/dashboard/ordini", t("tabOrders"), !invoices)}
        {tab("/dashboard/ordini?vista=fatture", t("tabInvoices"), invoices)}
        <Link href="/rete/lavori" className="ml-auto self-center text-sm font-medium text-gr-primary underline">{t("goToJobs")}</Link>
      </div>
      <div className="mt-6">
        {invoices ? (
          failed ? (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("dbUpdateShort")}</p>
          ) : (
            <InvoiceTable rows={rows} role="buyer" base="/dashboard/ordini/fatture" />
          )
        ) : (
          <OrdersHome role="buyer" base="/dashboard/ordini" invoiceBase="/dashboard/ordini/fatture" />
        )}
      </div>
    </div>
  );
}
