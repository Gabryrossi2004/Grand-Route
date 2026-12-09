"use client";

import { CalendarDays, ListChecks } from "lucide-react";
import type { ItineraryMode } from "@/lib/itineraryMode";
import { useTexts } from "@/components/I18nProvider";
import { NEW_TRIP_TEXTS } from "./newTrip.texts";

const OPTIONS: { value: ItineraryMode; title: "modeActivities" | "modeDays"; text: "modeActivitiesText" | "modeDaysText"; Icon: typeof ListChecks }[] = [
  { value: "activities", title: "modeActivities", text: "modeActivitiesText", Icon: ListChecks },
  { value: "days", title: "modeDays", text: "modeDaysText", Icon: CalendarDays },
];

// Come organizzare l'itinerario: una scheda per attività oppure un blocco unico per ogni giornata.
export default function ItineraryModePicker({
  value,
  onChange,
  name,
  id = "itinerary_mode",
  legend,
}: {
  value: ItineraryMode;
  onChange: (value: ItineraryMode) => void;
  name?: string;
  id?: string;
  legend?: string;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium text-slate-700">{legend ?? t("modeLegend")}</legend>
      <div role="radiogroup" id={id} className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map(({ value: v, title, text, Icon }) => {
          const on = value === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(v)}
              className={`flex min-w-0 items-start gap-2.5 rounded-lg border p-3 text-left transition ${
                on ? "border-gr-primary bg-gr-primary/5 ring-1 ring-gr-primary" : "border-slate-300 bg-white hover:border-gr-accent"
              }`}
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${on ? "text-gr-primary" : "text-slate-400"}`} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-slate-800">{t(title)}</span>
                <span className="block text-xs text-slate-500">{t(text)}</span>
              </span>
            </button>
          );
        })}
      </div>
      {name && <input type="hidden" name={name} value={value} />}
    </fieldset>
  );
}
