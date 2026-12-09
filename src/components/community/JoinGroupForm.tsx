"use client";

import { useTexts } from "@/components/I18nProvider";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";
import { useActionState } from "react";
import { joinGroupByToken } from "@/app/dashboard/community/groups/actions";

export default function JoinGroupForm() {
  const t = useTexts(COMMUNITY_TEXTS);
  const [state, formAction, pending] = useActionState(joinGroupByToken, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30">
      <h2 className="text-sm font-semibold text-slate-900">{t("joinTitle")}</h2>
      <p className="text-xs text-slate-500">{t("joinHint")}</p>
      <input
        type="text"
        name="token"
        required
        placeholder={t("joinPh")}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
      />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg border border-gr-primary px-4 py-2 text-sm font-semibold text-gr-primary transition hover:bg-gr-sand disabled:opacity-60"
      >
        {pending ? t("checking") : t("join")}
      </button>
    </form>
  );
}
