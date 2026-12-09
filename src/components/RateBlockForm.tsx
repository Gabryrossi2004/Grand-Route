"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Trip } from "@/lib/types";
import { updateTripRateBlock } from "@/app/dashboard/trips/[id]/actions";
import SubmitButton from "@/components/SubmitButton";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

const textareaClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";

export default function RateBlockForm({ trip, hasAgencyTerms }: { trip: Trip; hasAgencyTerms: boolean }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const action = updateTripRateBlock.bind(null, trip.id);
  const [, formAction] = useActionState(async (_prevState: null, formData: FormData) => {
    await action(formData);
    return null;
  }, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <p className="text-xs text-slate-500">
        {t("rateIntro")}
        <Link href="/dashboard/settings" className="underline hover:text-slate-700">
          {t("settings")}
        </Link>
        {!hasAgencyTerms && t("notFilledYet")}.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="rate_includes" className={labelClass}>
            {t("rateIncludes")}
          </label>
          <textarea
            id="rate_includes"
            name="rate_includes"
            rows={5}
            defaultValue={trip.rate_includes ?? ""}
            placeholder={t("rateIncludesPh")}
            className={textareaClass}
          />
        </div>
        <div>
          <label htmlFor="rate_excludes" className={labelClass}>
            {t("rateExcludes")}
          </label>
          <textarea
            id="rate_excludes"
            name="rate_excludes"
            rows={5}
            defaultValue={trip.rate_excludes ?? ""}
            placeholder={t("rateExcludesPh")}
            className={textareaClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="show_rate_block" defaultChecked={trip.show_rate_block} className="h-4 w-4" />
        {t("showRateBlock")}
      </label>

      <SubmitButton pendingLabel={t("saving")} className="w-fit rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
        {t("saveRate")}
      </SubmitButton>
    </form>
  );
}
