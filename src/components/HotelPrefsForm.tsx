"use client";

import { useTexts } from "@/components/I18nProvider";
import { HOTEL_AREAS, HOTEL_BUDGETS, HOTEL_EXTRAS, HOTEL_STARS, HOTEL_TYPES, type HotelPrefs } from "@/lib/hotelPrefs";
import { HOTEL_PREFS_TEXTS } from "./hotelPrefs.texts";

function Chip({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-gr-primary bg-gr-primary text-white" : "border-slate-300 bg-white text-slate-700 hover:border-gr-primary"}`}
    >
      {label}
    </button>
  );
}

// Breve sondaggio per la ricerca delle strutture: scelte a bottoni, tutte facoltative.
// Usato nel modale del viaggio e nel questionario «Genera con Zefiro».
export default function HotelPrefsForm({ value, onChange }: { value: HotelPrefs; onChange: (next: HotelPrefs) => void }) {
  const t = useTexts(HOTEL_PREFS_TEXTS);

  const toggle = <K extends string>(list: K[], key: K): K[] => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{t("intro")}</p>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-semibold text-slate-700">{t("qType")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {HOTEL_TYPES.map((k) => (
            <Chip key={k} on={value.types.includes(k)} label={t(`type_${k}`)} onClick={() => onChange({ ...value, types: toggle(value.types, k) })} />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-semibold text-slate-700">{t("qStars")}</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!value.stars} label={t("anything")} onClick={() => onChange({ ...value, stars: null })} />
          {HOTEL_STARS.map((k) => (
            <Chip key={k} on={value.stars === k} label={t(`stars_${k}`)} onClick={() => onChange({ ...value, stars: k })} />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-semibold text-slate-700">{t("qBudget")}</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!value.budget} label={t("anything")} onClick={() => onChange({ ...value, budget: null })} />
          {HOTEL_BUDGETS.map((k) => (
            <Chip key={k} on={value.budget === k} label={t(`budget_${k}`)} onClick={() => onChange({ ...value, budget: k })} />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-semibold text-slate-700">{t("qArea")}</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!value.area} label={t("anything")} onClick={() => onChange({ ...value, area: null })} />
          {HOTEL_AREAS.map((k) => (
            <Chip key={k} on={value.area === k} label={t(`area_${k}`)} onClick={() => onChange({ ...value, area: k })} />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-xs font-semibold text-slate-700">{t("qExtras")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {HOTEL_EXTRAS.map((k) => (
            <Chip key={k} on={value.extras.includes(k)} label={t(`extra_${k}`)} onClick={() => onChange({ ...value, extras: toggle(value.extras, k) })} />
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
        {t("qNote")}
        <input
          type="text"
          value={value.note ?? ""}
          maxLength={300}
          onChange={(e) => onChange({ ...value, note: e.target.value })}
          placeholder={t("notePlaceholder")}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-normal text-slate-800"
        />
      </label>
    </div>
  );
}
