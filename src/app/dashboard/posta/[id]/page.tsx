import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import ThreadPage from "@/components/mail/ThreadPage";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("mailConversation") };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ThreadPage id={id} base="/dashboard/posta" invoiceBase="/dashboard/ordini/fatture" />;
}
