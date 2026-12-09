import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import SubmitButton from "@/components/SubmitButton";
import CountryChips from "./CountryChips";
import { saveTravelerListing } from "./actions";
import TravelerPhotos from "./TravelerPhotos";

export const metadata = { title: "Vetrina per i viaggiatori" };

export default async function TravelerListingPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const { saved, error: err } = await searchParams;
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const { data: profile, error } = await supabase.from("profiles").select("*").eq("id", companyId).maybeSingle();
  const ready = !error && profile && "traveler_listing" in profile;
  const listing = Boolean((profile as { traveler_listing?: boolean } | null)?.traveler_listing);
  const blurb = (profile as { traveler_blurb?: string | null } | null)?.traveler_blurb ?? "";
  const countries = ((profile as { traveler_countries?: string[] | null } | null)?.traveler_countries ?? []) as string[];
  const extra = (profile ?? {}) as { traveler_city?: string | null; traveler_address?: string | null; traveler_cover?: string | null; traveler_gallery?: string[] | null };
  const photosReady = Boolean(profile && "traveler_gallery" in profile);
  // città e copertina della vetrina nella Rete: si usano se qui mancano
  const { data: net } = await supabase.from("network_profiles").select("city, cover_path, status").eq("user_id", companyId).maybeSingle();
  const netVerified = (net as { status?: string } | null)?.status === "verificato";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <Link href="/dashboard/settings" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} /> Impostazioni
        </Link>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">Vetrina per i viaggiatori</h1>
        <p className="mt-1 text-sm text-slate-600">
          Chi organizza da solo con l&apos;app Grand Route trova le agenzie nella voce <strong>«Agenzie»</strong>: può chiederti un preventivo anche solo con l&apos;idea (paese,
          periodo, persone, budget) oppure mandarti il suo itinerario. Le richieste arrivano in <strong>Clienti → Nuove richieste</strong>; se c&apos;è un itinerario, ne trovi
          una <strong>copia</strong> già pronta tra i tuoi viaggi. Una richiesta <strong>in esclusiva</strong> è solo per te per 7 giorni; altrimenti vedi a quante altre
          agenzie è stata mandata (mai quali). I clienti delle agenzie non vedono questo elenco.
        </p>
      </div>

      {!ready && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per attivare questa sezione serve l&apos;aggiornamento del database 0060 (Supabase → SQL Editor).</p>}
      {saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Salvato.</p>}
      {err === "nome" && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per comparire in elenco scrivi prima il nome dell&apos;agenzia in Impostazioni.</p>}
      {err === "titolare" && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">La vetrina dell&apos;agenzia la cambia il titolare.</p>}
      {err === "db" && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Non sono riuscito a salvare. Riprova.</p>}

      <form action={saveTravelerListing} className="flex flex-col gap-4 rounded-2xl border border-gr-line bg-white p-5">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
          <input type="checkbox" name="listing" defaultChecked={listing} className="h-4 w-4" />
          Mostra la mia agenzia nell&apos;elenco dei viaggiatori
        </label>
        <label className="text-sm text-slate-700">
          Presentazione (cosa fai meglio, per chi lavori)
          <textarea
            name="blurb"
            rows={4}
            maxLength={600}
            defaultValue={blurb}
            placeholder="Es. Agenzia di Roma specializzata in viaggi di nozze e Asia. Rispondiamo entro un giorno lavorativo."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </label>
        {photosReady && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-700">
              Città
              <input
                name="city"
                maxLength={80}
                defaultValue={extra.traveler_city ?? ""}
                placeholder={netVerified && (net as { city?: string } | null)?.city ? `Dalla Rete: ${(net as { city?: string }).city}` : "Es. Roma"}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
              />
            </label>
            <label className="text-sm text-slate-700">
              Indirizzo del punto vendita (facoltativo)
              <input
                name="address"
                maxLength={200}
                defaultValue={extra.traveler_address ?? ""}
                placeholder="Es. Via Roma 12"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
              />
            </label>
            <p className="text-xs text-slate-500 sm:col-span-2">Con l&apos;indirizzo i viaggiatori vedono «Come arrivare» e possono venire a trovarti in agenzia.</p>
          </div>
        )}
        <div className="text-sm text-slate-700">
          <p className="mb-1">Paesi in cui sei specializzata (i viaggiatori diretti lì ti vedono per prima)</p>
          <CountryChips initial={countries} />
        </div>
        <p className="text-xs text-slate-500">
          I viaggiatori vedono nome, logo, colore, presentazione, paesi, città, indirizzo (se lo metti) e foto. Non vedono email e telefono: sono loro a scriverti, con il loro consenso.
        </p>
        <div>
          <SubmitButton pendingLabel="Salvo…" className="rounded-lg bg-gr-primary px-5 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            Salva
          </SubmitButton>
        </div>
      </form>

      {photosReady && (
        <TravelerPhotos
          userId={companyId}
          cover={extra.traveler_cover ?? null}
          gallery={extra.traveler_gallery ?? []}
          fallbackCover={netVerified ? ((net as { cover_path?: string | null } | null)?.cover_path ?? null) : null}
        />
      )}
    </div>
  );
}
