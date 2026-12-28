import Link from "next/link";
import { agencyIncome, agencyTrips, fetchAll } from "@/lib/fetchAll";
import ZefiroBriefing from "@/components/ZefiroBriefing";
import { redirect } from "next/navigation";
import ContactTodayCard from "@/components/ContactTodayCard";
import { Suspense } from "react";
import DepartureCalendar from "@/components/DepartureCalendar";
import { buildAccountingBriefing, buildBriefing, buildSetupBriefing, type AccountingBriefingData, type SetupData } from "@/lib/agencyBriefing";
import { riconfermaDays } from "@/lib/opsSheet";
import { romeToday } from "@/lib/destinationInfo";
import { preflightBriefing } from "@/lib/briefingPreflight";
import { Plane, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import type { Trip, TripChecklistItem } from "@/lib/types";
import { formatEuro } from "@/lib/price";
import { tripTotal } from "@/lib/tripMoney";
import { agencyMoney } from "@/lib/tripMoneyData";
import { agencyCallbacks, agencySales } from "@/lib/salesData";
import { repliesToRead } from "@/lib/reconfirm/unread";
import { buildQuotes } from "@/lib/salesPhase";
import { quotesBriefing } from "@/lib/quotesBriefing";
import RottaCard from "@/components/RottaCard";
import { isModuleOn } from "@/lib/modules";
import WelcomeBonusBanner from "@/components/WelcomeBonusBanner";
import { welcomeBonus } from "@/lib/welcomeBonus";
import type { RottaSummary } from "@/lib/rotta";
import { getProTexts } from "@/lib/i18n/server";
import { HOME_TEXTS } from "./home.texts";

function dateLabel(value: string, locale: string) {
  return new Date(value).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" });
}

export default async function DashboardHomePage({ searchParams }: { searchParams: Promise<{ iniziare?: string; vista?: string }> }) {
  const supabase = await createClient();
  const team = await getTeamContext();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = team?.companyId ?? "";
  const isMember = team?.isMember ?? false;
  const sp = await searchParams;
  const { t, locale, lang } = await getProTexts(HOME_TEXTS);
  // La vecchia lista «Per iniziare» è stata sostituita dal giro guidato: i vecchi collegamenti aprono il giro
  if (sp.iniziare) redirect("/dashboard?giro=1");

  const [{ data: trips }, { count: clientsCount }, { data: companyPrefs }] = await Promise.all([
    agencyTrips<Trip>(supabase, companyId, "*"),
    supabase
      .from("clients")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", companyId),
    supabase.from("profiles").select("ai_preferences").eq("id", companyId).maybeSingle(),
  ]);
  // Funzioni spente dall'agenzia (Impostazioni → Funzioni del gestionale): il briefing non ne parla
  const prefs = (companyPrefs as { ai_preferences?: unknown } | null)?.ai_preferences;
  const opsOn = isModuleOn(prefs, "operativo");
  const partnerOn = isModuleOn(prefs, "partner");

  const allTrips = trips;
  // Con un team il briefing di Zefiro può guardare solo i viaggi che segui tu («I miei viaggi») oppure tutti.
  // Di base: i colleghi vedono i propri, i titolari tutti.
  const teamPeople = await getTeamPeople();
  const hasTeam = Boolean(team) && teamPeople.length > 1;
  const briefingView: "miei" | "tutti" = !hasTeam ? "tutti" : sp.vista === "tutti" ? "tutti" : sp.vista === "miei" ? "miei" : team?.isTitolare ? "tutti" : "miei";
  const focusTrips = hasTeam && briefingView === "miei" ? allTrips.filter((trip) => trip.assigned_to === team?.userId) : allTrips;
  const focusIds = new Set(focusTrips.map((trip) => trip.id));

  // Riconferme ai fornitori ancora aperte (scheda operativa; niente se la tabella non c'è ancora):
  // parte insieme alle altre richieste, non dopo, per non allungare l'attesa.
  const reconfirmDays = riconfermaDays(romeToday());
  const [{ data: pendingItems }, { data: paidIncome }, { data: unreadClientMessages }, { data: dueIncome }, { data: briefingClients }, { data: openReconfirm }, { data: accounting }, { data: me }, { data: rotta }, { data: setup }, sales, supplierReplies, money, callbacks] = await Promise.all([
    allTrips.length
      ? supabase
          .from("trip_checklist_items")
          .select("*, trips!inner(title, owner_id)")
          .eq("trips.owner_id", companyId)
          .eq("done", false)
          .order("created_at", { ascending: true })
          .limit(8)
      : Promise.resolve({ data: [] }),
    allTrips.length
      ? agencyIncome(supabase, companyId)
      : Promise.resolve({ data: [] }),
    // Messaggi dei clienti non ancora letti (se la tabella non c'è, resta vuoto)
    allTrips.length
      ? supabase
          .from("trip_messages")
          .select("trip_id, trips!inner(owner_id)")
          .eq("trips.owner_id", companyId)
          .eq("author_role", "client")
          .is("read_at", null)
      : Promise.resolve({ data: [] }),
    // Pagamenti da incassare, per il briefing di Zefiro
    allTrips.length
      ? supabase
          .from("trip_payments")
          .select("trip_id, amount, due_date, paid_date, direction, trips!inner(owner_id)")
          .eq("trips.owner_id", companyId)
          .is("paid_date", null)
          .not("due_date", "is", null)
      : Promise.resolve({ data: [] }),
    // Clienti dei viaggi (per sapere se mancano i documenti d'identità)
    allTrips.some((trip) => trip.client_id)
      ? fetchAll((from, to) =>
          supabase
            .from("clients")
            .select("id, full_name, id_card_number, passport_number, passport_expiry, date_of_birth")
            .eq("owner_id", companyId)
            .order("id")
            .range(from, to),
        ).then((data) => ({ data }), () => ({ data: [] }))
      : Promise.resolve({ data: [] }),
    opsOn
      ? supabase
          .from("ops_rows")
          .select("supplier, status")
          .eq("owner_id", companyId)
          .in("service_date", reconfirmDays)
          .neq("supplier", "")
          .not("status", "in", "(riconfermato,cancellato)")
          .limit(2000)
      : Promise.resolve({ data: [] }),
    // Fatture e ordini tra partner per la colonna «Contabilità» (vuoto se la migrazione 0068 non c'è ancora)
    // (rete Partner: per ora solo del fondatore)
    isMember || !partnerOn ? Promise.resolve({ data: null }) : supabase.rpc("network_accounting_briefing"),
    supabase.from("profiles").select("full_name, created_at").eq("id", team?.userId ?? "").maybeSingle(),
    // Sconto Rotta (vuoto se la migrazione 0073 non c'è ancora): riguarda il piano, lo vedono i titolari
    team && !team.isTitolare ? Promise.resolve({ data: null }) : supabase.rpc("rotta_summary"),
    // Impostazioni dell'agenzia ancora da completare (logo, termini, numero SOS): le ricorda il briefing al titolare
    isMember ? Promise.resolve({ data: null }) : supabase.from("profiles").select("logo_url, terms_and_conditions, emergency_phone").eq("id", companyId).maybeSingle(),
    // Fasi dei preventivi scelte a mano (vuoto se la migrazione 0108 non c'è ancora)
    agencySales(supabase, companyId),
    // Risposte dei fornitori alle riconferme che Zefiro ha lasciato da leggere
    opsOn ? repliesToRead(supabase, companyId) : Promise.resolve(0),
    // Totali interni delle pratiche (vuoto se la migrazione 0114 non c'è ancora)
    agencyMoney(supabase, companyId),
    // Giorni scelti per richiamare i clienti (vuoto se la migrazione 0116 non c'è ancora)
    agencyCallbacks(supabase, companyId),
  ]);
  const rottaSummary = (rotta as RottaSummary | null) ?? null;
  // Il bonus di benvenuto è dell'agenzia: un collaboratore non lo vede
  const bonus = isMember ? null : welcomeBonus((me as { created_at?: string } | null)?.created_at);

  const reconfirmRows = (openReconfirm as { supplier: string; status: string }[] | null) ?? [];

  const briefing = buildBriefing({
    reconfirm: {
      services: reconfirmRows.length,
      suppliers: new Set(reconfirmRows.map((r) => r.supplier.trim().toLowerCase())).size,
      label:
        reconfirmDays.length > 1
          ? reconfirmDays
              .map((d) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { weekday: "long" }))
              .join(", ")
              .replace(/, (?=[^,]*$)/, lang === "en" ? " and " : " e ")
          : lang === "en"
            ? "tomorrow"
            : "domani",
    },
    supplierReplies,
    today: romeToday(),
    lang,
    trips: focusTrips,
    payments: ((dueIncome as { trip_id: string; amount: number; due_date: string | null; paid_date: string | null; direction: string }[] | null) ?? []).filter((p) => focusIds.has(p.trip_id)),
    clients:
      (briefingClients as {
        id: string;
        full_name: string;
        id_card_number: string | null;
        passport_number: string | null;
        passport_expiry: string | null;
        date_of_birth: string | null;
      }[] | null) ?? [],
  });
  briefing.push(...buildAccountingBriefing(accounting as AccountingBriefingData | null, romeToday(), lang));
  // Controlli automatici (gratis) sui viaggi che partono nelle prossime 3 settimane
  briefing.push(...(await preflightBriefing(supabase, focusTrips, romeToday(), lang === "en" ? "en" : "it").catch(() => [])));
  // Preventivi inviati o in trattativa, fermi da qualche giorno
  briefing.push(
    ...quotesBriefing(
      buildQuotes({ trips: focusTrips, sales, income: (paidIncome as { trip_id: string; paid_date: string }[] | null) ?? [], clients: new Map(((briefingClients as { id: string; full_name: string }[] | null) ?? []).map((c) => [c.id, c.full_name])), money, callbacks, today: romeToday() }).quotes,
      lang === "en" ? "en" : "it",
      romeToday(),
    ),
  );
  briefing.push(...buildSetupBriefing(setup as SetupData | null, lang));
  const romeHour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Rome" }));

  const unreadByTrip = new Map<string, number>();
  for (const row of (unreadClientMessages as { trip_id: string }[] | null) ?? []) {
    unreadByTrip.set(row.trip_id, (unreadByTrip.get(row.trip_id) ?? 0) + 1);
  }
  // Viaggi che aspettano qualcosa dal cliente o dall'agenzia: prima quelli in cui
  // il cliente ha chiesto modifiche o scritto, poi quelli in attesa di risposta.
  const clientAttention = allTrips
    .map((trip) => ({
      trip,
      unread: unreadByTrip.get(trip.id) ?? 0,
      status: trip.itinerary_stage === "finale" ? "none" : (trip.approval_status ?? "none"),
    }))
    .filter((item) => item.unread > 0 || item.status === "changes_requested" || item.status === "pending")
    .sort((a, b) => {
      const rank = (x: typeof a) => (x.status === "changes_requested" ? 0 : x.unread > 0 ? 1 : 2);
      return rank(a) - rank(b);
    })
    .slice(0, 8);

  const incassatoReale = ((paidIncome as { amount: number }[] | null) || []).reduce(
    (sum, payment) => sum + payment.amount,
    0,
  );

  const publishedCount = allTrips.filter((trip) => trip.is_published).length;
  const draftCount = allTrips.length - publishedCount;

  const estimatedRevenue = allTrips.reduce((sum, trip) => {
    return sum + (tripTotal(trip, money.get(trip.id)) ?? 0);
  }, 0);

  const todayStr = new Date().toISOString().slice(0, 10);
  const upcomingTrips = allTrips
    .filter((trip) => trip.start_date && trip.start_date >= todayStr)
    .sort((a, b) => (a.start_date! < b.start_date! ? -1 : 1))
    .slice(0, 6);

  const stats = [
    { label: t("statPublished"), value: publishedCount },
    { label: t("statDrafts"), value: draftCount },
    { label: t("statClients"), value: clientsCount ?? 0 },
    { label: t("statRevenue"), value: formatEuro(estimatedRevenue, locale) },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{t("title")}</h1>
        </div>
        <Link href="/dashboard/statistiche" className="rounded-full border border-gr-line bg-white px-4 py-1.5 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          {t("stats")}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-0 rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-4 shadow-sm sm:p-5">
            <p className="truncate font-[family-name:var(--font-display)] text-xl font-medium text-gr-primary min-[420px]:text-2xl sm:text-3xl">{stat.value}</p>
            <p className="mt-1 text-sm text-slate-500">{stat.label}</p>
          </div>
        ))}

        {/* L'incassato reale è il dato più importante (soldi già confermati, non
            una stima): unico riquadro pieno invece delle schede chiare uguali. */}
        <div className="col-span-2 rounded-2xl bg-gr-primary p-4 shadow-sm shadow-gr-primary/30 sm:p-5 lg:col-span-1">
          <p className="font-[family-name:var(--font-display)] text-2xl font-medium text-white sm:text-3xl">
            {formatEuro(incassatoReale, locale)}
          </p>
          <p className="mt-1 text-sm text-[#cbbfa6]">{t("received")}</p>
        </div>
      </div>

      {bonus && <WelcomeBonusBanner bonus={bonus} />}

      <ZefiroBriefing items={briefing} hour={romeHour} view={hasTeam ? briefingView : undefined} lang={lang} />

      <Suspense fallback={null}>
        <ContactTodayCard ownerId={companyId} trips={allTrips} />
      </Suspense>

      {clientAttention.length > 0 && (
        <section className="rounded-2xl border border-gr-accent bg-gradient-to-b from-[#fdf6e6] to-gr-cream p-5 shadow-sm">
          <h2 className="mb-3 border-b border-gr-line pb-3 text-xl font-medium text-gr-primary">{t("fromClients")}</h2>
          <ul className="flex flex-col gap-1">
            {clientAttention.map(({ trip, unread, status }) => (
              <li key={trip.id}>
                <Link
                  href={`/dashboard/trips/${trip.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-2 transition hover:bg-white/70"
                >
                  <span className="min-w-0 truncate font-medium text-gr-primary">{trip.title}</span>
                  <span className="flex items-center gap-2 text-xs">
                    {unread > 0 && (
                      <span className="rounded-full bg-gr-primary px-2 py-0.5 font-semibold text-white">
                        {t(unread === 1 ? "message_one" : "message_other", { n: unread })}
                      </span>
                    )}
                    {status === "changes_requested" && (
                      <span className="rounded-full bg-orange-100 px-2 py-0.5 font-semibold text-orange-800">
                        {t("changesRequested")}
                      </span>
                    )}
                    {status === "pending" && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                        {t("awaitingClient")}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section data-tour="departures" className="rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-5 shadow-sm">
          <h2 className="mb-3 border-b border-gr-line pb-3 text-xl font-medium text-gr-primary">{t("nextDepartures")}</h2>
          {upcomingTrips.length === 0 ? (
            <p className="text-sm text-slate-500">{t("noDepartures")}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {upcomingTrips.map((trip) => (
                <li key={trip.id}>
                  <Link
                    href={`/dashboard/trips/${trip.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 transition hover:bg-gr-cream"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{trip.title}</span>
                      {trip.destination && (
                        <span className="block truncate text-xs text-slate-500">{trip.destination}</span>
                      )}
                    </span>
                    <span className="shrink-0 whitespace-nowrap text-xs font-medium capitalize text-slate-500">
                      {dateLabel(trip.start_date!, locale)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <a href="#calendario" className="mt-3 inline-block text-xs font-medium text-gr-primary hover:underline">
            {t("fullCalendar")}
          </a>
        </section>

        <section className="rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-5 shadow-sm">
          <h2 className="mb-3 border-b border-gr-line pb-3 text-xl font-medium text-gr-primary">{t("reminders")}</h2>
          {!pendingItems || pendingItems.length === 0 ? (
            <p className="text-sm text-slate-500">{t("noReminders")}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {(pendingItems as (TripChecklistItem & { trips: { title: string } | null })[]).map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/dashboard/trips/${item.trip_id}`}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 transition hover:bg-gr-cream"
                  >
                    <span className="min-w-0 truncate text-sm text-slate-700">{item.label}</span>
                    {item.trips?.title && (
                      <span className="shrink-0 truncate text-xs text-slate-500">{item.trips.title}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section id="calendario" data-tour="calendar" className="scroll-mt-24">
        <h2 className="mb-1 text-xl font-medium text-gr-primary">{t("calendarTitle")}</h2>
        <p className="mb-4 text-sm text-slate-500">{t("calendarIntro")}</p>
        <DepartureCalendar trips={allTrips} />
      </section>

      {allTrips.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Plane size={24} className="mx-auto mb-2 text-slate-300" />
          <p className="text-slate-500">{t("empty")}</p>
          <Link href="/dashboard/trips/new" className="mt-2 inline-block text-sm font-medium text-gr-primary hover:underline">
            {t("createFirst")}
          </Link>
        </div>
      )}

      {/* Sconto Rotta e inviti in fondo: prima il lavoro di oggi, poi il resto */}
      {rottaSummary && <RottaCard s={rottaSummary} />}

      {!isMember && (
        <Link
          href="/dashboard/invita"
          className="flex items-center gap-3 rounded-2xl border border-gr-line bg-white px-4 py-3 text-sm text-gr-primary shadow-sm transition hover:bg-gr-cream"
        >
          <Users size={20} className="shrink-0 text-gr-accent-strong" aria-hidden />
          <span><strong>{t("inviteStrong")}</strong> {t("inviteText")}</span>
        </Link>
      )}
    </div>
  );
}
