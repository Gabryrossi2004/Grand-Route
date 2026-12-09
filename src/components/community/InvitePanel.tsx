"use client";

import { useTexts } from "@/components/I18nProvider";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";
import { useI18n } from "@/components/I18nProvider";
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { createInvite, revokeInvite } from "@/app/dashboard/community/groups/actions";
import type { CommunityGroupInvite } from "@/lib/types";

function InviteRow({ groupId, invite }: { groupId: string; invite: CommunityGroupInvite }) {
  const t = useTexts(COMMUNITY_TEXTS);
  const { locale } = useI18n();
  const [copied, setCopied] = useState(false);

  const isExpired = invite.expires_at ? new Date(invite.expires_at) < new Date() : false;
  const isExhausted = invite.max_uses !== null && invite.use_count >= invite.max_uses;
  const isActive = !invite.revoked && !isExpired && !isExhausted;

  async function copyLink() {
    const url = `${window.location.origin}/dashboard/community/groups/join/${invite.token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt(t("copyThisLink"), url);
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-gr-line px-3 py-2 text-sm">
      <div>
        <p className={isActive ? "text-slate-700" : "text-slate-500 line-through"}>
          {t("usedTimes", { n: invite.use_count, max: invite.max_uses ? ` / ${invite.max_uses}` : "" })}
        </p>
        <p className="text-xs text-slate-500">
          {invite.expires_at ? t("expiresOn", { date: new Date(invite.expires_at).toLocaleDateString(locale, { timeZone: "Europe/Rome" }) }) : t("noExpiry")}
          {invite.revoked ? t("revoked") : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {isActive && (
          <button
            type="button"
            onClick={copyLink}
            className="flex items-center gap-1 rounded-md border border-gr-line px-2 py-1 text-xs font-medium text-gr-muted-2 hover:bg-gr-cream"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? t("copied") : t("copyLink")}
          </button>
        )}
        {!invite.revoked && (
          <button
            type="button"
            onClick={() => revokeInvite(groupId, invite.id)}
            className="text-xs font-medium text-red-500 hover:underline"
          >
            {t("revoke")}
          </button>
        )}
      </div>
    </div>
  );
}

export default function InvitePanel({ groupId, invites }: { groupId: string; invites: CommunityGroupInvite[] }) {
  const t = useTexts(COMMUNITY_TEXTS);
  return (
    <div className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">{t("invites")}</h2>

      <form action={createInvite.bind(null, groupId)} className="mb-3 flex flex-wrap items-end gap-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t("maxUses")}</label>
          <input
            type="number"
            name="max_uses"
            min={1}
            placeholder={t("unlimited")}
            className="w-32 rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">{t("expiresAfter")}</label>
          <input
            type="number"
            name="expires_in_days"
            min={1}
            placeholder={t("never")}
            className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-gr-primary px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark"
        >
          {t("generate")}
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {invites.length === 0 && <p className="text-sm text-slate-500">{t("noInvites")}</p>}
        {invites.map((invite) => (
          <InviteRow key={invite.id} groupId={groupId} invite={invite} />
        ))}
      </div>
    </div>
  );
}
