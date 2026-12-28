import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { loadTripDays } from "@/lib/tripDays";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import TripPhase from "@/components/sales/TripPhase";
import { callDay, daysSince, firstIncomes, latestCallback, phaseNow, type CallbackRow, type SalesRow, type SalesTrip } from "@/lib/salesPhase";
import { romeToday } from "@/lib/destinationInfo";
import TripAssignee from "@/components/team/TripAssignee";
import type {
  ApprovalStatus,
  TripMessage,
  Activity,
  ActivityPhoto,
  ActivityTemplate,
  Profile,
  PromptStyle,
  Supplier,
  Trip,
  TripChecklistItem,
  TripDay,
  TripDocument,
  TripPayment,
  TripService,
} from "@/lib/types";
import Link from "next/link";
import {
  Calendar,
  Eye,
  FileText,
  MapPin,
  Rocket,
} from "lucide-react";
import ZefiroTripMenu from "@/components/ZefiroTripMenu";
import ZefiroAutoAction from "@/components/ZefiroAutoAction";
import ZefiroTripTools from "@/components/ZefiroTripTools";
import TripEditWithZefiro from "@/components/TripEditWithZefiro";
import GenerateWithZefiro from "@/app/dashboard/trips/new/GenerateWithZefiro";
import TripReview from "@/components/TripReview";
import AiNotes from "@/components/AiNotes";
import { ZefiroDestination } from "@/components/ZefiroStyle";
import DocumentRow from "@/components/DocumentRow";
import DropzoneUpload from "@/components/DropzoneUpload";
import UploadForm from "@/components/UploadForm";
import ActionForm from "@/components/ActionForm";
import EmergencyButtonForm from "@/components/EmergencyButtonForm";
import ExpandableSection from "@/components/ExpandableSection";
import TripDialoguePanel, { ApprovalChip } from "@/components/TripDialoguePanel";
import ClientZefiroTripSetting from "@/components/ClientZefiroTripSetting";
import { checkTripBeforeSend } from "@/lib/tripPreflight";
import SendTripToClient from "@/components/SendTripToClient";
import TripMoreMenu from "@/components/TripMoreMenu";
import AuditList from "@/components/team/AuditList";
import type { AuditEntry } from "@/lib/audit";
import CoverPhotoEditor from "@/components/CoverPhotoEditor";
import PublicLinkBar from "@/components/PublicLinkBar";
import ItineraryEditor from "@/components/ItineraryEditor";
import TripRouteMap from "@/components/routeMap/TripRouteMap";
import LibraryPanel from "@/components/LibraryPanel";
import RateBlockForm from "@/components/RateBlockForm";
import TripMoneyForm from "@/components/money/TripMoneyForm";
import { MONEY_TEXTS } from "@/components/money/money.texts";
import { formatEuro } from "@/lib/price";
import { budgetLeft, budgetTotal, MONEY_COLUMNS, servicesFigures, tripFigures, type MoneyRow } from "@/lib/tripMoney";
import { moneyMissing } from "@/lib/tripMoneyData";
import ThemePicker from "@/components/ThemePicker";
import TitleColorField from "@/components/TitleColorField";
import TripChecklist from "@/components/TripChecklist";
import TripTitleEditor from "@/components/TripTitleEditor";
import TripServicesPanel, { type NetworkServiceOrder } from "@/components/TripServicesPanel";
import type { OrderPartner } from "@/lib/orders/shared";
import VariantLink from "@/components/VariantLink";
import {
  deleteDocument,
  duplicateTripAsVariant,
  setItineraryMode,
  togglePublish,
  updateItineraryStage,
  updateTripInfo,
  uploadDocument,
} from "./actions";
import DateField from "@/components/DateField";
import { getProTexts } from "@/lib/i18n/server";
import { TRIP_TEXTS } from "./trip.texts";
import { areaHosts, areaHref } from "@/lib/areas";

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";

// Le funzioni di Zefiro chiamate da questa pagina possono richiedere qualche decina di secondi
export const maxDuration = 120; // la ricerca delle strutture (Zefiro + web) può durare più di un minuto

