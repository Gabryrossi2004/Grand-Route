"use client";

import { useTexts } from "@/components/I18nProvider";
import { ITALY_TEXTS } from "@/components/atlas.texts";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { CalendarPlus, Loader2, Route } from "lucide-react";
import { createTripFromAgencyItinerary, listAgencyItineraries, type AgencyItinerary } from "@/lib/actions/agencyItineraries";

// Nella scheda paese/regione (solo per l'agenzia): gli itinerari salvati dall'agenzia in Libreria
export default function AgencyItinerariesSection({ kind, placeKey }: { kind: "country" | "italy"; placeKey: string }) {
  const t = useTexts(ITALY_TEXTS);
  const [items, setItems] = useState<AgencyItinerary[] | null>(null);

  useEffect(() => {
    let alive = true;
    listAgencyItineraries({ kind, key: placeKey })
      .then((res) => alive && setItems(res.ok ? res.items : []))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [kind, placeKey]);

  if (!items) return null;
  return (
    <section className="print:hidden">
      <h3 className="mb-3 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-semibold text-gr-primary">
        <Route size={18} className="text-gr-accent-strong" /> {t("yourItineraries")}
      </h3>
      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/60 p-4 text-sm text-slate-500">
          {t("noItineraries")}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((it) => (
            <Card key={it.id} it={it} />
          ))}
        </div>
      )}
      <Link href="/dashboard/library?tab=itinerari" className="mt-2 inline-block text-xs font-medium text-gr-primary underline decoration-dotted">
        {t("manageItineraries")}
      </Link>
    </section>
  );
}

function Card({ it }: { it: AgencyItinerary }) {
  const t = useTexts(ITALY_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <article className="rounded-2xl border-2 border-gr-primary/30 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-gr-primary-ink">{it.title}</h4>
        <span className="shrink-0 rounded-full bg-gr-primary px-2.5 py-0.5 text-xs font-bold text-white">{t("days", { n: it.days })}</span>
      </div>
      {it.route && <p className="mt-1 text-sm font-medium text-gr-accent-text">{it.route}</p>}
      {it.description && <p className="mt-1 text-sm text-slate-600">{it.description}</p>}
      <p className="mt-1 text-xs font-medium text-emerald-700">{t("yourItinerary")}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            const res = await createTripFromAgencyItinerary(it.id);
            if (res?.error) setError(res.error);
          })
        }
        className="mt-2 flex items-center gap-1.5 rounded-full border border-gr-primary px-3 py-1 text-xs font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-60"
      >
        {pending ? <Loader2 size={13} className="animate-spin" /> : <CalendarPlus size={13} />}
        {pending ? t("creatingTrip") : t("createTrip")}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </article>
  );
}
