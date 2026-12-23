"use client";

import { cloneElement, isValidElement, useId, useMemo, useState } from "react";
import { X } from "lucide-react";
import { countryOptionsIn } from "@/lib/geo/countryCodes";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { BUSINESS_TEXTS } from "@/components/network/business.texts";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { kx } from "@/lib/network/kinds.en";
import { KIND_DOCS, KIND_FIELDS, KIND_SPECIALTIES, KIND_TYPE_KEY, LANGUAGES, LEGAL_FORMS, fieldVisible, type BusinessKind, type FieldDef } from "@/lib/network/kinds";

// I dati dell'attività: parte comune (sede, partita IVA, contatti, descrizione, paesi e lingue)
// e parte propria di ogni tipo (licenze, assicurazioni, mezzi...). Si usa nella registrazione e nel profilo.

export type Values = Record<string, string | string[] | undefined>;

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);

function Field({ label, error, help, required, children }: { label: string; error?: string; help?: string; required?: boolean; children: React.ReactNode }) {
  // il nome è legato al campo: si legge con i lettori di schermo e toccandolo si entra nel campo
  const autoId = useId();
  const isInput = isValidElement<{ id?: string }>(children) && typeof children.type === "string" && ["input", "select", "textarea"].includes(children.type);
  const id = isInput ? (children.props.id ?? autoId) : undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-[#c0392b]"> *</span>}
      </label>
      {isInput ? cloneElement(children, { id }) : children}
      {help && !error && <p className="mt-1 text-xs text-slate-500">{help}</p>}
      {error && <p className="mt-1 text-xs font-medium text-[#c0392b]">{error}</p>}
    </div>
  );
}

function Chips({ name, options, value, max, allowCustom }: { name: string; options: string[]; value: string[]; max?: number; allowCustom?: boolean }) {
  const t = useTexts(BUSINESS_TEXTS);
  const { lang } = useI18n();
  const [sel, setSel] = useState<string[]>(value);
  const [draft, setDraft] = useState("");
  const toggle = (o: string) => setSel((s) => (s.includes(o) ? s.filter((x) => x !== o) : max && s.length >= max ? s : [...s, o]));
  const all = [...options, ...sel.filter((s) => !options.includes(s))];
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {all.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => toggle(o)}
            aria-pressed={sel.includes(o)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${sel.includes(o) ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary hover:border-gr-accent-strong"}`}
          >
            {kx(o, lang)}
          </button>
        ))}
      </div>
      {allowCustom && (
        <div className="mt-2 flex gap-2">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t("addOther")} className={input} maxLength={40} />
          <button
            type="button"
            onClick={() => {
              const v = draft.trim();
              if (v && !sel.includes(v)) setSel((s) => [...s, v]);
              setDraft("");
            }}
            className="shrink-0 rounded-lg border border-gr-line bg-white px-3 text-sm font-medium text-gr-primary hover:border-gr-accent-strong"
          >
            {t("add")}
          </button>
        </div>
      )}
      {sel.map((s) => (
        <input key={s} type="hidden" name={name} value={s} />
      ))}
    </div>
  );
}

function CountryPicker({ name, value }: { name: string; value: string[] }) {
  const t = useTexts(BUSINESS_TEXTS);
  const { lang } = useI18n();
  const options = useMemo(() => countryOptionsIn(lang), [lang]);
  const [sel, setSel] = useState<string[]>(value);
  const nameOf = (c: string) => options.find((o) => o.code === c)?.name ?? c;
  return (
    <div>
      <select
        className={input}
        value=""
        onChange={(e) => {
          const v = e.target.value;
          if (v && !sel.includes(v) && sel.length < 20) setSel([...sel, v]);
        }}
        aria-label={t("addCountry")}
      >
        <option value="">{t("addCountryOpt")}</option>
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name}
          </option>
        ))}
      </select>
      <div className="mt-2 flex flex-wrap gap-2">
        {sel.map((c) => (
          <span key={c} className="flex items-center gap-1 rounded-full bg-gr-primary py-1 pl-3 pr-1 text-xs font-medium text-white">
            {nameOf(c)}
            <button type="button" aria-label={t("removeX", { name: nameOf(c) })} onClick={() => setSel(sel.filter((x) => x !== c))} className="rounded-full p-1 hover:bg-white/20">
              <X size={12} />
            </button>
          </span>
        ))}
        {sel.map((c) => (
          <input key={c} type="hidden" name={name} value={c} />
        ))}
      </div>
    </div>
  );
}

function KindField({ f, values, errors, onSelect }: { f: FieldDef; values: Values; errors: Record<string, string>; onSelect: (key: string, value: string) => void }) {
  const t = useTexts(BUSINESS_TEXTS);
  const { lang } = useI18n();
  const name = `kd_${f.key}`;
  const err = errors[name];
  if (f.type === "chips")
    return (
      <Field label={kx(f.label, lang)} required={f.required} error={err} help={f.help ? kx(f.help, lang) : undefined}>
        <Chips name={name} options={f.options ?? []} value={many(values[name])} />
      </Field>
    );
  return (
    <Field label={kx(f.label, lang)} required={f.required} error={err} help={f.help ? kx(f.help, lang) : undefined}>
      {f.type === "select" ? (
        <select name={name} defaultValue={one(values[name])} onChange={(e) => onSelect(f.key, e.target.value)} className={input}>
          <option value="">{t("choose")}</option>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {kx(o, lang)}
            </option>
          ))}
        </select>
      ) : f.type === "textarea" ? (
        <textarea name={name} defaultValue={one(values[name])} rows={3} maxLength={600} className={input} />
      ) : (
        <input
          name={name}
          type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
          min={f.type === "number" ? 0 : undefined}
          defaultValue={one(values[name])}
          placeholder={f.placeholder ? kx(f.placeholder, lang) : undefined}
          className={input}
        />
      )}
    </Field>
  );
}

