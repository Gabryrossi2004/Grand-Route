"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveBillingSettings } from "@/lib/actions/orders";
import { formatInvoiceNumber, isValidIban, natureLabel, type Natura } from "@/lib/invoicing/engine";
import type { BillingSettings } from "@/lib/invoicing/draft";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { INVOICES_TEXTS } from "./invoices.texts";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const label = "mb-1 block text-sm font-medium text-slate-700";
const box = "rounded-2xl border border-gr-line bg-white p-5";

// Impostazioni della fattura del fornitore: si fanno una volta, poi ogni bozza si compila da sola.
export default function BillingSettingsForm({ initial, legalForm }: { initial: BillingSettings; legalForm: string | null }) {
  const t = useTexts(INVOICES_TEXTS);
  const { lang } = useI18n();
  const router = useRouter();
  const [s, setS] = useState<BillingSettings>(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof BillingSettings>(k: K, v: BillingSettings[K]) => {
    setSaved(false);
    setS((x) => ({ ...x, [k]: v }));
  };
  const ordinario = s.regime === "RF01";
  const ibanOk = !s.iban || isValidIban(s.iban);
  const personHint = legalForm && /individuale|professionista/i.test(legalForm);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const r = await saveBillingSettings(s);
          if (!r.ok) return setError(r.error);
          setSaved(true);
          router.refresh();
        });
      }}
    >
      <div className={box}>
        <p className="text-base font-semibold text-gr-primary">{t("whoIssues")}</p>
        <p className="mt-1 text-sm text-slate-600">{t("whoIssuesHint")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            [false, t("company")],
            [true, t("person")],
          ].map(([v, l]) => (
            <button key={String(v)} type="button" onClick={() => set("person", v as boolean)} aria-pressed={s.person === v} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${s.person === v ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line text-gr-primary"}`}>
              {l as string}
            </button>
          ))}
        </div>
        {personHint && !s.person && <p className="mt-2 text-xs text-amber-700">{t("personHint", { form: legalForm ?? "" })}</p>}
        {s.person && (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><label className={label} htmlFor="bs-fn">{t("firstName")}</label><input id="bs-fn" value={s.first_name ?? ""} onChange={(e) => set("first_name", e.target.value)} className={input} /></div>
            <div><label className={label} htmlFor="bs-ln">{t("lastName")}</label><input id="bs-ln" value={s.last_name ?? ""} onChange={(e) => set("last_name", e.target.value)} className={input} /></div>
          </div>
        )}
      </div>

      <div className={box}>
        <p className="text-base font-semibold text-gr-primary">{t("regimeVat")}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="bs-reg">{t("regime")}</label>
            <select id="bs-reg" value={s.regime} onChange={(e) => set("regime", e.target.value as BillingSettings["regime"])} className={input}>
              <option value="RF01">{t("rfOrdinary")}</option>
              <option value="RF19">{t("rfFlat")}</option>
              <option value="RF02">{t("rf_RF02")}</option>
            </select>
          </div>
          {ordinario && (
            <div>
              <label className={label} htmlFor="bs-vat">{t("usualVat")}</label>
              <select id="bs-vat" value={s.default_vat === 0 ? (s.default_natura ?? "N2.1") : String(s.default_vat)} onChange={(e) => {
                const v = e.target.value;
                if (v.startsWith("N")) { set("default_vat", 0); set("default_natura", v as Natura); } else { set("default_vat", Number(v)); set("default_natura", null); }
              }} className={input}>
                <option value="22">{t("vat22")}</option>
                <option value="10">{t("vat10")}</option>
                <option value="5">5%</option>
                <option value="4">4%</option>
                {(["N2.1", "N4"] as Natura[]).map((n) => <option key={n} value={n}>{t("noVat", { label: natureLabel(n, lang) })}</option>)}
              </select>
              <p className="mt-1 text-xs text-slate-500">{t("perLine")}</p>
            </div>
          )}
        </div>
        {!ordinario && <p className="mt-3 text-sm text-slate-600">{t("noVatRegime")}</p>}
        {ordinario && (
          <label className="mt-4 flex flex-wrap items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={s.ritenuta} onChange={(e) => set("ritenuta", e.target.checked)} />
            {t("applyWithholding")}
            <input type="number" min={1} max={50} value={s.ritenuta_rate} onChange={(e) => set("ritenuta_rate", Number(e.target.value))} className="w-16 rounded-lg border border-slate-300 px-2 py-1" aria-label={t("percent")} />%
            <select value={s.ritenuta_type} onChange={(e) => set("ritenuta_type", e.target.value as "RT01" | "RT02")} className="rounded-lg border border-slate-300 px-2 py-1" aria-label={t("type")}>
              <option value="RT01">{t("rtPerson")}</option>
              <option value="RT02">{t("rtCompany")}</option>
            </select>
            <span className="w-full text-xs text-slate-500">{t("withholdingHint")}</span>
          </label>
        )}
        <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={s.bollo_charge} onChange={(e) => set("bollo_charge", e.target.checked)} />
          {t("chargeStamp")}
        </label>
      </div>

      <div className={box}>
        <p className="text-base font-semibold text-gr-primary">{t("paymentNumbering")}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="bs-iban">IBAN</label>
            <input id="bs-iban" value={s.iban ?? ""} onChange={(e) => set("iban", e.target.value.toUpperCase())} className={input} placeholder="IT60 X054 2811 1010 0000 0123 456" />
            {!ibanOk && <p className="mt-1 text-xs text-red-600">{t("ibanWrong")}</p>}
          </div>
          <div><label className={label} htmlFor="bs-bank">{t("bankOptional")}</label><input id="bs-bank" value={s.bank ?? ""} onChange={(e) => set("bank", e.target.value)} className={input} /></div>
          <div>
            <label className={label} htmlFor="bs-days">{t("daysToPay")}</label>
            <select id="bs-days" value={s.payment_days} onChange={(e) => set("payment_days", Number(e.target.value))} className={input}>
              {[0, 7, 15, 30, 60, 90].map((d) => <option key={d} value={d}>{d === 0 ? t("onSight") : t("nDays", { n: d })}</option>)}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="bs-next">{t("nextNumber")}</label>
            <div className="flex gap-2">
              <input id="bs-next" type="number" min={1} value={s.next_number} onChange={(e) => set("next_number", Number(e.target.value))} className={`${input} w-24`} />
              <input value={s.number_pattern} onChange={(e) => set("number_pattern", e.target.value)} className={input} aria-label={t("numberFormat")} />
            </div>
            <p className="mt-1 text-xs text-slate-500"><Bold text={t("previewNumber", { n: formatInvoiceNumber(s.number_pattern, s.next_number || 1, new Date().getFullYear()), tn: "{n}", ty: "{anno}" })} /></p>
          </div>
        </div>
        <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={s.auto_reminders !== false} onChange={(e) => set("auto_reminders", e.target.checked)} className="mt-0.5" />
          <span>
            {t("autoRemindersLabel")}
            <span className="block text-xs text-slate-500">{t("autoRemindersHint")}</span>
          </span>
        </label>
        <div className="mt-3">
          <label className={label} htmlFor="bs-notes">{t("fixedNote")}</label>
          <textarea id="bs-notes" value={s.invoice_notes ?? ""} onChange={(e) => set("invoice_notes", e.target.value)} rows={2} maxLength={400} className={input} placeholder={t("fixedNotePh")} />
        </div>
      </div>

      <div className={box}>
        <p className="text-base font-semibold text-gr-primary">{t("yourCancellation")}</p>
        <p className="mt-1 text-sm text-slate-600">{t("yourCancellationHint")}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-700">
          {t("freeUpTo")}
          <input type="number" min={0} max={365} value={s.free_cancel_days} onChange={(e) => set("free_cancel_days", Number(e.target.value))} className="w-20 rounded-lg border border-slate-300 px-2 py-1.5" aria-label={t("days")} />
          {t("daysBeforeThen")}
          <input type="number" min={0} max={100} value={s.penalty_pct} onChange={(e) => set("penalty_pct", Number(e.target.value))} className="w-20 rounded-lg border border-slate-300 px-2 py-1.5" aria-label={t("penalty")} />%
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{t("settingsSaved")}</p>}
      <button type="submit" disabled={pending || !ibanOk} className="w-fit rounded-full bg-gr-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50">
        {pending ? t("saving") : t("saveSettings")}
      </button>
      <p className="text-xs text-slate-500">{t("notTaxAdvisor")}</p>
    </form>
  );
}
