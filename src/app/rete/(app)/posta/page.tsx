import { query, toAgencyMail } from "@/lib/mail/agencyRedirect";
import MailHome from "@/components/mail/MailHome";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_mail") };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ cartella?: string; q?: string; pagina?: string }> }) {
  const { cartella, q, pagina } = await searchParams;
  await toAgencyMail(`/dashboard/posta${query({ cartella, q, pagina })}`);
  return <MailHome base="/rete/posta" cartella={cartella} q={q} pagina={pagina} />;
}
