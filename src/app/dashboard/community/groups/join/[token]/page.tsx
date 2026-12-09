import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getProTexts } from "@/lib/i18n/server";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";

export default async function JoinGroupPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const { t } = await getProTexts(COMMUNITY_TEXTS);
  const supabase = await createClient();

  const { data: groupId, error } = await supabase.rpc("redeem_community_invite", { p_token: token });

  if (error || !groupId) {
    return (
      <div className="mx-auto max-w-sm text-center">
        <h1 className="mb-2 text-lg font-semibold text-slate-900">{t("invalidInvite")}</h1>
        <p className="text-sm text-slate-500">
          {t("invalidInviteText")}
        </p>
        <Link href="/dashboard/community/groups" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
          {t("backGroups")}
        </Link>
      </div>
    );
  }

  redirect(`/dashboard/community/groups/${groupId}`);
}
