import Link from "next/link";
import { BadgeCheck, MapPin, ThumbsDown, ThumbsUp } from "lucide-react";
import { nameItOfCode } from "@/lib/geo/countryCodes";
import { kindLabel } from "@/lib/network/kinds";
import { brandOf, mediaUrl } from "@/lib/network/media";

export type NetworkRow = {
  user_id: string;
  kind: string;
  business_name: string;
  city: string;
  country: string;
  countries_served: string[];
  languages: string[];
  specialties: string[];
  description: string;
  website: string | null;
  rating_pos: number | null;
  rating_neg: number | null;
  rating_total: number;
  cover_path?: string | null;
  logo_path?: string | null;
  tagline?: string | null;
  brand_color?: string | null;
  gallery?: string[] | null;
  // dati descrittivi del servizio (capienza, periodo…), solo nella scheda
  facts?: Record<string, unknown> | null;
};

export function Rating({ row, big }: { row: Pick<NetworkRow, "rating_pos" | "rating_neg" | "rating_total">; big?: boolean }) {
  const t = big ? "text-sm" : "text-xs";
  if (row.rating_pos == null || row.rating_neg == null)
    return <span className={`${t} text-slate-400`}>{row.rating_total > 0 ? "Poche valutazioni" : "Nessuna valutazione"}</span>;
  return (
    <span className={`flex items-center gap-3 ${t} font-medium`}>
      <span className="flex items-center gap-1 text-emerald-700"><ThumbsUp size={big ? 16 : 14} /> {row.rating_pos}</span>
      <span className="flex items-center gap-1 text-[#b0413e]"><ThumbsDown size={big ? 16 : 14} /> {row.rating_neg}</span>
    </span>
  );
}

export default function ProfileCard({ row }: { row: NetworkRow }) {
  const served = row.countries_served.slice(0, 5).map(nameItOfCode);
  const cover = mediaUrl(row.cover_path, 800);
  const logo = mediaUrl(row.logo_path, 200);
  const brand = brandOf(row.brand_color);
  return (
    <Link href={`/rete/${row.user_id}`} className="block overflow-hidden rounded-2xl border border-gr-line bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      {cover && (
        <div className="relative h-36 w-full bg-[#e9dfc9] sm:h-44">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
          <span className="absolute inset-x-0 bottom-0 h-1" style={{ background: brand }} />
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="absolute -bottom-0 left-4 h-14 w-14 translate-y-1/3 rounded-xl border-2 border-white bg-white object-cover shadow" />
          )}
        </div>
      )}
      <div className={`p-4 ${cover && logo ? "pt-7" : ""}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            {!cover && logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="h-12 w-12 shrink-0 rounded-xl border border-gr-line bg-white object-cover" />
            )}
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-lg font-semibold text-gr-primary" style={{ fontFamily: "var(--font-display)" }}>
                <span className="truncate">{row.business_name}</span>
                <BadgeCheck size={18} className="shrink-0 text-gr-accent-strong" aria-label="Verificato" />
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                <span>{kindLabel(row.kind)}</span>
                <span className="inline-flex items-center gap-1"><MapPin size={12} className="shrink-0" /> {row.city}, {nameItOfCode(row.country)}</span>
              </p>
              <div className="mt-1 sm:hidden"><Rating row={row} /></div>
            </div>
          </div>
          <div className="hidden shrink-0 sm:block"><Rating row={row} /></div>
        </div>
        {row.tagline && <p className="mt-2 text-sm font-medium italic" style={{ color: brand }}>{row.tagline}</p>}
        <p className="mt-2 line-clamp-2 text-sm text-slate-600">{row.description}</p>
        {(row.specialties ?? []).length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(row.specialties ?? []).slice(0, 3).map((t) => (
              <span key={t} className="rounded-full border border-gr-line bg-white px-2.5 py-0.5 text-xs font-medium text-gr-muted">{t}</span>
            ))}
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {served.map((c) => (
            <span key={c} className="rounded-full bg-gr-cream px-2.5 py-1 text-xs font-medium text-gr-primary">{c}</span>
          ))}
          {row.countries_served.length > 5 && <span className="px-1 py-1 text-xs text-slate-400">+{row.countries_served.length - 5}</span>}
        </div>
      </div>
    </Link>
  );
}
