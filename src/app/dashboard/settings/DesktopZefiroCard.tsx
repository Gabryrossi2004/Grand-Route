"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { useTexts } from "@/components/I18nProvider";
import { setDesktopZefiro } from "./actions";
import { SETTINGS_TEXTS } from "./settings.texts";

// Zefiro sul computer (programma per Windows): spento finché il titolare non lo accende per la sua agenzia.
export default function DesktopZefiroCard({ initiallyOn }: { initiallyOn: boolean }) {
  const t = useTexts(SETTINGS_TEXTS);
  const router = useRouter();
  const [on, setOn] = useState(initiallyOn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setOn(next);
    setSaving(true);
    setMessage(null);
    const result = await setDesktopZefiro(next).catch(() => ({ error: t("saveFailedConn") }));
    if ("error" in result) {
      setOn(!next);
      setMessage(result.error);
    } else router.refresh();
    setSaving(false);
  }

  return (
    <section id="zefiro-desktop" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">
        {t("desktopTitle", { name: ASSISTANT_NAME })} <span className="ml-1 rounded-full bg-gr-cream px-2 py-0.5 align-middle text-xs font-medium text-gr-accent-deep">{t("desktopTrial")}</span>
      </h2>
      <p className="mb-4 text-xs text-slate-500">{t("desktopHint", { name: ASSISTANT_NAME })}</p>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on} disabled={saving} onChange={(e) => void toggle(e.target.checked)} />
        {t("desktopOn", { name: ASSISTANT_NAME })}
      </label>
      {message && (
        <p className="mt-3 text-sm text-red-700" role="alert">
          {message}
        </p>
      )}
    </section>
  );
}
