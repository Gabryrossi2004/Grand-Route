import { createClient, getCachedUser } from "@/lib/supabase/server";
import { loadGlobeTrips } from "@/lib/globeTrips";
import GlobeLoader from "@/components/GlobeLoader";
import { CLIENT_TEXTS } from "@/app/client/client.texts";
import { getTexts } from "@/lib/i18n/server";
import { countPhotosByCountry, latestPhotoByCountry } from "@/lib/actions/clientPhotos";
import { countJournalByPlace } from "@/lib/actions/clientJournal";
import { clientTripRows, myClientRows } from "@/lib/clientTrips";

// Le località si cercano in rete (in cache per 30 giorni): con molti viaggi serve qualche secondo
export const maxDuration = 60;

export default async function ClientGlobePage() {
  const { t } = await getTexts(CLIENT_TEXTS);
  const supabase = await createClient();
  const user = await getCachedUser();

  const clientIds = (await myClientRows<{ id: string }>(supabase, user?.id, "id")).map((c) => c.id);

  const tripRows = await clientTripRows<{ id: string; title: string; destination: string | null; start_date: string | null; end_date: string | null }>(
    supabase,
    "id, title, destination, start_date, end_date",
    clientIds,
  );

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
          {t("globeEmpty")}
        </div>
      ) : (
        <GlobeLoader trips={trips} userId={user?.id ?? ""} photoCounts={photoCounts} photoThumbs={photoThumbs} placeNotes={placeNotes} />
      )}
    </div>
  );
}
