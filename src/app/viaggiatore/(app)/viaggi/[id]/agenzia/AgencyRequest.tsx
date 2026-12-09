"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { flagOf } from "@/lib/geo/countryCodes";
import type { MyAgencyRequest, ShowcaseAgency } from "@/lib/travelerAgencies";
import AgencyRequestForm, { type RequestTrip } from "@/components/AgencyRequestForm";
import MyAgencyRequests from "@/components/MyAgencyRequests";

// «Fallo preparare da un'agenzia»: si sceglie un'agenzia della vetrina e le si manda una copia di questo viaggio
export default function AgencyRequest({
  trip,
  agencies,
  requests,
  defaultContact,
}: {
  trip: RequestTrip;
  agencies: ShowcaseAgency[] | null;
  requests: MyAgencyRequest[];
  defaultContact: string;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const formRef = useRef<HTMLElement>(null);

  // Sul telefono il modulo compare in fondo all'elenco: ci si porta lì appena si sceglie l'agenzia
  useEffect(() => {
    if (chosen) formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [chosen]);

  if (agencies === null) {
    return <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per usare questa funzione serve l&apos;aggiornamento del database (migrazione 0093, Supabase → SQL Editor).</p>;
  }
  const agency = agencies.find((a) => a.id === chosen) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border border-gr-line bg-white p-5">
        <h2 className="mb-1 font-semibold text-gr-primary">Fallo preparare da un&apos;agenzia</h2>
        <p className="text-sm text-slate-600">
          Un&apos;agenzia di viaggi può completare il tuo itinerario, prenotare voli e hotel e starti vicino durante il viaggio (assistenza, numero per le emergenze,
          tutele del pacchetto turistico). Le mandiamo una <strong>copia</strong> di questo itinerario: resta tuo e puoi continuare a modificarlo.
        </p>
      </section>

      <MyAgencyRequests requests={requests} title="Le tue richieste per questa destinazione" />

      {agencies.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-6 text-sm text-slate-600">Nessuna agenzia è ancora presente nell&apos;elenco. Ne arriveranno presto: riprova più avanti.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {agencies.map((a) => {
            const match = trip.country && a.countries.includes(trip.country);
            const on = a.id === chosen;
            return (
              <li key={a.id} className={`flex min-w-0 flex-col gap-2 rounded-2xl border bg-white p-4 ${on ? "border-gr-primary ring-2 ring-gr-primary/20" : "border-gr-line"}`}>
                <div className="flex min-w-0 items-center gap-3">
                  {a.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.logo} alt="" className="h-11 w-11 shrink-0 rounded-lg object-contain" />
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-lg font-semibold text-white" style={{ background: a.color }}>
                      {a.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gr-primary-ink">{a.name}</p>
                    {match && <p className="text-xs font-medium text-emerald-700">Specialista in questa destinazione</p>}
                    {a.city && (
                      <p className="flex items-center gap-1 text-xs text-slate-500">
                        <MapPin size={12} /> {a.city}
                      </p>
                    )}
                  </div>
                </div>
                {a.blurb && <p className="line-clamp-3 text-sm text-slate-600">{a.blurb}</p>}
                {a.countries.length > 0 && <p className="break-words text-sm">{a.countries.slice(0, 10).map((c) => flagOf(c)).join(" ")}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2">
                  <button
                    type="button"
                    onClick={() => setChosen(on ? null : a.id)}
                    className="w-fit rounded-full border border-gr-primary px-4 py-1.5 text-sm font-semibold text-gr-primary hover:bg-gr-primary hover:text-white"
                  >
                    {on ? "Annulla" : "Scegli questa agenzia"}
                  </button>
                  <Link href={`/viaggiatore/agenzie/${a.id}`} className="text-xs font-medium text-slate-500 hover:text-gr-primary hover:underline">
                    Foto e dettagli
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {agency && (
        <section ref={formRef} className="flex scroll-mt-20 flex-col gap-3 rounded-2xl border-2 border-gr-primary bg-white p-4 sm:p-5">
          <h3 className="font-semibold text-gr-primary">Mandare il viaggio a {agency.name}</h3>
          <AgencyRequestForm key={agency.id} agency={{ id: agency.id, name: agency.name }} trips={[trip]} fixedTripId={trip.id} defaultContact={defaultContact} />
        </section>
      )}
    </div>
  );
}
