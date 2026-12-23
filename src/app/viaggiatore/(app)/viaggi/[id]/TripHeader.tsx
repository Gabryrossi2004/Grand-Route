import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin } from "lucide-react";
import TripTitleEditor from "@/components/TripTitleEditor";
import { TRAVELER_TEXTS } from "@/app/viaggiatore/traveler.texts";
import { getProTexts } from "@/lib/i18n/server";

type Tab = "itinerario" | "valigia" | "spese" | "condividi" | "agenzia";

// Intestazione comune alle pagine di un viaggio del viaggiatore: titolo, date e schede
export default async function TripHeader({
  trip,
  active,
}: {
  trip: { id: string; title: string; destination: string | null; start_date: string | null; end_date: string | null };
  active: Tab;
}) {
  const { t: tx, locale } = await getProTexts(TRAVELER_TEXTS);
  const longDate = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  const tabs: { id: Tab; label: string; href: string }[] = [
    { id: "itinerario", label: tx("tabItinerary"), href: `/viaggiatore/viaggi/${trip.id}` },
    { id: "valigia", label: tx("tabPacking"), href: `/viaggiatore/viaggi/${trip.id}/valigia` },
    { id: "spese", label: tx("tabExpenses"), href: `/viaggiatore/viaggi/${trip.id}/spese` },
    { id: "condividi", label: tx("tabShare"), href: `/viaggiatore/viaggi/${trip.id}/condividi` },
    { id: "agenzia", label: tx("tabAgency"), href: `/viaggiatore/viaggi/${trip.id}/agenzia` },
  ];
  return (
    <div>
      <Link href="/viaggiatore" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} /> {tx("myTrips")}
      </Link>
      <TripTitleEditor tripId={trip.id} title={trip.title} destination={trip.destination} color="#233c5e" />
      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
        {trip.destination && (
          <span className="flex items-center gap-1.5">
            <MapPin size={14} className="text-gr-accent-strong" /> {trip.destination}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <CalendarDays size={14} className="text-gr-accent-strong" />
          {trip.start_date ? `${longDate(trip.start_date)}${trip.end_date ? ` – ${longDate(trip.end_date)}` : ""}` : tx("setDates")}
        </span>
      </p>
      {/* Sul telefono le cinque schede si dividono la larghezza: si vedono tutte, anche quella aperta */}
      <nav className="-mx-1 mt-4 flex overflow-x-auto px-1 whitespace-nowrap border-b border-gr-line sm:gap-0.5" aria-label={tx("tripSections")}>
        {tabs.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={t.id === active ? "page" : undefined}
            className={`min-w-0 flex-auto px-1 py-2.5 text-center text-[13px] font-medium transition sm:flex-none sm:px-4 sm:py-2 sm:text-sm ${t.id === active ? "border-b-2 border-gr-primary text-gr-primary" : "text-slate-500 hover:text-slate-700"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
