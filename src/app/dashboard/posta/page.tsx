import { getProTexts } from "@/lib/i18n/server";
import { ORDERS_TEXTS } from "@/components/orders/orders.texts";
import MailHome from "@/components/mail/MailHome";

export async function generateMetadata() {
  const { t } = await getProTexts(ORDERS_TEXTS);
  return { title: t("mail") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ cartella?: string; q?: string; pagina?: string }> }) {
  const { cartella, q, pagina } = await searchParams;
  return <MailHome base="/dashboard/posta" cartella={cartella} q={q} pagina={pagina} riconferme />;
}
