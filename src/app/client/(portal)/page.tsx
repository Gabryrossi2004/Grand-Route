import { createClient, getCachedUser } from "@/lib/supabase/server";
import ClientTripsGrid, { type TripWithAgency } from "@/components/ClientTripsGrid";
import { darkenForWhiteText, mixColors, sanitizeHex } from "@/lib/brandColor";
import { getT } from "@/lib/i18n/server";
import NextTripCard from "@/components/NextTripCard";
import TodayTripCard from "@/components/TodayTripCard";
import { romeToday } from "@/lib/destinationInfo";
import WelcomeZefiro from "@/components/WelcomeZefiro";
import TripConfirmCard, { type PendingConfirm } from "@/components/TripConfirmCard";
import Link from "next/link";
import ClientTodoCard from "@/components/ClientTodoCard";
import { buildClientTodo, type TodoClient, type TodoTrip } from "@/lib/clientTodo";
import { decryptField } from "@/lib/encryption";
import { clientStepKeys, progressOf, shouldShowWelcome, type OnboardingStatus, type OnboardingStep } from "@/lib/onboarding";
import { agencyProfiles, clientTripRows, myClientRows as readMyClients } from "@/lib/clientTrips";

export default async function ClientHomePage({ searchParams }: { searchParams: Promise<{ iniziare?: string }> }) {
  const { t, locale } = await getT();
  const supabase = await createClient();
  const user = await getCachedUser();
  const reopenStart = Boolean((await searchParams).iniziare);
  // Tutto in parallelo: il telefono aspetta un solo giro invece di quattro
  const [{ data: onboardingData }, { data: pendingData }, { data: me }, { data: myClientRows }] = await Promise.all([
    supabase.rpc("onboarding_status"),
    supabase.rpc("client_pending_confirmations"),
    supabase.from("profiles").select("full_name").eq("id", user?.id ?? "").maybeSingle(),
    readMyClients<{ id: string; passport_number: string | null; passport_expiry: string | null; id_card_number: string | null; id_card_expiry: string | null }>(
      supabase,
      user?.id,
      "id, passport_number, passport_expiry, id_card_number, id_card_expiry",
    ).then((data) => ({ data })),
  ]);
  const pendingConfirms = (pendingData as PendingConfirm[] | null) ?? [];
  const ob = (onboardingData as OnboardingStatus | null) ?? null;
  const startSteps: OnboardingStep[] = ob
    ? clientStepKeys(ob).map((x) => ({ key: x.key, href: x.href, done: x.done, label: t(`portal.start.${x.key}`), hint: t(`portal.start.${x.key}Hint`) }))
    : [];
  const firstName: string | null = me?.full_name?.split(" ")[0] || null;

  const clientIds = (myClientRows || []).map((row) => row.id);

  // Il profilo dell'agenzia si legge a parte (my_agency_profiles, migrazione 0104): niente lettura diretta della tabella
  const tripRows = await clientTripRows<TripWithAgency>(supabase, "*", clientIds);
  const agencies = new Map(
    (await agencyProfiles<{ id: string; agency_name: string | null; logo_url: string | null; brand_color: string | null }>(
      supabase,
      tripRows.map((trip) => trip.owner_id),
      "id, agency_name, logo_url, brand_color",
    )).map((agency) => [agency.id, agency]),
  );
  const trips = tripRows.map((trip) => {
    const agency = agencies.get(trip.owner_id);
    return { ...trip, profiles: agency ? { agency_name: agency.agency_name, logo_url: agency.logo_url, brand_color: agency.brand_color } : null };
  });

  // Se tutti i viaggi sono della stessa agenzia, il riquadro di benvenuto
  // prende il colore del suo brand e ne mostra nome e logo.
  const typedTrips = (trips as TripWithAgency[]) || [];
  const agencyIds = new Set(typedTrips.map((trip) => trip.owner_id));
  const singleAgency = agencyIds.size === 1 ? typedTrips[0]?.profiles ?? null : null;
  const brand = sanitizeHex(singleAgency?.brand_color);
  const heroFrom = brand ? darkenForWhiteText(brand) : null;
  const heroStyle = heroFrom
    ? { backgroundImage: `linear-gradient(135deg, ${heroFrom}, ${mixColors(heroFrom, "#ffffff", 0.16)})` }
    : undefined;

  const today = romeToday();
  type WithCountries = { countries?: string[] | null; auto_countries?: string[] | null; start_date: string | null; end_date: string | null };
  const current = typedTrips.find((trip) => {
    const t = trip as unknown as WithCountries;
    return t.start_date && t.end_date && t.start_date <= today && t.end_date >= today;
  });
  // paesi già visitati (viaggi conclusi), dal più vecchio al più recente
  const visited = [...typedTrips]
    .filter((trip) => {
      const t = trip as unknown as WithCountries;
      return t.end_date && t.end_date < today;
    })
    .reverse()
    .flatMap((trip) => {
      const t = trip as unknown as WithCountries;
      return [...(t.countries ?? []), ...(t.auto_countries ?? [])];
    });

  // «Da fare prima di partire»: dai dati già inseriti (decifrati qui, sul server, e mai mostrati: restano solo i promemoria)
  const todoClients: TodoClient[] = (myClientRows || []).map((r) => {
    const dec = (v: string | null) => {
      try {
        return decryptField(v);
      } catch {
        return null;
      }
    };
    return { id: r.id, passport_number: dec(r.passport_number), passport_expiry: dec(r.passport_expiry), id_card_number: dec(r.id_card_number), id_card_expiry: dec(r.id_card_expiry) };
  });
  const todo = buildClientTodo(todoClients, typedTrips as unknown as TodoTrip[], today, locale.startsWith("en") ? "en" : "it");

  return (
    <div>
      {current && <TodayTripCard trip={current as unknown as Parameters<typeof TodayTripCard>[0]["trip"]} today={today} />}
      <div
        style={heroStyle}
        className={`relative mb-8 overflow-hidden rounded-3xl bg-gradient-to-br from-gr-primary to-gr-primary-soft px-5 py-7 text-white sm:px-7 sm:py-9 ${singleAgency?.logo_url ? "pr-20 sm:pr-24" : ""}`}
      >
        <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-gr-accent/25" />
        <p className="eyebrow !text-white/70">{firstName ? t("portal.hello", { name: firstName }) : t("portal.welcome")}</p>
        <h1 className="mt-2 text-3xl font-medium tracking-tight text-white sm:text-4xl">{t("portal.homeTitle")}</h1>
        <p className="mt-2 max-w-md text-sm text-white/80">
          {singleAgency?.agency_name
            ? t("portal.homeIntroAgency", { agency: singleAgency.agency_name })
            : t("portal.homeIntro")}
        </p>
        {singleAgency?.logo_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={singleAgency.logo_url}
            alt=""
            className="absolute right-4 top-4 h-12 w-12 rounded-xl sm:right-6 sm:top-6 bg-white/90 object-contain p-1.5"
          />
        )}
      </div>
      {ob && shouldShowWelcome(ob, startSteps, reopenStart) && (
        <WelcomeZefiro
          steps={startSteps}
          reopen={reopenStart}
          labels={{
            hello: firstName ? t("portal.start.hello", { name: firstName }) : t("portal.start.helloAnon"),
            intro: t("portal.start.intro"),
            explain: t("portal.start.explain"),
            cta: t("portal.start.title"),
            listDone: t("portal.start.listDone"),
            listAgain: t("portal.start.listAgain"),
            skip: t("portal.start.skip"),
            close: t("portal.start.hide"),
          }}
        />
      )}
      {ob && !shouldShowWelcome(ob, startSteps, reopenStart) && !progressOf(startSteps).complete && (
        <Link href="/client?iniziare=1" className="mb-6 inline-block text-xs font-medium text-gr-muted hover:text-gr-primary hover:underline">{t("portal.start.reopen")}</Link>
      )}
      <ClientTodoCard items={todo} title={t("todo.title")} hint={t("todo.hint")} />
      {pendingConfirms.length > 0 && (
        <TripConfirmCard
          trips={pendingConfirms}
          labels={{
            title: t("portal.confirm.title"),
            hint: t("portal.confirm.hint"),
            yes: t("portal.confirm.yes"),
            no: t("portal.confirm.no"),
            thanks: t("portal.confirm.thanks"),
            thanksNo: t("portal.confirm.thanksNo"),
            error: t("portal.confirm.error"),
            ask: t("portal.confirm.ask"),
            askNoAgency: t("portal.confirm.askNoAgency"),
          }}
        />
      )}
      <ClientTripsGrid
        trips={typedTrips}
        tripHref={(tripId) => `/client/trips/${tripId}`}
        emptyMessage={t("portal.emptyTrips")}
        emptyHint={t("portal.emptyHint")}
        locale={locale}
        labels={{
          confirmed: t("portal.tripConfirmed"),
          inPreparation: t("portal.tripInPreparation"),
          organizedBy: (agency) => t("portal.organizedBy", { agency }),
        }}
      />
      {typedTrips.length > 0 && <NextTripCard visited={[...new Set(visited)]} />}
    </div>
  );
}
