import Link from "next/link";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { loadCommunityFeed } from "@/lib/community";
import { createPost } from "@/app/dashboard/community/actions";
import { deleteGroup, joinOpenGroup, leaveGroup, removeMember } from "@/app/dashboard/community/groups/actions";
import { dismissReport } from "@/app/dashboard/community/actions";
import { Lock } from "lucide-react";
import PostComposer from "@/components/community/PostComposer";
import PostCard from "@/components/community/PostCard";
import InvitePanel from "@/components/community/InvitePanel";
import ConfirmDeleteButton from "@/components/community/ConfirmDeleteButton";
import { COMMUNITY_CATEGORIES, type CommunityGroup, type CommunityGroupInvite } from "@/lib/types";
import { getProTexts } from "@/lib/i18n/server";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";
import { proNames } from "@/lib/clientTrips";

type MemberRow = {
  role: "owner" | "member";
  profile_id: string;
  community_profile_directory: { id: string; full_name: string | null; agency_name: string | null; logo_url: string | null } | null;
};

type ReportRow = { id: string; reporter_id: string; post_id: string | null; comment_id: string | null; reason: string; note: string | null; created_at: string };
const REASONS = ["offensivo", "spam", "dati_personali", "falso", "altro"] as const;
const KIND_FILTERS = [
  { value: "", label: "k_all" },
  { value: "recensione", label: "k_recensione" },
  { value: "domanda", label: "k_domanda" },
  { value: "chat", label: "k_chat" },
] as const;

