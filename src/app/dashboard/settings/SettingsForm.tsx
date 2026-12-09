"use client";

import { useActionState } from "react";
import { updateProfile } from "./actions";
import type { Profile } from "@/lib/types";
import PushNotificationToggle from "@/components/PushNotificationToggle";
import { useTexts } from "@/components/I18nProvider";
import { SETTINGS_TEXTS } from "./settings.texts";

// canEditAgency = false per i collaboratori non titolari: i dati dell'agenzia si vedono ma non si cambiano
export default function SettingsForm({ profile, canEditAgency = true }: { profile: Profile; canEditAgency?: boolean }) {
  const t = useTexts(SETTINGS_TEXTS);
  const [state, formAction, pending] = useActionState(updateProfile, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5 rounded-xl border border-gr-line bg-white p-6">
      {!canEditAgency && (
        <p className="rounded-lg bg-gr-cream px-3 py-2 text-xs text-gr-muted-2">
          {t("ownerChanges")}
        </p>
      )}
      <fieldset disabled={!canEditAgency} className="flex flex-col gap-5 disabled:opacity-60">
      <div>
        <label htmlFor="business_kind" className="mb-1 block text-sm font-medium text-slate-700">
          {t("businessKind")}
        </label>
        <select
          id="business_kind"
          name="business_kind"
          defaultValue={profile.business_kind ?? "agenzia"}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent sm:w-80"
        >
          <option value="agenzia">{t("bk_agenzia")}</option>
          <option value="tour_operator">{t("bk_tour_operator")}</option>
          <option value="dmc">{t("bk_dmc")}</option>
        </select>
        <p className="mt-1 text-xs text-slate-500">{t("businessKindHint")}</p>
      </div>

      <div>
        <label htmlFor="agency_name" className="mb-1 block text-sm font-medium text-slate-700">
          {t("agencyName")}
        </label>
        <input
          id="agency_name"
          name="agency_name"
          defaultValue={profile.agency_name ?? ""}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      </fieldset>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">{t("textSize")}</label>
        <p className="mb-2 text-xs text-slate-500">{t("textSizeHint")}</p>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="ui_font_size"
              value="normale"
              defaultChecked={profile.ui_font_size === "normale" || !profile.ui_font_size}
            />
            {t("sizeNormal")}
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="ui_font_size" value="grande" defaultChecked={profile.ui_font_size === "grande"} />
            {t("sizeLarge")}
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="ui_font_size"
              value="molto_grande"
              defaultChecked={profile.ui_font_size === "molto_grande"}
            />
            {t("sizeXLarge")}
          </label>
        </div>
      </div>

      <div>
        <label htmlFor="ui_font_family" className="mb-1 block text-sm font-medium text-slate-700">
          {t("fontStyle")}
        </label>
        <select
          id="ui_font_family"
          name="ui_font_family"
          defaultValue={profile.ui_font_family ?? "predefinito"}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        >
          <option value="predefinito">{t("fontDefault")}</option>
          <option value="leggibile">{t("fontReadable")}</option>
          <option value="classico">{t("fontClassic")}</option>
        </select>
      </div>

      <fieldset disabled={!canEditAgency} className="flex flex-col gap-5 disabled:opacity-60">
      <div>
        <label htmlFor="terms_and_conditions" className="mb-1 block text-sm font-medium text-slate-700">
          {t("terms")}
        </label>
        <p className="mb-2 text-xs text-slate-500">
          {t("termsHint")}
        </p>
        <textarea
          id="terms_and_conditions"
          name="terms_and_conditions"
          rows={8}
          defaultValue={profile.terms_and_conditions ?? ""}
          placeholder={t("termsPh")}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>

      <div>
        <label htmlFor="emergency_phone" className="mb-1 block text-sm font-medium text-slate-700">
          {t("emergencyPhone")}
        </label>
        <p className="mb-2 text-xs text-slate-500">
          {t("emergencyHint")}
        </p>
        <input
          id="emergency_phone"
          name="emergency_phone"
          type="tel"
          defaultValue={profile.emergency_phone ?? ""}
          placeholder="+39 333 1234567"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>
      </fieldset>

      <div id="notifiche" className="scroll-mt-24">
        <label className="mb-2 block text-sm font-medium text-slate-700">{t("pushTitle")}</label>
        <p className="mb-2 text-xs text-slate-500">
          {t("pushHint")}
        </p>
        <div className="mb-3 flex flex-col gap-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="notify_trips" defaultChecked={profile.notify_trips ?? true} />
            {t("notifyTrips")}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="notify_community" defaultChecked={profile.notify_community ?? true} />
            {t("notifyCommunity")}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="notify_emergencies" defaultChecked={profile.notify_emergencies ?? true} />
            {t("notifyEmergencies")}
          </label>
        </div>
        <PushNotificationToggle />
      </div>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.success && <p className="text-sm text-green-600">{t("settingsSaved")}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
      >
        {pending ? t("saving") : t("saveSettings")}
      </button>
    </form>
  );
}