export default async function TripDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ chat?: string; giorno?: string }>;
}) {
  const { id } = await params;
  const { chat, giorno } = await searchParams;
  const supabase = await createClient();
  const { t, locale, lang } = await getProTexts(TRIP_TEXTS);
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const team = await getTeamContext();
  const companyId = team?.companyId ?? "";

  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("*")
    .eq("id", id)
    .eq("owner_id", companyId)
    .maybeSingle();
  // Un errore temporaneo NON deve sembrare «viaggio inesistente»: mostriamo «Riprova»
  if (tripError) {
    console.error("[trip page] viaggio non caricato:", tripError.code, tripError.message);
    return <LoadErrorCard what={t("theTrip")} code={tripError.code} message={tripError.message} />;
  }
  if (!trip) notFound();

  const [
    { data: days, error: daysError },
    { data: templates },
    { data: checklistItems },
    { data: tripServices },
    { data: suppliers },
    { data: tripPayments },
    { data: ownerProfile },
    { data: documents },
    { data: promptStyles },
    { data: variantTrips },
    { data: tripMessages },
    { data: salesRow },
    { data: moneyRow, error: moneyError },
    { data: callbackRows },
  ] = await Promise.all([
    loadTripDays(supabase, id),
    supabase.from("activity_templates").select("*").order("title", { ascending: true }),
    supabase
      .from("trip_checklist_items")
      .select("*")
      .eq("trip_id", id)
      .order("item_order", { ascending: true }),
    supabase
      .from("trip_services")
      .select("*")
      .eq("trip_id", id)
      .order("service_order", { ascending: true }),
    supabase.from("suppliers").select("*").eq("owner_id", companyId).order("full_name", { ascending: true }),
    supabase.from("trip_payments").select("*").eq("trip_id", id).order("due_date", { ascending: true }),
    supabase.from("profiles").select("*").eq("id", companyId).single(),
    supabase.from("documents").select("*").eq("trip_id", id).order("uploaded_at", { ascending: false }),
    supabase.from("prompt_styles").select("*").eq("owner_id", companyId).order("created_at", { ascending: true }),
    trip.group_id
      ? supabase
          .from("trips")
          .select("id, title, is_published")
          .eq("group_id", trip.group_id)
          .neq("id", id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as { id: string; title: string; is_published: boolean }[] }),
    trip.client_id
      ? supabase.from("trip_messages").select("*").eq("trip_id", id).order("created_at", { ascending: true })
      : Promise.resolve({ data: [] as TripMessage[] }),
    // fase del preventivo scelta a mano (vuoto se la migrazione 0108 non c'è ancora)
    supabase.from("trip_sales").select("*").eq("trip_id", id).maybeSingle(),
    // budget del cliente e conto interno della pratica (migrazione 0114)
    supabase.from("trip_money").select(MONEY_COLUMNS).eq("trip_id", id).maybeSingle(),
    // giorno scelto per richiamare il cliente, anche da un'altra variante (vuoto se la migrazione 0116 non c'è ancora)
    trip.group_id
      ? supabase.from("trip_callbacks").select("trip_id, call_on, set_at, trips!inner(group_id)").eq("trips.group_id", trip.group_id)
      : supabase.from("trip_callbacks").select("trip_id, call_on, set_at").eq("trip_id", id),
  ]);

  const paidIncome = ((tripPayments as TripPayment[]) || []).filter((p) => p.direction === "incasso" && p.paid_date).map((p) => ({ trip_id: id, paid_date: p.paid_date as string }));
  const sales = phaseNow(trip as SalesTrip, salesRow as SalesRow | null, firstIncomes(paidIncome).get(id) ?? null);
  const salesDays = daysSince(sales.since ?? trip.created_at, romeToday());
  const canCall = Boolean(sales.phase) && sales.phase !== "vinto" && sales.phase !== "perso" && !(trip.start_date && trip.start_date < romeToday());
  const call = canCall ? { on: callDay(latestCallback((callbackRows as CallbackRow[] | null) ?? []), sales), today: romeToday(), client: Boolean(trip.client_id) } : null;

  // Ordini ai fornitori della Rete collegati ai servizi di questo viaggio (vuoto se la migrazione 0065 non c'è ancora)
  const serviceIds = ((tripServices as TripService[]) || []).map((s) => s.id);
  const [{ data: networkOrders }, { data: networkPartners }] = await Promise.all([
    serviceIds.length
      ? supabase.from("network_orders").select("id, status, penalty_amount, service_date, end_date, invoice_id, buyer_service_id").in("buyer_service_id", serviceIds)
      : Promise.resolve({ data: [] }),
    supabase.rpc("network_order_partners"),
  ]);

  // Se l'itinerario non si carica NON mostriamo un itinerario vuoto (sembrerebbe cancellato):
  // facciamo comparire la schermata d'errore con «Riprova».
  if (daysError) {
    console.error("[trip page] itinerario non caricato:", daysError.code, daysError.message);
    return <LoadErrorCard what="l'itinerario" code={daysError.code} message={daysError.message} />;
  }

  const orderedDays = ((days as DayWithActivities[]) || []).map((day) => ({
    ...day,
    activities: (day.activities || []).sort((a, b) => a.activity_order - b.activity_order),
  }));

  // Controlli automatici senza AI (gratis): prima di inviare al cliente e in «I suggerimenti di Zefiro».
  const preflight = checkTripBeforeSend({ trip, days: orderedDays, paymentsCount: ((tripPayments as TripPayment[]) || []).length, countries: [...((trip as Trip & { countries?: string[] | null }).countries ?? []), ...((trip as Trip & { auto_countries?: string[] | null }).auto_countries ?? [])], lang });

  const hasContent = !orderedDays.every((day) => (day.activities?.length ?? 0) === 0);
  const missingDescriptions = orderedDays.reduce(
    (sum, day) => sum + (day.activities ?? []).filter((a) => (a.description ?? "").replace(/<[^>]+>/g, "").trim().length < 3).length,
    0,
  );
  const dayOptions = orderedDays.map((day, index) => ({
    id: day.id,
    label: `${t("dayN", { n: index + 1 })}${day.day_date ? ` · ${new Date(`${day.day_date}T00:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" })}` : ""}${day.title ? ` — ${day.title}` : ""}`,
  }));

  const activityOptions = orderedDays.flatMap((day, dayIndex) =>
    day.activities.map((activity) => ({
      id: activity.id,
      label: `${t("dayN", { n: dayIndex + 1 })} — ${activity.title}`,
    })),
  );

  // Squadra: chi segue il viaggio (solo con un account aziendale o con dei colleghi)
  const people = await getTeamPeople();
  // Cronologia delle modifiche del viaggio (solo con un team; senza la migrazione 0079 la sezione non compare)
  const history: AuditEntry[] | null =
    team && people.length > 1
      ? await supabase.rpc("audit_trip_list", { p_trip: id, p_limit: 60 }).then((r) => (r.error ? null : ((r.data ?? []) as AuditEntry[])))
      : null;

  // Cliente collegato al viaggio (per il pulsante "Invia al cliente")
  const { data: tripClient } = trip.client_id
    ? await supabase.from("clients").select("full_name, email").eq("id", trip.client_id).maybeSingle()
    : { data: null };

  const host = (await headers()).get("host");
  const protocol = host?.includes("localhost") ? "http" : "https";
  // il link per il cliente sta sul sito dei clienti (se i due siti sono separati)
  const publicUrl = areaHosts() ? areaHref("client", `/t/${trip.public_slug}`) : `${protocol}://${host}/t/${trip.public_slug}`;

  // Link firmati per tutti i documenti (e le loro copertine) in UNA sola richiesta
  const docs = (documents as TripDocument[]) || [];
  const paths = [...new Set(docs.flatMap((d) => [d.file_path, d.cover_image_path].filter((p): p is string => Boolean(p))))];
  const signed = new Map<string, string>();
  if (paths.length > 0) {
    const { data: urls, error: urlError } = await supabase.storage.from("trip-documents").createSignedUrls(paths, 60 * 10);
    if (urlError) console.error("[trip page] link documenti:", urlError.message);
    for (const u of urls ?? []) if (u.path && u.signedUrl) signed.set(u.path, u.signedUrl);
  }
  const allDocumentsWithUrl = docs.map((document) => ({
    ...document,
    signedUrl: signed.get(document.file_path) ?? null,
    coverUrl: document.cover_image_path ? (signed.get(document.cover_image_path) ?? null) : null,
  }));

  const documentsWithUrl = allDocumentsWithUrl.filter((document) => !document.activity_id);

  const documentsByActivity: Record<string, typeof allDocumentsWithUrl> = {};
  for (const document of allDocumentsWithUrl) {
    if (!document.activity_id) continue;
    (documentsByActivity[document.activity_id] ??= []).push(document);
  }

  return (
    <div className="flex flex-col gap-8">
      <CoverHero
        hasContent={hasContent}
        trip={trip}
        publicUrl={publicUrl}
        clientName={tripClient?.full_name ?? null}
        clientEmail={tripClient?.email?.trim() || null}
        services={(tripServices as TripService[]) || []}
        suppliers={(suppliers as Supplier[]) || []}
        payments={(tripPayments as TripPayment[]) || []}
        activityOptions={activityOptions}
        variantTrips={variantTrips || []}
        networkOrders={(networkOrders as NetworkServiceOrder[] | null) ?? []}
        networkPartners={(networkPartners as OrderPartner[] | null) ?? []}
      />
      <div className="flex flex-wrap items-start gap-3">
        <TripPhase tripId={id} title={trip.title} now={sales} days={salesDays} call={call} />
        {team && people.length > 0 && (
          <TripAssignee
            tripId={id}
            assignedTo={(trip as Trip).assigned_to ?? null}
            people={people.map((p) => ({ id: p.id, name: p.name }))}
            currentUserId={team.userId}
          />
        )}
      </div>
      <div data-tour="trip-details" className="flex flex-wrap items-start gap-4">
        <TripInfoForm trip={trip} />
        <TripMoneySection trip={trip} row={moneyRow as MoneyRow | null} ready={!moneyMissing(moneyError)} services={(tripServices as TripService[]) || []} />

        {trip.client_id && (
          <ExpandableSection
            title={t("clientChat")}
            defaultOpen={chat === "1"}
            badge={
              <>
                {trip.itinerary_stage !== "finale" && (
                  <ApprovalChip status={(trip.approval_status ?? "none") as ApprovalStatus} />
                )}
                {(() => {
                  const unreadCount = ((tripMessages as TripMessage[] | null) ?? []).filter(
                    (m) => m.author_role === "client" && !m.read_at,
                  ).length;
                  return unreadCount > 0 ? (
                    <span className="whitespace-nowrap rounded-full bg-gr-accent px-2.5 py-0.5 text-xs font-bold normal-case tracking-normal text-gr-primary-dark">
                      {t(unreadCount === 1 ? "newMessage_one" : "newMessage_other", { n: unreadCount })}
                    </span>
                  ) : null;
                })()}
              </>
            }
          >
            <TripDialoguePanel
              tripId={id}
              role="agency"
              messages={(tripMessages as TripMessage[] | null) ?? []}
              days={orderedDays.map((day, index) => ({
                id: day.id,
                label: t("dayN", { n: index + 1 }),
                activities: day.activities.map((activity) => ({ id: activity.id, label: activity.title })),
              }))}
              approvalStatus={(trip.approval_status ?? "none") as ApprovalStatus}
              agencyLabel={t("you")}
              currentUserId={team?.userId}
              authorNames={Object.fromEntries(people.map((p) => [p.id, p.name.split(" ")[0] || p.name]))}
              preflight={preflight}
              stage={trip.itinerary_stage === "finale" ? "finale" : "preliminare"}
              extra={
                <ClientZefiroTripSetting
                  tripId={id}
                  initial={(["on", "off"].includes(trip.client_zefiro) ? trip.client_zefiro : "default") as "default" | "on" | "off"}
                />
              }
            />
          </ExpandableSection>
        )}

        <ExpandableSection
          title={t("rateTerms")}
          badge={
            trip.show_rate_block && (
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-green-700">
                {t("visibleToClient")}
              </span>
            )
          }
        >
          <RateBlockForm trip={trip} hasAgencyTerms={Boolean((ownerProfile as Profile | null)?.terms_and_conditions)} />
        </ExpandableSection>

        <ExpandableSection
          title={t("emergency")}
          badge={
            trip.show_emergency_button && (
              <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-green-700">
                {t("visibleToClient")}
              </span>
            )
          }
        >
          <EmergencyButtonForm trip={trip} hasEmergencyPhone={Boolean((ownerProfile as Profile | null)?.emergency_phone)} />
        </ExpandableSection>

        {history && (
          <ExpandableSection title={t("history")} badge={history.length > 0 && <span className="text-[10px] font-semibold normal-case tracking-normal text-slate-400">{t("recent", { n: history.length })}</span>}>
            {history.length === 0 ? (
              <p className="text-sm text-slate-500">{t("noHistory")}</p>
            ) : (
              <AuditList entries={history} showTrip={false} />
            )}
          </ExpandableSection>
        )}

        <TripChecklist tripId={id} items={(checklistItems as TripChecklistItem[]) || []} />
      </div>

      <ZefiroDestination destination={trip.destination} title={trip.title} />
      <section data-tour="itinerary" className="overflow-hidden rounded-2xl border border-gr-line bg-white shadow-md shadow-gr-line/30">
        <div data-tour="itinerary-zefiro" className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-gr-primary via-gr-primary-mid to-gr-primary-dark px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">{t("itinerary")}</h2>
            <p className="text-xs text-[#cbd1d8]">{t("itineraryIntro")}</p>
          </div>
          <ZefiroTripMenu hasContent={hasContent} />
          <ZefiroAutoAction />
          <GenerateWithZefiro
            clients={[]}
            promptStyles={(promptStyles as PromptStyle[]) || []}
            showButton={false}
            trip={{
              id,
              hasContent,
              startDate: trip.start_date ?? null,
              mode: trip.itinerary_mode === "days" ? "days" : "activities",
            }}
          />
          <TripEditWithZefiro tripId={id} />
          <ZefiroTripTools
            tripId={id}
            mode={trip.itinerary_mode === "days" ? "days" : "activities"}
            days={dayOptions}
            promptStyles={(promptStyles as PromptStyle[]) || []}
            missingDescriptions={missingDescriptions}
          />
          <TripReview tripId={id} showButton={false} checks={preflight} />
        </div>
        {trip.ai_notes && <AiNotes tripId={id} notes={trip.ai_notes} />}
        {orderedDays.length > 0 && (
          <div className="px-2 pt-2 sm:px-5">
            <TripRouteMap tripId={id} destination={trip.destination} />
          </div>
        )}
        <div id="itinerario" data-tour="itinerary-days" className="scroll-mt-24 flex flex-col items-stretch gap-3 bg-gradient-to-b from-white to-[#fbf7ec] p-2 sm:flex-row sm:items-start sm:p-5">
          <div className="min-w-0 flex-1">
            <ItineraryEditor
              key={giorno ?? "1"}
              initialDay={Math.max(1, Number.parseInt(giorno ?? "", 10) || 1)}
              scrollOnOpen={giorno !== undefined}
              tripId={id}
              days={orderedDays}
              templates={(templates as ActivityTemplate[]) || []}
              documentsByActivity={documentsByActivity}
              mode={trip.itinerary_mode === "days" ? "days" : "activities"}
            />
          </div>
          <LibraryPanel templates={(templates as ActivityTemplate[]) || []} />
        </div>
      </section>

      <section data-tour="trip-docs">
        <div className="mb-4 flex items-center gap-2">
          <FileText size={18} className="text-slate-500" />
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{t("docsTitle")}</h2>
            <p className="text-sm text-slate-500">
              {t("docsIntro")}
            </p>
          </div>
        </div>
        <div className="rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-5 shadow-sm">
          {documentsWithUrl.length === 0 ? (
            <p className="mb-4 text-sm text-slate-500">{t("noDocs")}</p>
          ) : (
            <ul className="mb-4 flex flex-col gap-2">
              {documentsWithUrl.map((document) => (
                <DocumentRow key={document.id} tripId={id} document={document} />
              ))}
            </ul>
          )}

          <UploadForm action={uploadDocument.bind(null, id, null)} className="border-t border-slate-100 pt-4">
            <DropzoneUpload name="file" label={t("uploadDoc")} />
          </UploadForm>
        </div>
      </section>
    </div>
  );
}

async function CoverHero({
  hasContent,
  trip,
  publicUrl,
  clientName,
  clientEmail,
  services,
  suppliers,
  payments,
  activityOptions,
  variantTrips,
  networkOrders,
  networkPartners,
}: {
  hasContent: boolean;
  trip: Trip;
  publicUrl: string;
  clientName: string | null;
  clientEmail: string | null;
  services: TripService[];
  suppliers: Supplier[];
  payments: TripPayment[];
  activityOptions: { id: string; label: string }[];
  variantTrips: { id: string; title: string; is_published: boolean }[];
  networkOrders: NetworkServiceOrder[];
  networkPartners: OrderPartner[];
}) {
  const { t, locale } = await getProTexts(TRIP_TEXTS);
  const dateRange =
    trip.start_date && trip.end_date
      ? `${new Date(trip.start_date).toLocaleDateString(locale)} – ${new Date(trip.end_date).toLocaleDateString(locale)}`
      : null;

  return (
    <section data-tour="trip-cover" className="rounded-2xl border border-gr-line bg-white shadow-sm">
      <CoverPhotoEditor tripId={trip.id} coverUrl={trip.cover_image_url} className="relative flex h-64 cursor-default flex-col justify-between overflow-hidden rounded-t-2xl bg-gr-primary p-6">
        <div className="relative flex items-start justify-between gap-2">
          <span
            className={
              trip.is_published
                ? "rounded-full bg-green-500/90 px-3 py-1 text-xs font-semibold text-white"
                : "rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white backdrop-blur"
            }
          >
            {trip.is_published ? t("published") : t("draft")}
          </span>
          <span
            className={
              trip.itinerary_stage === "finale"
                ? "rounded-full bg-blue-500/90 px-3 py-1 text-xs font-semibold text-white"
                : "rounded-full bg-amber-500/90 px-3 py-1 text-xs font-semibold text-white"
            }
          >
            {trip.itinerary_stage === "finale" ? t("stageFinal") : t("stagePreliminary")}
          </span>
        </div>

        <div className="relative text-white">
          <div data-no-cover-edit className="w-fit max-w-full">
            <TripTitleEditor tripId={trip.id} title={trip.title} destination={trip.destination} color={trip.title_color} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 pr-9 text-sm text-white/90 md:pr-0">
            {trip.destination && (
              <span className="flex items-center gap-1">
                <MapPin size={14} /> {trip.destination}
              </span>
            )}
            {dateRange && (
              <span className="flex items-center gap-1">
                <Calendar size={14} /> {dateRange}
              </span>
            )}
            {trip.code && (
              <Link
                data-no-cover-edit
                href={`/dashboard/operativo?codice=${trip.code}`}
                title={t("codeHint")}
                className="rounded-md bg-black/25 px-2 py-0.5 font-mono text-xs tracking-wider text-white hover:bg-black/40"
              >
                {trip.code}
              </Link>
            )}
          </div>
        </div>
      </CoverPhotoEditor>

      <div data-tour="trip-actions" className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-4">
        {!trip.is_published && (
          <form data-tour="publish" action={togglePublish.bind(null, trip.id, trip.is_published)}>
            <button
              type="submit"
              className={
                trip.is_published
                  ? "flex items-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                  : "flex items-center gap-1.5 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-green-200 transition hover:bg-green-700"
              }
            >
              <Rocket size={15} />
              {trip.is_published ? t("unpublish") : t("publish")}
            </button>
          </form>
        )}

        {trip.is_published && (
          <SendTripToClient
            tripId={trip.id}
            clientName={clientName}
            clientEmail={clientEmail}
            notifiedAt={(trip as Trip & { client_notified_at?: string | null }).client_notified_at ?? null}
          />
        )}

        <Link
          href={`/trips/${trip.id}/preview`}
          target="_blank"
          className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Eye size={15} />
          {t("preview")}
        </Link>



        <TripServicesPanel
          tripId={trip.id}
          services={services}
          suppliers={suppliers}
          payments={payments}
          activityOptions={activityOptions}
          networkOrders={networkOrders}
          networkPartners={networkPartners}
          tripStart={trip.start_date}
          tripTitle={trip.title}
        />

        <TripMoreMenu
          tripId={trip.id}
          isFinal={trip.itinerary_stage === "finale"}
          stageAction={updateItineraryStage.bind(null, trip.id, trip.itinerary_stage)}
          duplicateAction={duplicateTripAsVariant.bind(null, trip.id)}
          mode={trip.itinerary_mode === "days" ? "days" : "activities"}
          modeAction={setItineraryMode.bind(null, trip.id, trip.itinerary_mode === "days" ? "activities" : "days")}
          hasContent={hasContent}
          countries={"countries" in trip ? ((trip.countries as string[] | null) ?? []) : undefined}
          autoCountries={"auto_countries" in trip ? (trip.auto_countries as string[] | null) : null}
          tripTitle={trip.title}
          destination={trip.destination ?? null}
        />
      </div>

      {variantTrips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("variants")}</span>
          {variantTrips.map((variant) => (
            <VariantLink key={variant.id} currentTripId={trip.id} variant={variant} />
          ))}
        </div>
      )}

      <PublicLinkBar url={publicUrl} published={trip.is_published} />
    </section>
  );
}

async function TripInfoForm({ trip }: { trip: Trip }) {
  const { t } = await getProTexts(TRIP_TEXTS);
  const needsAttention = !trip.destination || !trip.start_date;

  return (
    <ExpandableSection
      title={t("info")}
      badge={
        needsAttention && (
          <span className="rounded-full bg-gr-sand px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-gr-muted">
            {t("toComplete")}
          </span>
        )
      }
    >
      <ActionForm action={updateTripInfo.bind(null, trip.id)} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="title" className={labelClass}>
            {t("titleLabel")}
          </label>
          <input id="title" name="title" defaultValue={trip.title} required className={inputClass} />
        </div>
        <div>
          <label htmlFor="destination" className={labelClass}>
            {t("destination")}
          </label>
          <input id="destination" name="destination" defaultValue={trip.destination ?? ""} className={inputClass} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="start_date" className={labelClass}>
              {t("startDate")}
            </label>
            <DateField id="start_date" name="start_date" defaultValue={trip.start_date ?? ""} className={inputClass} />
          </div>
          <div>
            <label htmlFor="end_date" className={labelClass}>
              {t("endDate")}
            </label>
            <DateField id="end_date" name="end_date" defaultValue={trip.end_date ?? ""} openAt={trip.start_date} className={inputClass} />
          </div>
        </div>
        <TitleColorField defaultValue={trip.title_color} title={trip.title} coverUrl={trip.cover_image_url} />
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {t("saveInfo")}
          </button>
        </div>
      </ActionForm>

      <details className="mt-6 border-t border-slate-100 pt-5">
        <summary className={`${labelClass} cursor-pointer select-none`}>{t("customise")}</summary>
        <p className="mb-3 mt-2 text-xs text-slate-500">
          {t("customiseIntro")}
        </p>
        <ThemePicker tripId={trip.id} current={trip.theme} />
      </details>
    </ExpandableSection>
  );
}

// Budget del cliente e totale della pratica: cifre interne, più la scelta di cosa vede il cliente
async function TripMoneySection({ trip, row, ready, services }: { trip: Trip; row: MoneyRow | null; ready: boolean; services: TripService[] }) {
  const { t, locale } = await getProTexts(MONEY_TEXTS);
  const figures = tripFigures(trip, row);
  const budget = budgetTotal(row);
  const left = budgetLeft(budget, figures.gross);
  const chip = "rounded-full px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal";
  return (
    <ExpandableSection
      title={t("title")}
      badge={
        (figures.gross !== null || budget !== null) && (
          <>
            {figures.gross !== null && <span className={`${chip} bg-gr-sand text-gr-muted`}>{t("chipTotal", { amount: formatEuro(figures.gross, locale) })}</span>}
            {left !== null && left < 0 ? (
              <span className={`${chip} bg-red-100 text-red-800`}>{t("chipOver", { amount: formatEuro(-left, locale) })}</span>
            ) : (
              budget !== null && <span className={`${chip} bg-green-100 text-green-800`}>{t("chipBudget", { amount: formatEuro(budget, locale) })}</span>
            )}
          </>
        )
      }
    >
      <TripMoneyForm
        tripId={trip.id}
        initialBudget={{ budget: row?.budget ?? null, budget_people: row?.budget_people ?? null }}
        initialFigures={figures}
        initialMode={trip.price_mode}
        services={servicesFigures(services)}
        ready={ready}
      />
    </ExpandableSection>
  );
}

// Errore del database mostrato con i dettagli tecnici (codice e messaggio), così si può capire
// subito la causa. Non contiene dati personali: solo il tipo di errore.
async function LoadErrorCard({ what, code, message }: { what: string; code?: string; message?: string }) {
  const { t } = await getProTexts(TRIP_TEXTS);
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-3 rounded-2xl border border-gr-line bg-white p-8 text-center shadow-sm">
      <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-slate-900">{t("loadError", { what })}</h2>
      <p className="text-sm text-slate-500">
        {t("loadErrorText")}
      </p>
      <a href="" className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
        {t("reload")}
      </a>
      <p className="break-all text-[11px] text-slate-400">
        {t("detail", { code: code ?? "?", message: message ?? t("unknownError") })}
      </p>
    </div>
  );
}
