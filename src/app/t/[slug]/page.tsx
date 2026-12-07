import { fetchLogoShape } from "@/lib/logoShape";
import { notFound } from "next/navigation";
import { loadTripDays } from "@/lib/tripDays";
import { createClient } from "@/lib/supabase/server";
import type { Activity, ActivityPhoto, Profile, TripDay } from "@/lib/types";
import TripItineraryView from "@/components/TripItineraryView";
import LanguageSwitch from "@/components/LanguageSwitch";
import GetTheAppBanner from "@/components/GetTheAppBanner";
import { getLang } from "@/lib/i18n/server";
import { translateItineraryView } from "@/lib/tripTranslation";

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };

export default async function PublicTripPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("public_slug", slug)
    .eq("is_published", true)
    .single();

  if (!trip) notFound();

  // Tutto insieme. Solo le colonne che un visitatore non registrato può leggere (migrazione 0029): non "*", che includerebbe
  // email e recapiti dell'agenzia. Il colore del brand si legge a parte: se non è consentito ai visitatori (0032) non blocca nulla.
  const [{ data: days }, { data: owner }, { data: brandRow }, logoShape] = await Promise.all([
    loadTripDays(supabase, trip.id),
    supabase.from("profiles").select("agency_name, logo_url, terms_and_conditions").eq("id", trip.owner_id).single(),
    supabase.from("profiles").select("brand_color").eq("id", trip.owner_id).maybeSingle(),
    fetchLogoShape(supabase, trip.owner_id),
  ]);

  const orderedDays = ((days as DayWithActivities[]) || []).map((day) => ({
    ...day,
    activities: (day.activities || []).sort(
      (a, b) => a.activity_order - b.activity_order,
    ),
  }));

  // Pagina pubblica: si mostra la traduzione già salvata (la crea un cliente collegato al viaggio)
  const view = await translateItineraryView(supabase, trip, orderedDays, await getLang());

  return (
    <>
      <div className="fixed right-3 top-3 z-40 print:hidden">
        <LanguageSwitch />
      </div>
      <TripItineraryView
        trip={view.trip}
        days={view.days}
        showPdfButton
        agencyName={(owner as Profile | null)?.agency_name}
        logoUrl={(owner as Profile | null)?.logo_url}
        logoShape={logoShape}
        agencyTerms={(owner as Profile | null)?.terms_and_conditions}
        brandColor={
          (brandRow as { brand_color: string | null } | null)?.brand_color
        }
      />
      {/* spazio in fondo, così l'invito all'app non copre l'ultima parte del programma */}
      <div aria-hidden className="h-40 print:hidden" />
      <GetTheAppBanner playUrl={process.env.PLAY_STORE_URL_VIAGGI || null} appStoreUrl={process.env.APP_STORE_URL_VIAGGI || null} />
    </>
  );
}
