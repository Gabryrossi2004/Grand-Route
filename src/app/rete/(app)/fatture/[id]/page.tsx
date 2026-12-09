import InvoicePage from "@/components/orders/InvoicePage";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_invoice") };
}

export default async function NetworkInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { t } = await getProTexts(PARTNER_TEXTS);
  return <InvoicePage id={id} backHref="/rete/fatture" backLabel={t("t_invoices")} />;
}