export default function BusinessFields({ kind, values = {}, errors = {} }: { kind: BusinessKind; values?: Values; errors?: Record<string, string> }) {
  const t = useTexts(BUSINESS_TEXTS);
  const { lang } = useI18n();
  const [country, setCountry] = useState(one(values.country) || "IT");
  const countries = useMemo(() => countryOptionsIn(lang), [lang]);
  const isIT = country === "IT";
  const specialties = KIND_SPECIALTIES[kind];
  // Le scelte a tendina decidono quali altri campi compaiono (es. «Cooking class» mostra «Dove si svolge il servizio»)
  const [chosen, setChosen] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of KIND_FIELDS[kind]) if (f.type === "select") init[f.key] = one(values[`kd_${f.key}`]);
    return init;
  });
  const visibleFields = KIND_FIELDS[kind].filter((f) => fieldVisible(f, (k) => chosen[k] ?? ""));
  const hasTypeTag = !!KIND_TYPE_KEY[kind];

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl bg-gr-cream p-4 text-sm text-slate-700">
        <p className="font-semibold text-gr-primary">{t("docsTitle")}</p>
        <ul className="mt-1 list-disc pl-5">
          {KIND_DOCS[kind].map((d) => (
            <li key={d}>{kx(d, lang)}</li>
          ))}
        </ul>
      </div>

      <h3 className="text-lg font-semibold text-slate-900">{t("business")}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label={t("businessName")} required error={errors.business_name}>
            <input name="business_name" defaultValue={one(values.business_name)} maxLength={120} className={input} />
          </Field>
        </div>
        <Field label={t("legalForm")} error={errors.legal_form}>
          <select name="legal_form" defaultValue={one(values.legal_form)} className={input}>
            <option value="">{t("choose")}</option>
            {LEGAL_FORMS.map((l) => (
              <option key={l} value={l}>
                {kx(l, lang)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("country")} required error={errors.country}>
          <select name="country" value={country} onChange={(e) => setCountry(e.target.value)} className={input}>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label={isIT ? t("vatIt") : t("vatOther")}
          required
          error={errors.vat_number}
          help={isIT ? t("vatHelpIt") : t("vatHelpOther")}
        >
          <input name="vat_number" defaultValue={one(values.vat_number)} className={input} inputMode="text" />
        </Field>
        {isIT && (
          <>
            <Field label={t("taxCode")} error={errors.tax_code} help={t("taxCodeHelp")}>
              <input name="tax_code" defaultValue={one(values.tax_code)} className={input} maxLength={16} />
            </Field>
            <Field label={t("sdi")} error={errors.sdi_code} help={t("sdiHelp")}>
              <input name="sdi_code" defaultValue={one(values.sdi_code)} className={input} maxLength={7} />
            </Field>
            <Field label={t("pec")} error={errors.pec}>
              <input name="pec" type="email" defaultValue={one(values.pec)} className={input} />
            </Field>
          </>
        )}
        <div className="sm:col-span-2">
          <Field label={t("address")} required error={errors.address}>
            <input name="address" defaultValue={one(values.address)} maxLength={160} className={input} />
          </Field>
        </div>
        <Field label={t("city")} required error={errors.city}>
          <input name="city" defaultValue={one(values.city)} maxLength={80} className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={isIT ? t("cap") : t("postcode")} required={isIT} error={errors.postal_code}>
            <input name="postal_code" defaultValue={one(values.postal_code)} className={input} maxLength={12} />
          </Field>
          {isIT && (
            <Field label={t("province")} required error={errors.province}>
              <input name="province" defaultValue={one(values.province)} className={input} maxLength={2} placeholder="RM" />
            </Field>
          )}
        </div>
        <Field label={t("phone")} required error={errors.phone}>
          <input name="phone" type="tel" defaultValue={one(values.phone)} className={input} placeholder="+39 …" />
        </Field>
        <Field label={t("website")} error={errors.website}>
          <input name="website" defaultValue={one(values.website)} className={input} placeholder="www.…" />
        </Field>
      </div>

      <h3 className="text-lg font-semibold text-slate-900">{t("whereHow")}</h3>
      <Field label={t("countriesServed")} required error={errors.countries_served} help={t("countriesHelp")}>
        <CountryPicker name="countries_served" value={many(values.countries_served)} />
      </Field>
      <Field label={t("languages")} required error={errors.languages}>
        <Chips name="languages" options={LANGUAGES} value={many(values.languages)} max={12} allowCustom />
      </Field>
      {specialties.length > 0 && (
        <Field label={t("specialties")} error={errors.specialties} help={t("specialtiesHelp", { n: hasTypeTag ? 7 : 8 })}>
          <Chips name="specialties" options={specialties} value={many(values.specialties)} max={hasTypeTag ? 7 : 8} allowCustom />
        </Field>
      )}
      <Field label={t("description")} required error={errors.description} help={t("descriptionHelp")}>
        <textarea name="description" defaultValue={one(values.description)} rows={5} maxLength={700} className={input} />
      </Field>

      <h3 className="text-lg font-semibold text-slate-900">{t("serviceTitle", { kind: kindLabelIn(kind, lang) })}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleFields.map((f) => (
          <div key={f.key} className={f.type === "textarea" || f.type === "chips" ? "sm:col-span-2" : ""}>
            <KindField f={f} values={values} errors={errors} onSelect={(key, v) => setChosen((c) => ({ ...c, [key]: v }))} />
          </div>
        ))}
      </div>
    </div>
  );
}
