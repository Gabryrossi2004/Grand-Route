"use client";

import { ExternalLink } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { bookingSearchUrl, parseHotelBlock } from "@/lib/hotelNote";
import { HOTEL_PREFS_TEXTS } from "./hotelPrefs.texts";

// Le strutture consigliate da Zefiro, impaginate: una scheda per sistemazione, ogni struttura con
// i link «Sito» (se trovato) e «Booking» (ricerca per nome e zona).
export default function HotelNoteView({ lines }: { lines: string[] }) {
  const t = useTexts(HOTEL_PREFS_TEXTS);
  const block = parseHotelBlock(lines);
  const linkClass = "inline-flex items-center gap-1 rounded-full border border-amber-400 bg-white px-2.5 py-0.5 text-xs font-medium text-amber-900 transition hover:bg-amber-100";
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs italic text-amber-800">{block.title}</p>
      {block.stays.map((stay, index) => (
        <div key={index} className="rounded-lg border border-amber-200 bg-white/70 p-2.5">
          <p className="text-sm font-semibold text-amber-950">{stay.head}</p>
          {stay.options.length === 0 ? (
            <p className="mt-1 text-xs text-amber-800">{t("noneFound")}</p>
          ) : (
            <ul className="mt-1.5 flex flex-col gap-2">
              {stay.options.map((option, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">
                      {option.name}
                      {option.area && <span className="font-normal text-slate-600"> · {option.area}</span>}
                    </p>
                    {option.why && <p className="text-xs text-slate-600">{option.why}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {option.url && (
                      <a href={option.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                        {t("linkSite")} <ExternalLink size={11} />
                      </a>
                    )}
                    <a href={bookingSearchUrl(option, stay.location)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {t("linkBooking")} <ExternalLink size={11} />
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
