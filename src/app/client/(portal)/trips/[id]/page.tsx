import { parseLogoShape } from "@/lib/logoShape";
import { Suspense } from "react";
import { CLIENT_TEXTS } from "@/app/client/client.texts";
import { getT, getTexts } from "@/lib/i18n/server";
import { translateItineraryView } from "@/lib/tripTranslation";
import ZefiroClientFloating from "@/components/ZefiroClientFloating";
import { ZefiroDestination, ZefiroStyleProvider } from "@/components/ZefiroStyle";
import { getAvatarStyle } from "@/lib/assistant";
import { resolveTopics } from "@/lib/zefiroTopics";
import { parseAiPlan } from "@/lib/aiPricing";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FileWarning } from "lucide-react";
import { loadTripDays } from "@/lib/tripDays";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import type { Activity, ActivityPhoto, ApprovalStatus, Profile, Trip, TripDay, TripDocument, TripMessage, TripPayment } from "@/lib/types";
import TripGlance from "@/components/TripGlance";
import ClientDocuments, { type ClientDoc } from "@/components/ClientDocuments";
import ClientTripChat, { ActivityChangeButton, ApprovalBanner } from "@/components/ClientTripChat";
import TripItineraryView from "@/components/TripItineraryView";
import EmergencyButton from "@/components/EmergencyButton";
import { agencyProfiles, myClientRows as readMyClients, tripForViewer } from "@/lib/clientTrips";

// Promemoria documenti: mostrato solo se la partenza è vicina e non c'è
// ancora nessun documento d'identità a sistema (né carta d'identità né
// passaporto). Soglia volutamente larga (3 settimane) per lasciare tempo a
// chi deve ancora procurarsi o rinnovare un documento.
const DOCUMENTS_REMINDER_WINDOW_DAYS = 21;

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };

// Il meteo e le risposte di Zefiro possono richiedere qualche secondo
export const maxDuration = 60;

