"use client";

import { useActionState } from "react";
import { useTexts } from "@/components/I18nProvider";
import { REFERRAL_TEXTS } from "./referral.texts";

const input = "w-full rounded-xl border border-gr-line bg-white px-3 py-2.5 text-sm outline-none focus:border-gr-accent-strong";

export default function ReferralForm({
  action,
  agency,
}: {
  action: (prev: { ok?: boolean; error?: string } | undefined, formData: FormData) => Promise<{ ok?: boolean; error?: string }>;
  agency: string;
}) {
  const t = useTexts(REFERRAL_TEXTS);
  const [state, formAction, pending] = useActionState(action, undefined);
  if (state?.ok) {
    return <p className="rounded-2xl bg-emerald-50 p-5 text-center text-sm text-emerald-800">{t("thanks", { agency })}</p>;
  }
  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input name="name" required maxLength={120} placeholder={t("name")} className={input} />
      <input name="contact" required maxLength={160} placeholder={t("contact")} className={input} />
      <textarea name="message" rows={3} maxLength={1000} placeholder={t("message")} className={input} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" name="consent" required className="mt-0.5 h-4 w-4" />
        <span>
          {t("consent", { agency })} (
          <a href="/privacy" className="underline">privacy</a>).
        </span>
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button type="submit" disabled={pending} className="rounded-xl bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
        {pending ? t("sending") : t("send")}
      </button>
    </form>
  );
}
