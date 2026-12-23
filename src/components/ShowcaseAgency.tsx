import Link from "next/link";
import { MapPin, Navigation, ShieldCheck } from "lucide-react";
import { countryNameIn, flagOf } from "@/lib/geo/countryCodes";
import { getProTexts } from "@/lib/i18n/server";
import { SHOWCASE_TEXTS } from "@/components/travelerAgency.texts";
import { mapsLink, type ShowcaseAgency } from "@/lib/travelerAgencies";

// Riquadro di un'agenzia nell'elenco della vetrina per i viaggiatori
export async function ShowcaseAgencyCard({ agency: a, href, country }: { agency: ShowcaseAgency; href: string; country: string | null }) {
  const { t, lang } = await getProTexts(SHOWCASE_TEXTS);
  const specialist = country && a.countries.includes(country);
  return (
    <Link href={href} className="block overflow-hidden rounded-2xl border border-gr-line bg-white shadow-sm transition hover:border-gr-accent hover:shadow-md">
      <div className="relative h-32 bg-cover bg-center" style={a.cover ? { backgroundImage: `url("${a.cover}")` } : { background: `linear-gradient(135deg, ${a.color}, #17283f)` }}>
        {specialist && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-emerald-800 shadow-sm">
            <ShieldCheck size={13} /> {t("specialist", { country: countryNameIn(country, lang) })}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-2 p-4 pt-0">
        <div className="relative -mt-7 flex items-end gap-3">
          {a.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={a.logo} alt="" className="h-14 w-14 shrink-0 rounded-xl border-2 border-white bg-white object-contain shadow-sm" />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-white text-xl font-semibold text-white shadow-sm" style={{ background: a.color }}>
              {a.name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <p className="font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-gr-primary">{a.name}</p>
        {a.city && (
          <p className="flex items-center gap-1 text-sm text-slate-600">
            <MapPin size={14} className="shrink-0 text-gr-accent-strong" /> {a.city}
          </p>
        )}
        {a.blurb && <p className="line-clamp-3 text-sm text-slate-600">{a.blurb}</p>}
        {a.countries.length > 0 && <p className="break-words text-sm">{a.countries.slice(0, 12).map((c) => flagOf(c)).join(" ")}</p>}
        <span className="mt-1 text-sm font-semibold text-gr-primary">{t("discover")}</span>
      </div>
    </Link>
  );
}

// Scheda completa: copertina, logo, presentazione, dove si trova, specialità e foto
export async function ShowcaseAgencyProfile({ agency, country }: { agency: ShowcaseAgency; country: string | null }) {
  const { t, lang } = await getProTexts(SHOWCASE_TEXTS);
  return (
    <section className="overflow-hidden rounded-2xl border border-gr-line bg-white shadow-sm">
      <div
        className="h-40 bg-cover bg-center sm:h-56"
        style={agency.cover ? { backgroundImage: `url("${agency.cover}")` } : { background: `linear-gradient(135deg, ${agency.color}, #17283f)` }}
      />
      <div className="flex flex-col gap-3 p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="relative -mt-9 flex items-end gap-3">
          {agency.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={agency.logo} alt="" className="h-[4.5rem] w-[4.5rem] shrink-0 rounded-2xl border-2 border-white bg-white object-contain shadow" />
          ) : (
            <span className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center rounded-2xl border-2 border-white text-2xl font-semibold text-white shadow" style={{ background: agency.color }}>
              {agency.name.slice(0, 1).toUpperCase()}
            </span>
          )}
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight text-gr-primary sm:text-3xl">{agency.name}</h1>
        {(agency.city || agency.address) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-600">
            <span className="flex items-center gap-1">
              <MapPin size={15} className="shrink-0 text-gr-accent-strong" /> {[agency.address, agency.city].filter(Boolean).join(", ")}
            </span>
            {agency.address && (
              <a
                href={mapsLink(agency.address, agency.city)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-gr-primary/40 px-3 py-1 text-xs font-semibold text-gr-primary hover:bg-[#eef2f8]"
              >
                <Navigation size={12} /> {t("directions")}
              </a>
            )}
          </div>
        )}
        {agency.blurb && <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{agency.blurb}</p>}
        {agency.countries.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gr-accent-text">{t("specialisesIn")}</p>
            <ul className="flex flex-wrap gap-1.5">
              {agency.countries.map((c) => (
                <li key={c} className={`rounded-full border px-2.5 py-1 text-xs ${c === country ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-gr-line bg-gr-cream text-gr-primary"}`}>
                  {flagOf(c)} {countryNameIn(c, lang)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {agency.gallery.length > 0 && (
        <ul className="flex snap-x gap-2 overflow-x-auto px-4 pb-4 sm:px-6 sm:pb-6" aria-label={t("photos")}>
          {agency.gallery.map((src, i) => (
            <li key={i} className="shrink-0 snap-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" loading="lazy" className="h-36 w-56 rounded-xl object-cover sm:h-44 sm:w-72" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
