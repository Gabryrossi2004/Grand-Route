import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import NewMessagePage from "@/components/mail/NewMessagePage";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("mailNew") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string; oggetto?: string }> }) {
  const { a, oggetto } = await searchParams;
  return <NewMessagePage base="/dashboard/posta" a={a} oggetto={oggetto} />;
}
