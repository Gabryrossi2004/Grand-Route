import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import InvoicePage from "@/components/orders/InvoicePage";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("supplierInvoice") };
}

export default async function DashboardInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getProTexts(ORDERS_TEXTS);
  return <InvoicePage id={id} backHref="/dashboard/ordini?vista=fatture" backLabel={t("supplierInvoices")} />;
}
