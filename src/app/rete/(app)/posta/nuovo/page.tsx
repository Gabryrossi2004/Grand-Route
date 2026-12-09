import { query, toAgencyMail } from "@/lib/mail/agencyRedirect";
import NewMessagePage from "@/components/mail/NewMessagePage";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_newMessage") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ a?: string; oggetto?: string }> }) {
  const { a, oggetto } = await searchParams;
  await toAgencyMail(`/dashboard/posta/nuovo${query({ a, oggetto })}`);
  return <NewMessagePage base="/rete/posta" a={a} oggetto={oggetto} />;
}
