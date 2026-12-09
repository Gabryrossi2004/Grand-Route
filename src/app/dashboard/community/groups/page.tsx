import Link from "next/link";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import CreateGroupForm from "@/components/community/CreateGroupForm";
import JoinGroupForm from "@/components/community/JoinGroupForm";
import { getProTexts } from "@/lib/i18n/server";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";

type GroupMembership = {
  role: "owner" | "member";
  community_groups: {
    id: string;
    name: string;
    description: string | null;
    created_at: string;
  } | null;
};

export async function generateMetadata() {
  const { t } = await getProTexts(COMMUNITY_TEXTS);
  return { title: t("myGroups") };
}

export default async function CommunityGroupsPage() {
  const { t } = await getProTexts(COMMUNITY_TEXTS);
  const supabase = await createClient();
  const user = await getCachedUser();

  const { data: memberships } = await supabase
    .from("community_group_members")
    .select("role, community_groups(id, name, description, created_at)")
    .eq("profile_id", user?.id ?? "")
    .order("joined_at", { ascending: false });

  const groups = ((memberships as unknown as GroupMembership[]) || []).filter((m) => m.community_groups);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard/community" className="text-sm font-medium text-gr-primary hover:underline">
          {t("backCommunity")}
        </Link>
        <h1 className="mt-2 text-3xl font-medium tracking-tight text-gr-primary">{t("myGroups")}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {t("myGroupsIntro")}
        </p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <CreateGroupForm />
        <JoinGroupForm />
      </div>

      <div className="flex flex-col gap-3">
        {groups.length === 0 && (
          <p className="rounded-xl border border-dashed border-gr-line bg-white/60 p-6 text-center text-sm text-slate-500">
            {t("noGroups")}
          </p>
        )}
        {groups.map((m) => (
          <Link
            key={m.community_groups!.id}
            href={`/dashboard/community/groups/${m.community_groups!.id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30 transition hover:bg-gr-cream"
          >
            <div>
              <p className="font-semibold text-slate-900">{m.community_groups!.name}</p>
              {m.community_groups!.description && (
                <p className="mt-0.5 text-sm text-slate-500">{m.community_groups!.description}</p>
              )}
            </div>
            {m.role === "owner" && (
              <span className="shrink-0 rounded-full bg-gr-sand px-2.5 py-1 text-xs font-medium text-gr-muted-2">
                {t("manager")}
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
