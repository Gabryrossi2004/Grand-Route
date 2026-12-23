import { Earth, MapPin, Navigation, Route } from "lucide-react";
import type { TKey, Vars } from "@/lib/i18n";
import { earthUrl, mapsGoUrl, mapsRouteUrl, mapsSearchUrl, type PlaceLink, type RouteLink } from "@/lib/placeUrls";

type T = (key: TKey, vars?: Vars) => string;

const chip =
  "inline-flex min-h-9 items-center gap-1 rounded-full border px-2 py-1 sm:px-3 text-xs font-medium transition hover:-translate-y-px hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2";

function Chip({ href, label, aria, className, children }: { href: string; label: string; aria: string; className: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={aria} className={`${chip} ${className}`}>
      {children}
      {label}
    </a>
  );
}

// Pulsanti gratuiti per aprire un luogo del programma: Google Maps, «Portami lì» e Google Earth.
// Se è indicata solo una città o una zona «Portami lì» non c'è: non sarebbe un punto preciso.
export default function PlaceButtons({
  places,
  route,
  t,
  className = "",
  chipClassName = "theme-border",
  shownText,
}: {
  places: PlaceLink[];
  route?: RouteLink | null;
  t: T;
  className?: string;
  chipClassName?: string;
  /** quello che si legge già accanto ai pulsanti: il nome del luogo non si ripete */
  shownText?: string;
}) {
  if (places.length === 0 && !route) return null;
  return (
    <div className={`flex flex-col gap-2 print:hidden ${className}`}>
      {places.map((place) => {
        const at = { place: place.name };
        const labelled = places.length > 1 || place.role === "from" || place.role === "to";
        const named = !shownText?.includes(place.name);
        return (
          <div key={`${place.role}-${place.url ?? place.query}`}>
            {(labelled || named) && (
              <p className="mb-1 break-words text-xs opacity-80">
                {labelled && <span className="font-medium">{t(`map.role.${place.role}`)}</span>}
                {labelled && named && ": "}
                {named && place.name}
              </p>
            )}
            <div className="flex flex-wrap gap-1 sm:gap-1.5">
              <Chip href={place.url ?? mapsSearchUrl(place.query)} label={t(place.exact ? "map.open" : "map.area")} aria={t(place.exact ? "map.openAria" : "map.areaAria", at)} className={chipClassName}>
                <MapPin size={14} aria-hidden />
              </Chip>
              {place.exact && !place.url && (
                <Chip href={mapsGoUrl(place.query)} label={t("map.go")} aria={t("map.goAria", at)} className={chipClassName}>
                  <Navigation size={14} aria-hidden />
                </Chip>
              )}
              {!place.url && (
                <Chip href={earthUrl(place.query)} label={t("map.earth")} aria={t("map.earthAria", at)} className={chipClassName}>
                  <Earth size={14} aria-hidden />
                </Chip>
              )}
            </div>
          </div>
        );
      })}
      {route && (
        <div>
          <Chip href={mapsRouteUrl(route)} label={t("map.route")} aria={t("map.routeAria", { from: route.from, to: route.to })} className={chipClassName}>
            <Route size={14} aria-hidden />
          </Chip>
        </div>
      )}
    </div>
  );
}
