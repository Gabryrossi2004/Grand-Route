import { parseLogoShape } from "@/lib/logoShape";
import { notFound } from "next/navigation";
import { loadTripDays } from "@/lib/tripDays";
import { createClient } from "@/lib/supabase/server";
import type { Activity, ActivityPhoto, Trip, TripDay } from "@/lib/types";
import TripItineraryView from "@/components/TripItineraryView";
import GetTheAppBanner from "@/components/GetTheAppBanner";
import LanguageSwitch from "@/components/LanguageSwitch";
import { getTexts } from "@/lib/i18n/server";
import { SHARED_TRIP_TEXTS } from "../shared.texts";

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };
type PublicAgency = {
  agency_name: string | null;
  logo_url: string | null;
  terms_and_conditions: string | null;
  brand_color: string | null;
  logo_shape: string | null;
};

// Finché la migrazione 0098 non è eseguita la funzione non c'è: si legge come prima, così la pagina non si ferma.
async function legacyPublicTrip(supabase: Awaited<ReturnType<typeof createClient>>, slug: string) {
  const { data: trip } = await supabase.from("trips").select("*").eq("public_slug", slug).eq("is_published", true).maybeSingle();
  if (!trip) return null;
  const [{ data: owner }, { data: brand }, { data: shape }] = await Promise.all([
    supabase.from("profiles").select("agency_name, logo_url, terms_and_conditions").eq("id", trip.owner_id).maybeSingle(),
    supabase.from("profiles").select("brand_color").eq("id", trip.owner_id).maybeSingle(),
    supabase.from("profiles").select("logo_shape").eq("id", trip.owner_id).maybeSingle(),
  ]);
  return { ...trip, agency: { ...(owner ?? {}), ...(brand ?? {}), ...(shape ?? {}) } };
}

export default async function PublicTripPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { t, lang } = await getTexts(SHARED_TRIP_TEXTS);
  const supabase = await createClient();

  // Il viaggio pubblicato e i dati dell'agenzia da mostrare arrivano dalla funzione public_trip (migrazione 0098):
  // solo ciò che la pagina mostra, mai costi netti, note interne o recapiti dell'agenzia.
  const { data, error } = await supabase.rpc("public_trip", { p_slug: slug });
  const row = (error ? await legacyPublicTrip(supabase, slug) : data) as (Trip & { agency?: PublicAgency | null }) | null;
  if (!row?.id) notFound();
  const { agency, ...trip } = row;

  const { data: days } = await loadTripDays(supabase, trip.id);

  const orderedDays = ((days as DayWithActivities[]) || []).map((day) => ({
    ...day,
    activities: (day.activities || []).sort(
      (a, b) => a.activity_order - b.activity_order,
    ),
  }));

  return (
    <>
      <TripItineraryView
        trip={trip}
        days={orderedDays}
        headerExtra={
          <div className="flex justify-end bg-white/90 px-4 py-2 print:hidden">
            <LanguageSwitch />
          </div>
        }
        contentTop={
          lang === "en" && <p className="mb-4 rounded-2xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-gr-primary print:hidden">{t("original")}</p>
        }
        showPdfButton
        agencyName={agency?.agency_name}
        logoUrl={agency?.logo_url}
        logoShape={parseLogoShape(agency?.logo_shape)}
        agencyTerms={agency?.terms_and_conditions}
        brandColor={agency?.brand_color}
      />
      {/* spazio in fondo, così l'invito all'app non copre l'ultima parte del programma */}
      <div aria-hidden className="h-40 print:hidden" />
      <GetTheAppBanner playUrl={process.env.PLAY_STORE_URL_VIAGGI || null} appStoreUrl={process.env.APP_STORE_URL_VIAGGI || null} />
    </>
  );
}
