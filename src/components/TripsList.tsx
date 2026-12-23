"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Trip, TripGroup } from "@/lib/types";
import TripCard from "@/components/TripCard";
import { useTexts } from "@/components/I18nProvider";
import { TRIPS_TEXTS } from "@/app/dashboard/trips/trips.texts";

// con centinaia di viaggi le schede si mostrano a gruppi
const PAGE = 60;

type StatusFilter = "tutti" | "pubblicati" | "bozze";

// Mostra un'unica card per ogni gruppo di varianti (la più vecchia, di
// solito l'originale), con un'etichetta "N varianti": altrimenti con
// qualche gruppo e tante varianti create nel tempo la lista diventerebbe
// caotica. Le altre varianti restano raggiungibili dalla sezione dedicata
// dentro la pagina del viaggio.
// team: con il team, il filtro «I miei viaggi / Tutti» e il nome di chi segue ogni viaggio
export default function TripsList({
  trips,
  groups,
  team,
}: {
  trips: Trip[];
  groups: TripGroup[];
  team?: { userId: string; names: Record<string, string> } | null;
}) {
  const t = useTexts(TRIPS_TEXTS);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("tutti");
  const [mine, setMine] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const displayTrips = useMemo((): (Trip & { variantCount?: number })[] => {
    const representatives: (Trip & { variantCount?: number })[] = [];
    for (const group of groups) {
      const groupTrips = [...trips]
        .filter((trip) => trip.group_id === group.id)
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      if (groupTrips.length > 0) {
        representatives.push({ ...groupTrips[0], variantCount: groupTrips.length });
      }
    }
    const standalone: (Trip & { variantCount?: number })[] = trips.filter((trip) => !trip.group_id);
    return [...representatives, ...standalone].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [trips, groups]);

  const filteredTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return displayTrips.filter((trip) => {
      if (status === "pubblicati" && !trip.is_published) return false;
      if (status === "bozze" && trip.is_published) return false;
      if (mine && team && trip.assigned_to !== team.userId) return false;
      if (!q) return true;
      const haystack = `${trip.title} ${trip.destination ?? ""} ${trip.code ?? ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [displayTrips, query, status, mine, team]);

  const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: "tutti", label: t("all") },
    { value: "pubblicati", label: t("published") },
    { value: "bozze", label: t("drafts") },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {team && (
          <div className="flex items-center gap-1 rounded-lg border border-gr-line bg-white p-1">
            {[
              { value: true, label: t("mine") },
              { value: false, label: t("all") },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={mine === option.value}
                onClick={() => setMine(option.value)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  mine === option.value ? "bg-gr-accent-strong text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1 rounded-lg border border-gr-line bg-white p-1">
          {statusOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setStatus(option.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                status === option.value ? "bg-gr-primary text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        </div>
      </div>

      {trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-500">{t("empty")}</p>
          <Link href="/dashboard/trips/new" className="mt-3 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("createFirst")}
          </Link>
        </div>
      ) : filteredTrips.length === 0 ? (
        <p className="text-sm text-slate-500">
          {mine ? t("noneMine") : t("noMatch")}
        </p>
      ) : (
        <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTrips.slice(0, shown).map((trip) => (
            <TripCard
              key={trip.id}
              trip={trip}
              variantCount={trip.variantCount}
              assignee={team && trip.assigned_to ? (team.names[trip.assigned_to] ?? null) : null}
            />
          ))}
        </div>
        {filteredTrips.length > shown && (
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mx-auto mt-6 block rounded-lg border border-gr-line bg-white px-5 py-2.5 text-sm font-medium text-gr-primary hover:bg-gr-cream">
            {t("showMore", { n: filteredTrips.length - shown })}
          </button>
        )}
        </>
      )}
    </div>
  );
}
