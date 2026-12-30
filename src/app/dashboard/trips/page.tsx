import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import { agencyTrips } from "@/lib/fetchAll";
import { FileUp } from "lucide-react";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import type { Trip, TripGroup } from "@/lib/types";
import ExcelLink from "@/components/ExcelLink";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import TripsList from "@/components/TripsList";
import TripsTabs from "@/components/sales/TripsTabs";
import { getProTexts } from "@/lib/i18n/server";
import { TRIPS_TEXTS } from "./trips.texts";

export default async function TripsPage() {
  const supabase = await createClient();
  const { t } = await getProTexts(TRIPS_TEXTS);
  const { t: ti } = await getProTexts(IMPORT_TEXTS);
  const { t: to } = await getProTexts(OFFICE_TEXTS);
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const team = await getTeamContext();
  const companyId = team?.companyId ?? "";
  // con il team: filtro «I miei viaggi» e chi segue ogni viaggio
  const people = await getTeamPeople();

  const [{ data: trips }, { data: groups }] = await Promise.all([
    agencyTrips<Trip & { trip_days?: { count: number }[] }>(supabase, companyId, "*, trip_days(count)"),
    supabase
      .from("trip_groups")
      .select("*")
      .eq("owner_id", companyId)
      .order("created_at", { ascending: false }),
  ]);

  const tripsWithDayCount = trips.map(({ trip_days, ...trip }) => ({
    ...trip,
    day_count: trip_days?.[0]?.count ?? undefined,
  })) as Trip[];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/importa?cosa=viaggi" className="inline-flex items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-3 text-sm font-medium text-gr-primary hover:bg-gr-cream">
            <FileUp size={15} aria-hidden /> {ti("importBtn")}
          </Link>
          {trips.length > 0 && <ExcelLink list="viaggi" label={to("downloadExcel")} className="rounded-lg px-4 py-3" />}
          <Link
            href="/dashboard/trips/new"
            className="rounded-lg bg-gr-primary px-6 py-3 text-base font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark"
          >
            {t("newTrip")}
          </Link>
        </div>
      </div>

      <TripsTabs current="trips" />

      <TripsList
        trips={tripsWithDayCount}
        groups={(groups as TripGroup[]) || []}
        team={team && people.length > 0 ? { userId: team.userId, names: Object.fromEntries(people.map((p) => [p.id, p.name])) } : null}
      />
    </div>
  );
}
