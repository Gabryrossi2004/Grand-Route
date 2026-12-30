"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { Client } from "@/lib/types";
import DateField from "@/components/DateField";
import { useI18n } from "@/components/I18nProvider";

const inputClass =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";

// Campo testo che, come per una password, resta nascosto finché non lo
// riveli tu: evita di mostrare codice fiscale, documenti o indirizzo a chi
// ti guarda lo schermo da dietro le spalle. Il dato resta comunque cifrato
// nel database indipendentemente da questo (vedi src/lib/encryption.ts).
function MaskedField({
  id,
  name,
  label,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
}) {
  const [visible, setVisible] = useState(false);
  const { t } = useI18n();

  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="off"
          defaultValue={defaultValue}
          className={`${inputClass} pr-9`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          title={visible ? t("common.hide") : t("common.show")}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-600"
        >
          {visible ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

export default function ClientDetailsFields({
  client,
  defaultOpen = false,
  summaryLabel,
  agency = false,
  filled,
}: {
  client?: Client;
  defaultOpen?: boolean;
  summaryLabel?: string;
  /** Nel gestionale ci sono anche sesso e date di rilascio (il cliente dalla sua area non li cambia). */
  agency?: boolean;
  /** Date lette da un documento: `rev` cambia a ogni lettura, così i campi data si aggiornano. */
  filled?: Record<string, { value: string; rev: number }>;
}) {
  const { t } = useI18n();
  const date = (name: string, label: string, saved: string | null | undefined) => (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <DateField key={filled?.[name]?.rev ?? 0} id={name} name={name} defaultValue={filled?.[name]?.value ?? saved ?? ""} className={inputClass} />
    </div>
  );
  return (
    <details open={defaultOpen} className="rounded-lg border border-gr-line bg-slate-50 p-3">
      <summary className="cursor-pointer select-none text-sm font-medium text-slate-700">{summaryLabel ?? t("details.summaryOptional")}</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {date("date_of_birth", t("details.birthDate"), client?.date_of_birth)}
        <div>
          <label htmlFor="place_of_birth" className={labelClass}>
            {t("details.birthPlace")}
          </label>
          <input
            id="place_of_birth"
            name="place_of_birth"
            defaultValue={client?.place_of_birth ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="nationality" className={labelClass}>
            {t("details.nationality")}
          </label>
          <input
            id="nationality"
            name="nationality"
            defaultValue={client?.nationality ?? ""}
            className={inputClass}
          />
        </div>
        {agency && (
          <div>
            <label htmlFor="gender" className={labelClass}>
              {t("details.gender")}
            </label>
            <select id="gender" name="gender" defaultValue={client?.gender ?? ""} className={`${inputClass} bg-white`}>
              <option value="">–</option>
              <option value="F">{t("details.genderF")}</option>
              <option value="M">{t("details.genderM")}</option>
            </select>
          </div>
        )}
        <MaskedField
          id="fiscal_code"
          name="fiscal_code"
          label={t("details.fiscalCode")}
          defaultValue={client?.fiscal_code ?? ""}
        />
        <div className="sm:col-span-2">
          <MaskedField
            id="residence_address"
            name="residence_address"
            label={t("details.address")}
            defaultValue={client?.residence_address ?? ""}
          />
        </div>
        <MaskedField
          id="id_card_number"
          name="id_card_number"
          label={t("details.idNumber")}
          defaultValue={client?.id_card_number ?? ""}
        />
        {agency && date("id_card_issue_date", t("details.idIssue"), client?.id_card_issue_date)}
        {date("id_card_expiry", t("details.idExpiry"), client?.id_card_expiry)}
        <MaskedField
          id="passport_number"
          name="passport_number"
          label={t("details.passportNumber")}
          defaultValue={client?.passport_number ?? ""}
        />
        {agency && date("passport_issue_date", t("details.passportIssue"), client?.passport_issue_date)}
        {date("passport_expiry", t("details.passportExpiry"), client?.passport_expiry)}
      </div>
    </details>
  );
}
