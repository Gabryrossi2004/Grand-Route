import { fetchAll } from "@/lib/fetchAll";
import AskMappamondo from "@/components/AskMappamondo";
import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { fillMissingCountries } from "@/lib/tripCountries";
import AgencyGlobeView, { type AgencyTrip } from "@/components/AgencyGlobeView";
import { fetchLetterhead } from "@/lib/letterhead";
import { companyIdOf } from "@/lib/team";
import { getProTexts } from "@/lib/i18n/server";
import Bold from "@/lib/i18n/Bold";
import { ATLAS_TEXTS } from "@/components/atlas.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(ATLAS_TEXTS);
  return { title: t("title") };
}

// La prima apertura ricava i paesi dei viaggi dalle località degli itinerari (poi restano salvati),
// e la scheda paese con Zefiro richiede qualche secondo.
export const maxDuration = 60;

const PER_LOAD = 30; // viaggi da analizzare per apertura (gli altri alla successiva)

type TripRow = {
  id: string;
  title: string;
  destination: string | null;
  start_date: string | null;
  end_date: string | null;
  countries: string[] | null;
  auto_countries: string[] | null;
  itinerary_stage: string | null;
  approval_status: string | null;
  clients: { full_name: string | null } | null;
};

export default async function AgencyGlobePage() {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti");
  const companyId = await companyIdOf(user.id);
  const { t } = await getProTexts(ATLAS_TEXTS);
  const supabase = await createClient();

  let rows: TripRow[];
  try {
    rows = await fetchAll<TripRow>((from, to) =>
      supabase
        .from("trips")
        .select("id, title, destination, start_date, end_date, countries, auto_countries, itinerary_stage, approval_status, clients(full_name)")
        .eq("owner_id", companyId)
        .order("start_date", { ascending: false, nullsFirst: false })
        .order("id")
        .range(from, to),
    );
  } catch (error) {
    console.error("[mappamondo agenzia]", (error as Error).message);
    return (
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <Bold text={t("needs0045")} />
        </div>
      </div>
    );
  }

  // Paesi ricavati dall'itinerario: si calcolano solo quelli mancanti (poi restano salvati
  // e si azzerano da soli quando l'itinerario cambia)
  await fillMissingCountries(supabase, rows, PER_LOAD);
  const pending = rows.filter((r) => r.auto_countries === null).length;

  // Incassi: un viaggio è "saldato" quando ha incassi registrati e sono tutti pagati
  const { data: payments } = await supabase.from("trip_payments").select("trip_id, amount, paid_date, trips!inner(owner_id)").eq("trips.owner_id", companyId).eq("direction", "incasso").limit(20000);
  const byTrip = new Map<string, { total: number; paid: number; open: number }>();
  for (const p of (payments ?? []) as { trip_id: string; amount: number | string; paid_date: string | null }[]) {
    const e = byTrip.get(p.trip_id) ?? { total: 0, paid: 0, open: 0 };
    const amount = Number(p.amount) || 0;
    e.total += amount;
    if (p.paid_date) e.paid += amount;
    else e.open += 1;
    byTrip.set(p.trip_id, e);
  }

  const trips: AgencyTrip[] = rows.map((r) => {
    const pay = byTrip.get(r.id);
    const countries = [...new Set([...(r.countries ?? []), ...(r.auto_countries ?? [])].map((c) => c.toUpperCase()))];
    return {
      id: r.id,
      title: r.title,
      client: r.clients?.full_name ?? null,
      from: r.start_date,
      countries,
      confirmed: r.itinerary_stage === "finale" || r.approval_status === "approved",
      paid: !!pay && pay.total > 0 && pay.open === 0,
      value: pay?.total ?? 0,
    };
  });

  const head = await fetchLetterhead(supabase, companyId);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          <Bold text={t("intro")} />
        </p>
      </div>
      <AgencyGlobeView trips={trips} pending={pending} head={head} />
      <div className="max-w-2xl">
        <AskMappamondo />
      </div>
    </div>
  );
}