export default async function ClientTripPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { t, lang } = await getT();
  const { t: tc } = await getTexts(CLIENT_TEXTS);
  const supabase = await createClient();
  const user = await getCachedUser();

  // Schede del cliente e viaggio insieme; poi si controlla che il viaggio sia proprio di una sua scheda
  const [{ data: myClientRows }, { data: trip }] = await Promise.all([
    readMyClients<{ id: string; full_name: string; id_card_number: string | null; passport_number: string | null }>(
      supabase,
      user?.id,
      "id, full_name, id_card_number, passport_number",
    ).then((data) => ({ data })),
    tripForViewer<Trip>(supabase, id).then((data) => ({ data })),
  ]);
  const clientIds = (myClientRows || []).map((row) => row.id);
  if (!trip || !trip.client_id || !clientIds.includes(trip.client_id)) notFound();

  const myClient = (myClientRows || []).find((row) => row.id === trip.client_id);
  const clientName = myClient?.full_name || tc("clientFallback");
  const hasIdentityDocument = Boolean(myClient?.id_card_number || myClient?.passport_number);

  const [{ data: days }, { data: owner }, { data: incomingPayments }, { data: tripMessages }, { data: sharedDocuments }, { data: zefiroStatus }] = await Promise.all([
    loadTripDays(supabase, trip.id),
    agencyProfiles<Profile>(supabase, [trip.owner_id]).then((rows) => ({ data: rows[0] ?? null })),
    supabase.from("trip_payments").select("*").eq("trip_id", trip.id).eq("direction", "incasso"),
    supabase.from("trip_messages").select("*").eq("trip_id", trip.id).order("created_at", { ascending: true }),
    // Solo i documenti che l'agenzia ha reso visibili (lo garantisce il database)
    supabase.from("documents").select("*").eq("trip_id", trip.id).order("uploaded_at", { ascending: true }),
    // Zefiro acceso per questo viaggio? (se lo script 0040 non c'è, resta spento)
    supabase.rpc("client_zefiro_status", { p_trip_id: trip.id }),
  ]);
  const zefiroRow = (zefiroStatus as { enabled: boolean; plan: string }[] | null)?.[0];
  const zefiroEnabled = Boolean(zefiroRow?.enabled);

  const orderedDays = ((days as DayWithActivities[]) || []).map((day) => ({
    ...day,
    activities: (day.activities || []).sort((a, b) => a.activity_order - b.activity_order),
  }));

  // I testi dell'itinerario restano come li ha scritti l'agenzia (nessuna traduzione a pagamento parte da sola);
  // in inglese si mostra una traduzione solo se è già salvata.
  const view = await translateItineraryView(supabase, trip, orderedDays, lang);

  const activityTitles = new Map<string, string>();
  for (const day of view.days) for (const activity of day.activities) activityTitles.set(activity.id, activity.title);
  const clientDocuments: ClientDoc[] = await Promise.all(
    ((sharedDocuments as TripDocument[] | null) ?? []).map(async (document) => {
      const { data } = await supabase.storage.from("trip-documents").createSignedUrl(document.file_path, 60 * 60);
      return {
        id: document.id,
        name: document.file_name,
        url: data?.signedUrl ?? null,
        where: document.activity_id ? (activityTitles.get(document.activity_id) ?? null) : null,
      };
    }),
  );

  const ownerProfile = owner as Profile | null;
  const approvalStatus = (trip.approval_status ?? "none") as ApprovalStatus;
  const stage: "preliminare" | "finale" = trip.itinerary_stage === "finale" ? "finale" : "preliminare";
  const showEmergencyButton = trip.show_emergency_button && Boolean(ownerProfile?.emergency_phone);

  const daysUntilDeparture = trip.start_date
    ? // componente del server: si calcola una volta a ogni richiesta, non a ogni disegno nel browser
      // eslint-disable-next-line react-hooks/purity
      Math.ceil((new Date(trip.start_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const showDocumentsReminder =
    !hasIdentityDocument &&
    daysUntilDeparture !== null &&
    daysUntilDeparture >= 0 &&
    daysUntilDeparture <= DOCUMENTS_REMINDER_WINDOW_DAYS;

  return (
    <ZefiroStyleProvider mode={getAvatarStyle(ownerProfile?.ai_preferences)}>
      <ZefiroDestination destination={trip.destination} title={trip.title} />
      <TripItineraryView
        trip={view.trip}
        days={view.days}
        showPdfButton
        agencyName={ownerProfile?.agency_name}
        logoUrl={ownerProfile?.logo_url}
        logoShape={parseLogoShape(ownerProfile?.logo_shape)}
        agencyTerms={ownerProfile?.terms_and_conditions}
        brandColor={ownerProfile?.brand_color}
        payments={(incomingPayments as TripPayment[]) || []}
        contentTop={
          <>
            {lang === "en" && !view.translated && (
              <p className="mb-4 rounded-2xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-gr-primary print:hidden">{tc("itineraryOriginal")}</p>
            )}
            <Suspense fallback={null}>
              <TripGlance trip={trip} days={orderedDays} />
            </Suspense>
            <ClientDocuments documents={clientDocuments} />
          </>
        }
        // Il pulsante di richiesta modifica serve solo finché l'itinerario è preliminare
        activityAction={stage === "preliminare" ? (activityId) => <ActivityChangeButton activityId={activityId} /> : undefined}
        headerExtra={
          <div className="flex flex-col bg-white/90 backdrop-blur print:hidden">
            <div className="px-4 py-2">
              <Link
                href="/client"
                className="mx-auto flex max-w-3xl items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                <ArrowLeft size={14} /> {t("portal.backToTrips")}
              </Link>
            </div>
            <ApprovalBanner approvalStatus={approvalStatus} stage={stage} />
            {showDocumentsReminder && (
              <div className="bg-amber-50 px-4 py-2">
                <Link
                  href="/client/documenti"
                  className="mx-auto flex max-w-3xl items-center gap-2 text-sm font-medium text-amber-800 hover:text-amber-900"
                >
                  <FileWarning size={15} className="shrink-0" />
                  {t("portal.docsReminder")}
                </Link>
              </div>
            )}
          </div>
        }
      />
      <ClientTripChat
        tripId={trip.id}
        messages={(tripMessages as TripMessage[] | null) ?? []}
        days={orderedDays.map((day, index) => ({
          id: day.id,
          label: t("trip.day", { n: index + 1 }),
          activities: day.activities.map((activity) => ({ id: activity.id, label: activity.title })),
        }))}
        approvalStatus={approvalStatus}
        agencyLabel={ownerProfile?.agency_name || t("common.agencyDefault")}
        stage={stage}
        zefiroEnabled={zefiroEnabled}
        compactOnPhone={showEmergencyButton}
      />
      {zefiroEnabled && (
        <ZefiroClientFloating
          tripId={trip.id}
          topics={resolveTopics(owner?.ai_preferences, parseAiPlan(zefiroRow?.plan))}
          sosVisible={showEmergencyButton}
        />
      )}
      {showEmergencyButton && (
        <EmergencyButton
          tripId={trip.id}
          tripTitle={trip.title}
          clientName={clientName}
          agencyPhone={ownerProfile!.emergency_phone!}
        />
      )}
    </ZefiroStyleProvider>
  );
}
