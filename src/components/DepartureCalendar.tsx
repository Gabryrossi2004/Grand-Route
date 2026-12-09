"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Trip } from "@/lib/types";
import Modal from "@/components/Modal";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { defineTexts } from "@/lib/i18n/texts";

const TEXTS = defineTexts({
  weekdays: { it: "Lun,Mar,Mer,Gio,Ven,Sab,Dom", en: "Mon,Tue,Wed,Thu,Fri,Sat,Sun" },
  prevMonth: { it: "Mese precedente", en: "Previous month" },
  today: { it: "Oggi", en: "Today" },
  nextMonth: { it: "Mese successivo", en: "Next month" },
  departure: { it: "Partenza: {trip}", en: "Departure: {trip}" },
  return: { it: "Rientro: {trip}", en: "Return: {trip}" },
  departures: { it: "Partenze ({n})", en: "Departures ({n})" },
  returns: { it: "Rientri ({n})", en: "Returns ({n})" },
  noDate: { it: "Senza data assegnata", en: "No date set" },
});

// Formatta usando i componenti locali della data, MAI passando per
// toISOString(): quella converte in UTC, e con un fuso avanti rispetto a UTC
// (come l'Italia) sposta la data indietro di un giorno — il giorno 13
// risulterebbe "12" nella chiave, disallineando partenze/rientri dalla
// cella giusta del calendario.
function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function DepartureCalendar({ trips }: { trips: Trip[] }) {
  const t = useTexts(TEXTS);
  const { locale } = useI18n();
  const today = new Date();
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState<{ date: Date; departures: Trip[]; returns: Trip[] } | null>(null);

  const tripsByDeparture = useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const trip of trips) {
      if (!trip.start_date) continue;
      const list = map.get(trip.start_date) ?? [];
      list.push(trip);
      map.set(trip.start_date, list);
    }
    return map;
  }, [trips]);

  const tripsByReturn = useMemo(() => {
    const map = new Map<string, Trip[]>();
    for (const trip of trips) {
      if (!trip.end_date) continue;
      const list = map.get(trip.end_date) ?? [];
      list.push(trip);
      map.set(trip.end_date, list);
    }
    return map;
  }, [trips]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = (firstOfMonth.getDay() + 6) % 7; // 0 = lunedì
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const monthLabel = viewDate.toLocaleDateString(locale, { month: "long", year: "numeric" });
  const todayKey = toDateKey(today);

  const tripsWithoutDate = trips.filter((trip) => !trip.start_date);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold capitalize text-slate-900">{monthLabel}</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month - 1, 1))}
            className="rounded-md border border-slate-300 p-1.5 text-slate-500 transition hover:bg-slate-50"
            title={t("prevMonth")}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => setViewDate(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="rounded-md border border-gr-primary/30 px-3 py-1.5 text-xs font-medium text-gr-primary transition hover:bg-gr-primary/5"
          >
            {t("today")}
          </button>
          <button
            type="button"
            onClick={() => setViewDate(new Date(year, month + 1, 1))}
            className="rounded-md border border-slate-300 p-1.5 text-slate-500 transition hover:bg-slate-50"
            title={t("nextMonth")}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-gr-line bg-slate-200">
        {t("weekdays").split(",").map((label) => (
          <div key={label} className="bg-gr-primary px-2 py-1.5 text-center text-xs font-semibold text-white">
            {label}
          </div>
        ))}

        {cells.map((date, i) => {
          if (!date) return <div key={i} className="min-h-24 bg-white sm:min-h-28" />;
          const key = toDateKey(date);
          const departures = tripsByDeparture.get(key) ?? [];
          const returns = tripsByReturn.get(key) ?? [];
          const isToday = key === todayKey;
          const total = departures.length + returns.length;
          const visibleDepartures = departures.slice(0, 2);
          const visibleReturns = returns.slice(0, Math.max(0, 2 - visibleDepartures.length));
          const hiddenCount = total - visibleDepartures.length - visibleReturns.length;

          return (
            <div
              key={i}
              role={total > 0 ? "button" : undefined}
              tabIndex={total > 0 ? 0 : undefined}
              onClick={() => total > 0 && setSelectedDay({ date, departures, returns })}
              onKeyDown={(e) => {
                if (total > 0 && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  setSelectedDay({ date, departures, returns });
                }
              }}
              className={`min-h-24 bg-white p-1.5 sm:min-h-28 ${
                total > 0 ? "cursor-pointer transition hover:bg-gr-cream" : ""
              }`}
            >
              <span
                className={`mb-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  isToday ? "bg-gr-primary font-semibold text-white" : "text-slate-500"
                }`}
              >
                {date.getDate()}
              </span>
              <div className="flex flex-col gap-1">
                {visibleDepartures.map((trip) => (
                  <span
                    key={`dep-${trip.id}`}
                    title={t("departure", { trip: trip.title })}
                    className="block truncate rounded bg-gr-sand px-1.5 py-0.5 text-[11px] font-medium text-[#182026]"
                  >
                    ✈ {trip.title}
                  </span>
                ))}
                {visibleReturns.map((trip) => (
                  <span
                    key={`ret-${trip.id}`}
                    title={t("return", { trip: trip.title })}
                    className="block truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                  >
                    ↩ {trip.title}
                  </span>
                ))}
                {hiddenCount > 0 && (
                  <span className="block truncate rounded px-1.5 py-0.5 text-[11px] font-semibold text-gr-primary">
                    +{hiddenCount} altri
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {selectedDay && (
        <Modal
          title={selectedDay.date.toLocaleDateString(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
          onClose={() => setSelectedDay(null)}
        >
          <div className="flex flex-col gap-4">
            {selectedDay.departures.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t("departures", { n: selectedDay.departures.length })}
                </h4>
                <div className="flex flex-col gap-1.5">
                  {selectedDay.departures.map((trip) => (
                    <Link
                      key={trip.id}
                      href={`/dashboard/trips/${trip.id}`}
                      className="flex items-center gap-2 rounded-lg bg-gr-cream px-3 py-2 text-sm font-medium text-[#182026] hover:bg-gr-sand"
                    >
                      ✈ {trip.title}
                      {trip.destination && <span className="text-slate-500">— {trip.destination}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {selectedDay.returns.length > 0 && (
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t("returns", { n: selectedDay.returns.length })}
                </h4>
                <div className="flex flex-col gap-1.5">
                  {selectedDay.returns.map((trip) => (
                    <Link
                      key={trip.id}
                      href={`/dashboard/trips/${trip.id}`}
                      className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      ↩ {trip.title}
                      {trip.destination && <span className="text-slate-500">— {trip.destination}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {tripsWithoutDate.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{t("noDate")}</h3>
          <div className="flex flex-wrap gap-2">
            {tripsWithoutDate.map((trip) => (
              <Link
                key={trip.id}
                href={`/dashboard/trips/${trip.id}`}
                className="rounded-lg border border-gr-line bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
              >
                {trip.title}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
