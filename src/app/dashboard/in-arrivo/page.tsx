import TeamComingSoon from "@/components/TeamComingSoon";
import { getProTexts } from "@/lib/i18n/server";
import { MODULES_TEXTS } from "@/lib/modules.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(MODULES_TEXTS);
  return { title: t("comingTitle") };
}

// Dove arriva un collaboratore che apre la rete Partner (per ora solo del fondatore)
export default function ComingSoonPage() {
  return <TeamComingSoon />;
}
