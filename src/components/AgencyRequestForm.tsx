"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Send, ShieldCheck, Users } from "lucide-react";
import { sendAgencyRequest } from "@/app/viaggiatore/agencyActions";
import { countryOptions } from "@/lib/geo/countryCodes";

export type RequestTrip = { id: string; title: string; country: string | null };

const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

// Richiesta di preventivo a un'agenzia della vetrina: con un viaggio già preparato o solo con l'idea (paese, periodo,
// persone, budget). Si sceglie se dare l'esclusiva per 7 giorni (consigliato) o confrontare fino a 3 agenzie.
export default function AgencyRequestForm({
  agency,
  trips,
  fixedTripId,
  defaultCountry,
  defaultContact,
}: {
  agency: { id: string; name: string };
  trips: RequestTrip[];
  fixedTripId?: string;
  defaultCountry?: string | null;
  defaultContact: string;
}) {
  const router = useRouter();
  const [withTrip, setWithTrip] = useState(Boolean(fixedTripId));
  const [tripId, setTripId] = useState(fixedTripId ?? trips[0]?.id ?? "");
  const [country, setCountry] = useState(defaultCountry ?? "");
  const [period, setPeriod] = useState("");
  const [people, setPeople] = useState("2");
  const [budget, setBudget] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState(defaultContact);
  const [exclusive, setExclusive] = useState(true);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  const trip = trips.find((t) => t.id === tripId) ?? null;

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (withTrip && !trip) return setError("Scegli il viaggio da mandare.");
    if (!withTrip && (!country || period.trim().length < 3 || !(Number(people) >= 1) || budget.trim().length < 2)) {
      return setError("Scegli il paese e scrivi periodo, persone e budget: servono all'agenzia per prepararti una proposta.");
    }
    start(async () => {
      const res = await sendAgencyRequest({
        agencyId: agency.id,
        tripId: withTrip ? tripId : null,
        country: withTrip ? (trip?.country ?? null) : country,
        period: withTrip ? null : period,
        people: withTrip ? null : Math.round(Number(people)),
        budget: withTrip ? null : budget,
        message,
        contact,
        exclusive,
        consent: consent as true,
      });
      if (!res.ok) setError(res.error);
      else {
        setSent(true);
        router.refresh();
      }
    });
  }

  if (sent) {
    return (
      <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
        <p>
          Richiesta mandata a <strong>{agency.name}</strong>
          {exclusive ? ", in esclusiva per 7 giorni" : ""}. Ti risponderà al contatto che hai indicato. Trovi le tue richieste nella pagina «Agenzie».
        </p>
      </div>
    );
  }

  const choice = (on: boolean) =>
    `flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 transition ${on ? "border-gr-primary bg-[#eef2f8]" : "border-gr-line bg-white hover:border-gr-accent"}`;

  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      {!fixedTripId && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-semibold text-gr-primary">Cosa mandi all&apos;agenzia?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className={choice(!withTrip)}>
              <input type="radio" name="kind" checked={!withTrip} onChange={() => setWithTrip(false)} className="mt-1 accent-gr-primary" />
              <span className="text-sm">
                <strong className="block text-gr-primary">Solo l&apos;idea</strong>
                Il paese, quando e con chi: l&apos;agenzia ti propone il viaggio.
              </span>
            </label>
            <label className={`${choice(withTrip)} ${trips.length === 0 ? "pointer-events-none opacity-50" : ""}`}>
              <input type="radio" name="kind" checked={withTrip} disabled={trips.length === 0} onChange={() => setWithTrip(true)} className="mt-1 accent-gr-primary" />
              <span className="text-sm">
                <strong className="block text-gr-primary">Un mio viaggio</strong>
                {trips.length === 0 ? "Non hai ancora viaggi preparati." : "L'agenzia riceve una copia del tuo itinerario."}
              </span>
            </label>
          </div>
        </fieldset>
      )}

      {withTrip && !fixedTripId && (
        <label className="text-sm text-slate-700">
          Quale viaggio
          <select value={tripId} onChange={(e) => setTripId(e.target.value)} className={`${field} mt-1`}>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
      )}

      {!withTrip && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-700 sm:col-span-2">
            Dove vorresti andare
            <select value={country} onChange={(e) => setCountry(e.target.value)} className={`${field} mt-1`}>
              <option value="">Scegli il paese…</option>
              {countryOptions().map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Quando, per quanto
            <input value={period} onChange={(e) => setPeriod(e.target.value)} maxLength={80} placeholder="Es. agosto 2027, 10 giorni" className={`${field} mt-1`} />
          </label>
          <label className="text-sm text-slate-700">
            Quante persone
            <input value={people} onChange={(e) => setPeople(e.target.value)} type="number" inputMode="numeric" min={1} max={60} className={`${field} mt-1`} />
          </label>
          <label className="text-sm text-slate-700 sm:col-span-2">
            Budget indicativo
            <input value={budget} onChange={(e) => setBudget(e.target.value)} maxLength={60} placeholder="Es. 3.000 € in tutto, voli compresi" className={`${field} mt-1`} />
          </label>
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-gr-primary">Come preferisci?</legend>
        <label className={choice(exclusive)}>
          <input type="radio" name="excl" checked={exclusive} onChange={() => setExclusive(true)} className="mt-1 accent-gr-primary" />
          <span className="text-sm text-slate-700">
            <strong className="flex flex-wrap items-center gap-1.5 text-gr-primary">
              <ShieldCheck size={15} /> Solo a {agency.name}, in esclusiva
              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">Consigliato</span>
            </strong>
            L&apos;agenzia sa di essere l&apos;unica e si dedica al tuo viaggio. Per 7 giorni non scrivi ad altre agenzie per questa destinazione: se
            l&apos;agenzia non può seguirti o cambi idea, puoi ritirare la richiesta.
          </span>
        </label>
        <label className={choice(!exclusive)}>
          <input type="radio" name="excl" checked={!exclusive} onChange={() => setExclusive(false)} className="mt-1 accent-gr-primary" />
          <span className="text-sm text-slate-700">
            <strong className="flex items-center gap-1.5 text-gr-primary">
              <Users size={15} /> Voglio confrontare più agenzie
            </strong>
            Al massimo 3 per la stessa destinazione. Ogni agenzia vede a quante altre hai scritto, non quali.
          </span>
        </label>
      </fieldset>

      <label className="text-sm text-slate-700">
        Come ti contattano (email o telefono)
        <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={160} autoComplete="email" className={`${field} mt-1`} />
      </label>
      <label className="text-sm text-slate-700">
        Messaggio (facoltativo): cosa ti piacerebbe, esigenze particolari…
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={800} className={`${field} mt-1`} />
      </label>
      <label className="flex items-start gap-2 text-xs text-slate-600">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-gr-primary" />
        <span>
          Acconsento a mandare a {agency.name} il mio nome, il contatto indicato e i dati del viaggio
          {withTrip ? " (con una copia dell'itinerario)" : ""}, per ricevere una proposta. L&apos;agenzia vede anche se la richiesta è in esclusiva o a quante altre
          agenzie l&apos;ho mandata (non quali). L&apos;agenzia tratta i dati come titolare, secondo la sua informativa.
        </span>
      </label>
      {error && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">{error}</p>}
      <button
        type="submit"
        disabled={pending || !consent || contact.trim().length < 3}
        className="flex w-full items-center justify-center gap-1.5 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50 sm:w-fit"
      >
        <Send size={14} /> {pending ? "Invio…" : exclusive ? "Manda in esclusiva" : "Manda la richiesta"}
      </button>
    </form>
  );
}
