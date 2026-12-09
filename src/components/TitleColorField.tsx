"use client";

import { useState } from "react";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

export default function TitleColorField({
  defaultValue,
  title,
  coverUrl,
}: {
  defaultValue: string | null;
  title?: string;
  coverUrl?: string | null;
}) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [useCustom, setUseCustom] = useState(Boolean(defaultValue));
  const [color, setColor] = useState(defaultValue ?? "#ffffff");

  return (
    <div className="sm:col-span-2">
      <label className="mb-1 block text-sm font-medium text-slate-700">{t("titleColour")}</label>
      <p className="mb-2 text-xs text-slate-500">
        {t("titleColourIntro")}
      </p>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={useCustom}
            onChange={(e) => setUseCustom(e.target.checked)}
            className="rounded border-slate-300"
          />
          {t("customColour")}
        </label>
        {useCustom && (
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-8 w-14 cursor-pointer rounded border border-slate-300"
          />
        )}
      </div>
      <input type="hidden" name="title_color" value={useCustom ? color : ""} />

      <div
        className="mt-3 flex h-20 items-end overflow-hidden rounded-lg border border-slate-200 bg-gr-primary bg-cover bg-center p-3"
        style={coverUrl ? { backgroundImage: `linear-gradient(to top, rgba(0,0,0,.45), rgba(0,0,0,.1)), url(${coverUrl})` } : undefined}
        aria-label={t("titlePreview")}
      >
        <p className="truncate text-xl font-semibold" style={{ color: useCustom ? color : "#ffffff" }}>
          {title || t("tripTitle")}
        </p>
      </div>
    </div>
  );
}
