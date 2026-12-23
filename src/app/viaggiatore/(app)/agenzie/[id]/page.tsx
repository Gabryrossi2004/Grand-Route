import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { loadMyAgencyRequests, loadShowcaseAgencies } from "@/lib/travelerAgencies";
import { ShowcaseAgencyProfile } from "@/components/ShowcaseAgency";
import { matchLibrary } from "@/lib/libraryProposals";
import { namesOf } from "@/lib/geo/countryCodes";
import AgencyRequestForm, { type RequestTrip } from "@/components/AgencyRequestForm";
import MyAgencyRequests from "@/components/MyAgencyRequests";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("metaAgency") };
}

// Scheda di un'agenzia della vetrina: foto, presentazione, dove si trova e richiesta di preventivo
export default async function TravelerAgencyPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paese?: string }> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const country = sp.paese && /^[A-Za-z]{2}$/.test(sp.paese) && namesOf(sp.paese).length ? sp.paese.toUpperCase() : null;
  const { t: tx } = await getProTexts(TRAVELER_TEXTS);
  const user = await getCachedUser();
  const supabase = await createClient();
  const [agencies, requests, { data: tripRows }] = await Promise.all([
    loadShowcaseAgencies(supabase, null),
    loadMyAgencyRequests(supabase),
    supabase.from("trips").select("id, title, destination").eq("owner_id", user?.id ?? "").order("created_at", { ascending: false }).limit(30),
  ]);
  const agency = (agencies ?? []).find((a) => a.id === id);
  if (!agency) notFound();

  const trips: RequestTrip[] = ((tripRows as { id: string; title: string; destination: string | null }[] | null) ?? []).map((t) => {
    const m = t.destination ? matchLibrary(t.destination) : null;
    return { id: t.id, title: t.title, country: m?.kind === "country" ? m.key : null };
  });
  const mine = requests.filter((r) => r.agency_id === agency.id);

  return (
    <div className="flex flex-col gap-5">
      <Link href={`/viaggiatore/agenzie${country ? `?paese=${country}` : ""}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} /> {tx("allAgencies")}
      </Link>

      <ShowcaseAgencyProfile agency={agency} country={country} />

      <MyAgencyRequests requests={mine} title={tx("requestsToAgency")} />

      <section className="rounded-2xl border-2 border-gr-primary bg-white p-4 sm:p-6">
        <h2 className="mb-1 text-lg font-semibold text-gr-primary">{tx("askQuote")}</h2>
        <p className="mb-4 text-sm text-slate-600">{tx("askQuoteText")}</p>
        <AgencyRequestForm agency={{ id: agency.id, name: agency.name }} trips={trips} defaultCountry={country} defaultContact={user?.email ?? ""} />
      </section>
    </div>
  );
}
