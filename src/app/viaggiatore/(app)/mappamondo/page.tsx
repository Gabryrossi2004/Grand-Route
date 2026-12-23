import Link from "next/link";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { loadGlobeTrips } from "@/lib/globeTrips";
import GlobeLoader from "@/components/GlobeLoader";
import { countPhotosByCountry, latestPhotoByCountry } from "@/lib/actions/clientPhotos";
import { countJournalByPlace } from "@/lib/actions/clientJournal";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(TRAVELER_TEXTS)).t("globeTitle") };
}
// Le località si cercano in rete (in cache per 30 giorni): con molti viaggi serve qualche secondo
export const maxDuration = 60;

export default async function TravelerGlobePage() {
  const { t } = await getProTexts(TRAVELER_TEXTS);
  const supabase = await createClient();
  const user = await getCachedUser();
  const { data: tripRows } = await supabase
    .from("trips")
    .select("id, title, destination, start_date, end_date")
    .eq("owner_id", user?.id ?? "")
    .order("start_date", { ascending: false, nullsFirst: false });
  const [trips, photoCounts, photoThumbs, placeNotes] = await Promise.all([
    loadGlobeTrips(supabase, (tripRows as { id: string; title: string; destination: string | null; start_date: string | null; end_date: string | null }[]) ?? []),
    countPhotosByCountry(),
    latestPhotoByCountry(),
    countJournalByPlace(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("globeTitle")}</h1>
        <p className="mt-1 max-w-xl text-sm text-slate-600">
          {t("globeIntro")}
        </p>
      </div>
      {trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-sm text-slate-600">
          {t("globeEmpty")}{" "}
          <Link href="/viaggiatore/nuovo" className="font-medium text-gr-primary underline">
            {t("createTrip")}
          </Link>
        </div>
      ) : (
        <GlobeLoader trips={trips} userId={user?.id ?? ""} photoCounts={photoCounts} photoThumbs={photoThumbs} placeNotes={placeNotes} />
      )}
    </div>
  );
}
