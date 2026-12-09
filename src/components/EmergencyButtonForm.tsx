"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { Trip } from "@/lib/types";
import { updateTripEmergencyButton } from "@/app/dashboard/trips/[id]/actions";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

export default function EmergencyButtonForm({ trip, hasEmergencyPhone }: { trip: Trip; hasEmergencyPhone: boolean }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const action = updateTripEmergencyButton.bind(null, trip.id);
  const [, formAction] = useActionState(async (_prevState: null, formData: FormData) => {
    await action(formData);
    return null;
  }, null);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <p className="text-xs text-slate-500">
        {t("emergencyIntro")}
        <Link href="/dashboard/settings" className="underline hover:text-slate-700">
          {t("settings")}
        </Link>
        {!hasEmergencyPhone && t("notFilledYet")}.
      </p>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          name="show_emergency_button"
          defaultChecked={trip.show_emergency_button}
          disabled={!hasEmergencyPhone}
        />
        {t("showEmergency")}
      </label>

      {!hasEmergencyPhone && (
        <p className="text-xs text-amber-700">
          {t("emergencyNeedsPhone")}
        </p>
      )}

      <button
        type="submit"
        disabled={!hasEmergencyPhone}
        className="w-fit rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
      >
        {t("save")}
      </button>
    </form>
  );
}
