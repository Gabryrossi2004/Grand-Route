import { createClient, getCachedUser } from "@/lib/supabase/server";
import { loadGlobeTrips } from "@/lib/globeTrips";
import GlobeLoader from "@/components/GlobeLoader";
import { countPhotosByCountry, latestPhotoByCountry } from "@/lib/actions/clientPhotos";
import { countJournalByPlace } from "@/lib/actions/clientJournal";
import { clientTripRows } from "@/lib/clientTrips";

// Le località si cercano in rete (in cache per 30 giorni): con molti viaggi serve qualche secondo
export const maxDuration = 60;

export default async function ClientGlobePage() {
  const supabase = await createClient();
  const user = await getCachedUser();

  const { data: myClients } = await supabase.from("clients").select("id").eq("user_id", user?.id ?? "");
  const clientIds = (myClients ?? []).map((c) => c.id as string);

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
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">Il tuo mappamondo</h1>
        <p className="mt-1 max-w-xl text-sm text-slate-600">
          I paesi dove sei stato diventano d&apos;oro e la linea tratteggiata segue il percorso dei tuoi viaggi. Trascina per girare il globo, pizzica per ingrandire, tocca un paese o un luogo qui sotto: si apre la bacheca dei ricordi, con le tue foto e il tuo diario di viaggio. In alto a sinistra scegli l&apos;aspetto: carta d&apos;epoca oppure mappamondo fisico.
        </p>
      </div>
      {trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-sm text-slate-600">
          Qui comparirà il mappamondo dei tuoi viaggi non appena la tua agenzia ne preparerà uno per te.
        </div>
      ) : (
        <GlobeLoader trips={trips} userId={user?.id ?? ""} photoCounts={photoCounts} photoThumbs={photoThumbs} placeNotes={placeNotes} />
      )}
    </div>
  );
}
