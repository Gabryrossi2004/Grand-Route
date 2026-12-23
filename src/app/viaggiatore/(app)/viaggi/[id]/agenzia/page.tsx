import { notFound } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { matchLibrary } from "@/lib/libraryProposals";
import { loadMyAgencyRequests, loadShowcaseAgencies } from "@/lib/travelerAgencies";
import TripHeader from "../TripHeader";
import AgencyRequest from "./AgencyRequest";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("metaAskAgency") };
}

export default async function AgencyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCachedUser();
  const supabase = await createClient();
  const { data: trip } = await supabase.from("trips").select("id, title, destination, start_date, end_date").eq("id", id).eq("owner_id", user?.id ?? "").maybeSingle();
  if (!trip) notFound();
  const match = trip.destination ? matchLibrary(trip.destination) : null;
  const tripCountry = match?.kind === "country" ? match.key : null;

  const [agencies, requests] = await Promise.all([loadShowcaseAgencies(supabase, tripCountry), loadMyAgencyRequests(supabase)]);

  return (
    <div className="flex flex-col gap-5">
      <TripHeader trip={trip} active="agenzia" />
      <AgencyRequest
        trip={{ id: trip.id, title: trip.title, country: tripCountry }}
        agencies={agencies}
        requests={requests.filter((r) => r.trip_id === id || (tripCountry !== null && r.country === tripCountry))}
        defaultContact={user?.email ?? ""}
      />
    </div>
  );
}
