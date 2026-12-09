"use client";

import { useState } from "react";
import { setAutoMessages } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { SETTINGS_TEXTS } from "./settings.texts";

// Messaggi automatici ai clienti sulle notifiche del telefono
export default function AutoMessagesCard({ initiallyOn }: { initiallyOn: boolean }) {
  const t = useTexts(SETTINGS_TEXTS);
  const [on, setOn] = useState(initiallyOn);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setOn(next);
    setSaving(true);
    setMessage(null);
    try {
      const result = await setAutoMessages(next);
      if ("error" in result) {
        setOn(!next);
        setMessage(result.error);
      }
    } catch {
      setOn(!next);
      setMessage(t("saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-6 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("autoTitle")}</h2>
      <p className="mb-4 text-xs text-slate-500">
        {t("autoHint")}
      </p>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={on} disabled={saving} onChange={(e) => toggle(e.target.checked)} />
        {t("autoLabel")}
      </label>
      {message && <p className="mt-2 text-sm text-red-700">{message}</p>}
    </section>
  );
}
