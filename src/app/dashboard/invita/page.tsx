import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import InviteView from "@/components/InviteView";
import SectionTabs from "@/components/SectionTabs";
import { TABS_TEXTS } from "@/components/sectionTabs.texts";
import { INVITE_TEXTS } from "@/components/InviteView.texts";
import { getProTexts } from "@/lib/i18n/server";
import { buildInviteLink } from "@/lib/inviteLink";
import type { ReferralOverview } from "@/lib/referral";

export async function generateMetadata() {
  const { t } = await getProTexts(INVITE_TEXTS);
  return { title: t("metaTitle") };
}

export default async function InvitePage() {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/dashboard/invita");
  const supabase = await createClient();
  const { data } = await supabase.rpc("referral_overview");
  const overview = (data as ReferralOverview | null) ?? null;
  const { t: tt } = await getProTexts(TABS_TEXTS);
  return (
    <>
      <SectionTabs label={tt("discountLabel")} current="/dashboard/invita" tabs={[{ href: "/dashboard/sconto", label: tt("discount") }, { href: "/dashboard/invita", label: tt("invite") }]} />
      <InviteView data={overview} link={await buildInviteLink(overview?.code)} backHref="/dashboard" />
    </>
  );
}
