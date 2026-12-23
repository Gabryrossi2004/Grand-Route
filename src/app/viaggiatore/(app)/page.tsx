import Link from "next/link";
import { CalendarDays, MapPin, Plus, Store } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTravelerAllowance } from "@/lib/travelerAi";
import WelcomeZefiro from "@/components/WelcomeZefiro";
import { englishWelcomeLabels } from "@/lib/welcomeLabels";
import Bold from "@/lib/i18n/Bold";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";
import { progressOf, shouldShowWelcome, travelerStepsIn, type OnboardingStatus } from "@/lib/onboarding";

type TripRow = { id: string; title: string; destination: string | null; start_date: string | null; end_date: string | null };

export default async function TravelerHomePage({ searchParams }: { searchParams: Promise<{ iniziare?: string }> }) {
  const { t: tx, lang, locale } = await getProTexts(TRAVELER_TEXTS);
  const shortDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const user = await getCachedUser();
  const supabase = await createClient();
  const reopenStart = Boolean((await searchParams).iniziare);
  const [{ data }, allowance, { data: profile }, { data: onboarding }] = await Promise.all([
    supabase.from("trips").select("id, title, destination, start_date, end_date").eq("owner_id", user?.id ?? "").order("created_at", { ascending: false }),
    getTravelerAllowance(),
    supabase.from("profiles").select("full_name").eq("id", user?.id ?? "").maybeSingle(),
    supabase.rpc("onboarding_status"),
  ]);
  const ob = (onboarding as OnboardingStatus | null) ?? null;
  const steps = ob ? travelerStepsIn(ob, lang) : [];
  const showWelcome = ob ? shouldShowWelcome(ob, steps, reopenStart) : false;
  const trips = (data as TripRow[] | null) ?? [];
  const first = String(profile?.full_name ?? "").split(" ")[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{first ? tx("hello", { name: first }) : tx("yourTrips")}</h1>
          <p className="mt-1 text-sm text-slate-600">{tx("whereTo")}</p>
        </div>
        <Link href="/viaggiatore/nuovo" className="flex items-center gap-1.5 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-gr-primary-dark">
          <Plus size={16} /> {tx("newTrip")}
        </Link>
      </div>

      {showWelcome && <WelcomeZefiro steps={steps} name={first || undefined} reopen={reopenStart} labels={lang === "en" ? englishWelcomeLabels(first || undefined) : undefined} />}
      {ob && !showWelcome && !progressOf(steps).complete && (
        <Link href="/viaggiatore?iniziare=1" className="text-xs font-medium text-gr-muted hover:text-gr-primary hover:underline">{tx("reviewSteps")}</Link>
      )}

      {trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center">
          <p className="text-lg font-semibold text-gr-primary">{tx("firstTrip")}</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            {tx("firstTripText")}
          </p>
          <Link href="/viaggiatore/nuovo" className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            <Plus size={16} /> {tx("createFirst")}
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {trips.map((t) => (
            <li key={t.id}>
              <Link href={`/viaggiatore/viaggi/${t.id}`} className="block rounded-2xl border border-gr-line bg-white p-4 shadow-sm transition hover:border-gr-accent hover:shadow-md">
                <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">{t.title}</p>
                {t.destination && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
                    <MapPin size={14} className="text-gr-accent-strong" /> {t.destination}
                  </p>
                )}
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <CalendarDays size={14} className="text-gr-accent-strong" />
                  {t.start_date ? `${shortDate(t.start_date)}${t.end_date ? ` – ${shortDate(t.end_date)}` : ""}` : tx("datesTbd")}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* La vetrina delle agenzie: anche per chi ha in mente solo il paese */}
      <Link
        href="/viaggiatore/agenzie"
        className="flex items-start gap-3 rounded-2xl border border-gr-primary/30 bg-white p-4 shadow-sm transition hover:border-gr-primary hover:shadow-md"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gr-primary text-white">
          <Store size={19} />
        </span>
        <span className="min-w-0 text-sm text-slate-700">
          <strong className="block text-gr-primary">{tx("adventure")}</strong>
          {tx("adventureText")}
        </span>
      </Link>

      {allowance.traveler && allowance.available && (
        <p className="rounded-2xl border border-gr-line bg-white/70 px-4 py-3 text-xs text-slate-600">
          <Bold text={tx("allowance", { left: allowance.left, total: allowance.total })} />
        </p>
      )}
    </div>
  );
}
