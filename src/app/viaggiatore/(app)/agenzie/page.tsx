import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { loadMyAgencyRequests, loadShowcaseAgencies } from "@/lib/travelerAgencies";
import { countryOptions, flagOf, nameItOfCode, namesOf } from "@/lib/geo/countryCodes";
import MyAgencyRequests from "@/components/MyAgencyRequests";
import { ShowcaseAgencyCard } from "@/components/ShowcaseAgency";

export const metadata = { title: "Agenzie di viaggio" };

const norm = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Vetrina delle agenzie per chi viaggia da solo: si cerca per paese (anche senza aver creato un viaggio) e per città
export default async function TravelerAgenciesPage({ searchParams }: { searchParams: Promise<{ paese?: string; citta?: string }> }) {
  const sp = await searchParams;
  const country = sp.paese && /^[A-Za-z]{2}$/.test(sp.paese) && namesOf(sp.paese).length ? sp.paese.toUpperCase() : null;
  const city = String(sp.citta ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const [agencies, requests] = await Promise.all([loadShowcaseAgencies(supabase, country), loadMyAgencyRequests(supabase)]);
  const shown = (agencies ?? []).filter((a) => !city || norm(`${a.city ?? ""} ${a.address ?? ""}`).includes(norm(city)));
  const qs = (id: string) => `/viaggiatore/agenzie/${id}${country ? `?paese=${country}` : ""}`;
  const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">Agenzie di viaggio</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Hai in mente un paese? Un&apos;agenzia ti prepara il viaggio su misura, prenota voli e hotel e ti segue mentre sei via, con le tutele del pacchetto turistico.
          Scrivile anche se non hai ancora un itinerario.
        </p>
      </div>

      <form className="grid gap-2 rounded-2xl border border-gr-line bg-white p-3 sm:grid-cols-[1fr_1fr_auto]" action="/viaggiatore/agenzie">
        <select name="paese" defaultValue={country ?? ""} aria-label="Paese" className={field}>
          <option value="">Tutti i paesi</option>
          {countryOptions().map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="citta" defaultValue={city} placeholder="Città dell'agenzia (facoltativa)" aria-label="Città" className={field} />
        <button type="submit" className="flex items-center justify-center gap-1.5 rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
          <Search size={15} /> Cerca
        </button>
      </form>

      <MyAgencyRequests requests={requests} />

      {agencies === null ? (
        <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per usare la vetrina serve l&apos;aggiornamento del database (migrazione 0093, Supabase → SQL Editor).</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-sm text-slate-600">
          {agencies.length === 0 ? "Le agenzie stanno arrivando: riprova tra qualche giorno." : "Nessuna agenzia in questa città: prova a togliere la città o a cercarne una vicina."}
        </p>
      ) : (
        <>
          {country && (
            <p className="text-sm text-slate-600">
              {flagOf(country)} Prima le agenzie specializzate in <strong>{nameItOfCode(country)}</strong>.
            </p>
          )}
          <ul className="grid gap-4 sm:grid-cols-2">
            {shown.map((a) => (
              <li key={a.id}>
                <ShowcaseAgencyCard agency={a} href={qs(a.id)} country={country} />
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">L&apos;ordine delle agenzie cambia ogni giorno, per essere giusti con tutte. Prima compaiono le specialiste del paese che cerchi.</p>
        </>
      )}
    </div>
  );
}
