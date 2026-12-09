"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { setAccountMode } from "@/app/dashboard/team/actions";
import { useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { SETTINGS_TEXTS } from "@/app/dashboard/settings/settings.texts";

// Account individuale → aziendale (per invitare i colleghi). Con l'account aziendale porta alla pagina Team.
export default function AccountModeCard({ mode, compact = false }: { mode: "individuale" | "azienda"; compact?: boolean }) {
  const t = useTexts(SETTINGS_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  if (mode === "azienda") {
    return (
      <Link
        href="/dashboard/team"
        className="mb-6 flex items-center gap-3 rounded-xl border border-gr-line bg-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
          <Users size={16} aria-hidden />
        </span>
        <span>
          <span className="block text-sm font-semibold text-slate-900">{t("team")}</span>
          <span className="block text-xs text-slate-500">{t("teamHint")}</span>
        </span>
      </Link>
    );
  }

  return (
    <section className={`${compact ? "" : "mb-6"} rounded-2xl border border-gr-line bg-white p-5 shadow-sm`}>
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-cream text-gr-accent-strong">
          <Users size={16} aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{t("withColleagues")}</h2>
          <p className="mt-1 text-xs text-slate-600">
            <Bold text={t("individualHint")} />
          </p>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                setError(null);
                const res = await setAccountMode("azienda");
                if ("error" in res) setError(res.error);
                else router.push("/dashboard/team");
              })
            }
            className="mt-3 rounded-full bg-gr-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-gr-primary-hover disabled:opacity-60"
          >
            {pending ? t("oneMoment") : t("makeBusiness")}
          </button>
          {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
        </div>
      </div>
    </section>
  );
}
