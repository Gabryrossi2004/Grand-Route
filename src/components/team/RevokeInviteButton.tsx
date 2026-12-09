"use client";

import { useState, useTransition } from "react";
import { revokeInvite } from "@/app/dashboard/team/actions";
import { useTexts } from "@/components/I18nProvider";
import { TEAM_TEXTS } from "./team.texts";

export default function RevokeInviteButton({ id }: { id: string }) {
  const t = useTexts(TEAM_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await revokeInvite(id);
            if ("error" in res) setError(res.error);
          })
        }
        className="rounded-full border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-gr-muted transition hover:bg-gr-cream disabled:opacity-60"
      >
        {pending ? "…" : t("cancelInvite")}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </>
  );
}