export default async function CommunityGroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { id } = await params;
  const { tipo } = await searchParams;
  const { t } = await getProTexts(COMMUNITY_TEXTS);
  const kindFilter = KIND_FILTERS.some((k) => k.value && k.value === tipo) ? tipo : undefined;
  const supabase = await createClient();
  const user = await getCachedUser();

  const { data: group } = await supabase.from("community_groups").select("*").eq("id", id).single();

  if (!user || !group) {
    return (
      <div className="mx-auto max-w-md text-center">
        <p className="text-sm text-slate-500">{t("noAccess")}</p>
        <Link href="/dashboard/community/groups" className="mt-4 inline-block text-sm font-medium text-gr-primary hover:underline">
          {t("backGroupsArrow")}
        </Link>
      </div>
    );
  }

  const typedGroup = group as CommunityGroup;

  const [{ data: membership }, { data: memberRows }, feed] = await Promise.all([
    supabase.from("community_group_members").select("role").eq("group_id", id).eq("profile_id", user.id).maybeSingle(),
    supabase
      .from("community_group_members")
      .select("role, profile_id")
      .eq("group_id", id),
    loadCommunityFeed(supabase, id, user.id, { kind: kindFilter }),
  ]);

  const isOwner = membership?.role === "owner";
  const isMember = Boolean(membership);
  const isOpen = Boolean(typedGroup.is_open);
  const categoryName = COMMUNITY_CATEGORIES.some((c) => c.value === typedGroup.category)
    ? t(`cat_${typedGroup.category as (typeof COMMUNITY_CATEGORIES)[number]["value"]}`)
    : undefined;
  // nome, agenzia e logo dei membri (dalla 0103 solo questi dati degli altri professionisti)
  const memberList = (memberRows as { role: string; profile_id: string }[] | null) ?? [];
  const directory = new Map((await proNames(supabase, memberList.map((m) => m.profile_id))).map((p) => [p.id, p]));
  const members = memberList.map((m) => ({ ...m, community_profile_directory: directory.get(m.profile_id) ?? null })) as unknown as MemberRow[];

  let invites: CommunityGroupInvite[] = [];
  if (isOwner) {
    const { data } = await supabase
      .from("community_group_invites")
      .select("*")
      .eq("group_id", id)
      .order("created_at", { ascending: false });
    invites = (data as CommunityGroupInvite[]) || [];
  }

  let reports: ReportRow[] = [];
  if (isOwner) {
    const { data } = await supabase
      .from("community_reports")
      .select("id, reporter_id, post_id, comment_id, reason, note, created_at")
      .eq("group_id", id)
      .eq("handled", false)
      .order("created_at", { ascending: false });
    reports = (data as ReportRow[] | null) ?? [];
  }
  const commentById = new Map(Object.values(feed.commentsByPost).flat().map((c) => [c.id, c]));
  const postById = new Map(feed.posts.map((p) => [p.id, p]));
  const strip = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link href="/dashboard/community" className="text-sm font-medium text-gr-primary hover:underline">
          {t("backCommunity")}
        </Link>
        <div className="mt-2 flex items-start justify-between gap-3">
          <div>
            <p className="mb-1 flex items-center gap-2 text-xs font-medium text-gr-muted">
              {!isOpen && <span className="flex items-center gap-1"><Lock size={12} /> {t("privateGroup")}</span>}
              {isOpen && <span>{t("openGroup")}</span>}
              {categoryName && <span>· {categoryName}</span>}
            </p>
            <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{typedGroup.name}</h1>
            {typedGroup.description && <p className="mt-1 pl-3 text-sm text-slate-500">{typedGroup.description}</p>}
          </div>
          {!isMember ? (
            isOpen && (
              <form action={joinOpenGroup.bind(null, id)}>
                <button type="submit" className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
                  {t("joinGroup")}
                </button>
              </form>
            )
          ) : isOwner ? (
            <ConfirmDeleteButton
              action={deleteGroup.bind(null, id)}
              confirmText={t("confirmDeleteGroup")}
              label={t("deleteGroup")}
            />
          ) : (
            <ConfirmDeleteButton
              action={leaveGroup.bind(null, id)}
              confirmText={t("confirmLeave")}
              label={t("leaveGroup")}
            />
          )}
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30">
        <h2 className="mb-2 text-sm font-semibold text-slate-900">{t("members", { n: members.length })}</h2>
        <div className="flex flex-col gap-1.5">
          {members.map((m) => (
            <div key={m.profile_id} className="flex items-center justify-between text-sm">
              <span className="text-slate-700">
                {m.community_profile_directory?.agency_name || m.community_profile_directory?.full_name || t("professional")}
                {m.role === "owner" && <span className="ml-1.5 text-xs text-gr-muted">{t("managerParen")}</span>}
              </span>
              {isOwner && m.profile_id !== user.id && (
                <ConfirmDeleteButton
                  action={removeMember.bind(null, id, m.profile_id)}
                  confirmText={t("confirmRemoveMember")}
                  label={t("remove")}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {isOwner && reports.length > 0 && (
        <div className="mb-6 rounded-2xl border border-red-200 bg-red-50/60 p-4">
          <h2 className="mb-2 text-sm font-semibold text-red-700">{t("reportsToCheck", { n: reports.length })}</h2>
          <div className="flex flex-col gap-3">
            {reports.map((r) => {
              const post = r.post_id ? postById.get(r.post_id) : undefined;
              const comment = r.comment_id ? commentById.get(r.comment_id) : undefined;
              const text = comment ? comment.body : post ? post.title || strip(post.body) : "";
              return (
                <div key={r.id} className="rounded-lg bg-white p-3 text-sm">
                  <p className="font-medium text-slate-800">
                    {(REASONS as readonly string[]).includes(r.reason) ? t(`r_${r.reason as (typeof REASONS)[number]}`) : r.reason}
                    <span className="ml-2 text-xs font-normal text-slate-500">
                      {r.comment_id ? t("onComment") : t("onPost")} · {t("by", { name: feed.authors[r.reporter_id]?.agency_name || t("aMember") })}
                    </span>
                  </p>
                  {r.note && <p className="mt-0.5 text-slate-600">«{r.note}»</p>}
                  {text && <p className="mt-1 border-l-2 border-slate-200 pl-2 text-xs text-slate-500">{text}</p>}
                  <div className="mt-2 flex items-center gap-4">
                    <ConfirmDeleteButton action={dismissReport.bind(null, id, r.id)} confirmText={t("confirmDismiss")} label={t("dismiss")} />
                    <span className="text-xs text-slate-500">{t("toRemove")}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isOwner && (
        <div className="mb-6">
          <InvitePanel groupId={id} invites={invites} />
        </div>
      )}

      {isMember ? (
        <div className="mb-6">
          <PostComposer action={createPost.bind(null, id)} />
        </div>
      ) : (
        <p className="mb-6 rounded-xl border border-dashed border-gr-line bg-white/60 p-4 text-center text-sm text-slate-600">
          {t("preview")}
        </p>
      )}

      <div className="mb-4 flex flex-wrap gap-1.5">
        {KIND_FILTERS.map((k) => {
          const active = (kindFilter ?? "") === k.value;
          return (
            <Link
              key={k.value}
              href={k.value ? `/dashboard/community/groups/${id}?tipo=${k.value}` : `/dashboard/community/groups/${id}`}
              className={`rounded-full border px-3 py-1 text-xs font-semibold ${active ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-muted-2 hover:bg-gr-sand"}`}
            >
              {t(k.label)}
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col gap-4">
        {feed.posts.length === 0 && (
          <p className="rounded-xl border border-dashed border-gr-line bg-white/60 p-6 text-center text-sm text-slate-500">
            {t("empty")}
          </p>
        )}
        {feed.posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            photos={feed.photosByPost[post.id] || []}
            comments={feed.commentsByPost[post.id] || []}
            authors={feed.authors}
            currentUserId={user.id}
            groupId={id}
            canModerate={isOwner}
            canInteract={isMember}
            likeCount={feed.likeCountByPost[post.id] || 0}
            likedByMe={Boolean(feed.likedByMe[post.id])}
          />
        ))}
      </div>
    </div>
  );
}
