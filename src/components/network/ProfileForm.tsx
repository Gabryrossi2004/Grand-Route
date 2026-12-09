"use client";

import { useState, useTransition } from "react";
import BusinessFields, { type Values } from "@/components/network/BusinessFields";
import { saveNetworkProfile } from "@/lib/actions/network";
import { TRADE_KINDS, type BusinessKind } from "@/lib/network/kinds";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { BUSINESS_TEXTS } from "@/components/network/business.texts";
import { kindLabelIn } from "@/lib/network/kinds.texts";

// Il profilo professionale: si crea (o si modifica) qui. Un cambio dei dati d'identità lo rimanda in verifica.
export default function ProfileForm({
  kind,
  kindLocked,
  values,
  listed,
}: {
  kind: BusinessKind;
  kindLocked: boolean;
  values: Values;
  listed: boolean;
}) {
  const t = useTexts(BUSINESS_TEXTS);
  const { lang } = useI18n();
  const [state, setState] = useState<Awaited<ReturnType<typeof saveNetworkProfile>>>();
  const [pending, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => setState(await saveNetworkProfile(undefined, fd)));
  };
  const [k, setK] = useState<BusinessKind>(kind);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6 rounded-2xl border border-gr-line bg-white p-5 sm:p-7">
      {kindLocked ? (
        <input type="hidden" name="kind" value={k} />
      ) : (
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">{t("kindLabel")}</label>
          <select name="kind" value={k} onChange={(e) => setK(e.target.value as BusinessKind)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-80">
            {TRADE_KINDS.map((tk) => (
              <option key={tk} value={tk}>
                {kindLabelIn(tk, lang)}
              </option>
            ))}
          </select>
        </div>
      )}
      <BusinessFields key={k} kind={k} values={values} errors={state?.errors} />
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="listed" defaultChecked={listed} className="mt-0.5 h-4 w-4 rounded border-slate-300" />
        <span>{t("listed")}</span>
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{t("saved")}</p>}
      <button type="submit" disabled={pending} className="w-fit rounded-full bg-gr-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-60">
        {pending ? t("saving") : t("saveProfile")}
      </button>
    </form>
  );
}
