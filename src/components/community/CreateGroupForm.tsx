"use client";

import { useTexts } from "@/components/I18nProvider";
import { COMMUNITY_TEXTS } from "@/components/community/community.texts";
import Bold from "@/lib/i18n/Bold";
import { useActionState, useState } from "react";
import { createGroup } from "@/app/dashboard/community/groups/actions";
import { COMMUNITY_CATEGORIES } from "@/lib/types";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

export default function CreateGroupForm() {
  const t = useTexts(COMMUNITY_TEXTS);
  const [state, formAction, pending] = useActionState(createGroup, undefined);
  const [visibility, setVisibility] = useState("open");

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl border border-gr-line bg-white p-4 shadow-sm shadow-gr-line/30">
      <h2 className="text-sm font-semibold text-slate-900">{t("createTitle")}</h2>
      <input type="text" name="name" required maxLength={80} placeholder={t("groupNamePh")} className={inputClass} />
      <textarea name="description" placeholder={t("groupDescPh")} rows={2} className={inputClass} />
      <select name="category" aria-label={t("categoryLabel")} defaultValue="altro" className={inputClass}>
        {COMMUNITY_CATEGORIES.map((c) => (
          <option key={c.value} value={c.value}>
            {t(`cat_${c.value}`)}
          </option>
        ))}
      </select>
      <div className="flex flex-col gap-1.5 text-sm">
        <label className="flex items-start gap-2">
          <input type="radio" name="visibility" value="open" checked={visibility === "open"} onChange={() => setVisibility("open")} className="mt-1" />
          <span>
            <Bold text={t("openLabel")} />
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input type="radio" name="visibility" value="private" checked={visibility === "private"} onChange={() => setVisibility("private")} className="mt-1" />
          <span>
            <Bold text={t("privateLabel")} />
          </span>
        </label>
      </div>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60"
      >
        {pending ? t("creating") : t("createGroup")}
      </button>
    </form>
  );
}
