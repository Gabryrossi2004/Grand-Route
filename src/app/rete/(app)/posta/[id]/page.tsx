import { toAgencyMail } from "@/lib/mail/agencyRedirect";
import ThreadPage from "@/components/mail/ThreadPage";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_conversation") };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await toAgencyMail(`/dashboard/posta/${encodeURIComponent(id)}`);
  return <ThreadPage id={id} base="/rete/posta" invoiceBase="/rete/fatture" />;
}
