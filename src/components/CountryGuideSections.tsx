"use client";

import { Briefcase, CalendarDays, Compass, MapPinned, Route } from "lucide-react";
import type { CountrySheetContent } from "@/lib/countrySheetAi";
import { SEASON_LEVELS } from "@/lib/countrySheetShared";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { SHEET_TEXTS } from "@/components/atlas.texts";

const monthsOf = (locale: string, month: "long" | "narrow") =>
  Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(locale, { month, timeZone: "UTC" }));
import UseItineraryButton from "@/components/UseItineraryButton";
import type { LibraryItinerary } from "@/lib/libraryItinerary";

// Parti "guida" della scheda paese: zone con il calendario mese per mese, cosa fare, itinerari,
// consigli per l'agente (questi ultimi non compaiono nella stampa per il cliente).
// Il calendario delle stagioni è fatto solo di colori: si stampano anche se il browser toglie gli sfondi ([print-color-adjust:exact]).
export default function CountryGuideSections({
  content,
  hideAgentTips = false,
  useItinerary,
}: {
  content: CountrySheetContent;
  hideAgentTips?: boolean;
  // Solo per l'agenzia: paese (codice e nome) per creare un viaggio da un itinerario
  useItinerary?: { code: string; label: string };
}) {
  const t = useTexts(SHEET_TEXTS);
  const { locale } = useI18n();
  const MONTHS_LONG = monthsOf(locale, "long");
  const MONTHS_SHORT = monthsOf(locale, "narrow").map((m) => m.toUpperCase());
  const levelLabel = (k: string) => (k in SEASON_LEVELS ? t(`lv_${k as "O" | "B" | "D" | "X"}`) : "—");
  const areas = content.areas ?? [];
  const experiences = content.experiences ?? [];
  const itineraries = content.itineraries ?? [];
  const agentTips = hideAgentTips ? [] : (content.agentTips ?? []);
  if (!areas.length && !experiences.length && !itineraries.length && !agentTips.length) return null;

  return (
    <div className="flex flex-col gap-7 border-t border-gr-line px-5 pb-6 pt-6 sm:px-6">
      {areas.length > 0 && (
        <section>
          <Title icon={<CalendarDays size={18} />}>{t("whenToGo")}</Title>
          <div className="overflow-x-auto rounded-2xl border border-gr-line bg-white">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="text-[11px] font-semibold uppercase tracking-wide text-gr-accent-text">
                  <th className="px-3 py-2 text-left">{t("area")}</th>
                  {MONTHS_SHORT.map((m, i) => (
                    <th key={i} className="w-9 px-0 py-2 text-center" title={MONTHS_LONG[i]}>
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {areas.map((a) => (
                  <tr key={a.name} className="border-t border-[#f0e6d2]">
                    <td className="px-3 py-1.5 font-medium text-gr-primary-ink">{a.name}</td>
                    {Array.from({ length: 12 }, (_, i) => {
                      const k = (a.seasons ?? "")[i]?.toUpperCase() ?? "";
                      const lv = SEASON_LEVELS[k];
                      return (
                        <td key={i} className="p-0.5">
                          <span
                            className="block h-6 rounded [print-color-adjust:exact]"
                            style={{ background: lv?.bg ?? "#f1ede4" }}
                            title={`${MONTHS_LONG[i]}: ${lv ? levelLabel(k) : "—"}`}
                            aria-label={`${MONTHS_LONG[i]}: ${lv ? levelLabel(k) : t("notStated")}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
            {Object.entries(SEASON_LEVELS).map(([k, v]) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className="h-3 w-5 rounded [print-color-adjust:exact]" style={{ background: v.bg }} /> {levelLabel(k)}
              </span>
            ))}
          </div>
        </section>
      )}

      {areas.length > 0 && (
        <section>
          <Title icon={<MapPinned size={18} />}>{t("areas")}</Title>
          <div className="grid gap-3 md:grid-cols-2">
            {areas.map((a) => (
              <article key={a.name} className="flex flex-col gap-2 rounded-2xl border border-gr-line bg-white p-4 [break-inside:avoid]">
                <h4 className="font-[family-name:var(--font-display)] text-base font-semibold text-gr-primary">{a.name}</h4>
                <div className="flex gap-0.5" aria-hidden>
                  {Array.from({ length: 12 }, (_, i) => {
                    const lv = SEASON_LEVELS[(a.seasons ?? "")[i]?.toUpperCase() ?? ""];
                    return (
                      <span key={i} className="flex-1 rounded-sm text-center text-[9px] font-bold leading-4 [print-color-adjust:exact]" style={{ background: lv?.bg ?? "#f1ede4", color: lv?.fg ?? "#6b7280" }}>
                        {MONTHS_SHORT[i]}
                      </span>
                    );
                  })}
                </div>
                <p className="text-xs italic text-slate-500">{a.seasonNote}</p>
                <p className="text-sm leading-relaxed text-slate-700">{a.description}</p>
                {a.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {a.highlights.map((h) => (
                      <span key={h} className="rounded-full bg-[#f6eedc] px-2 py-0.5 text-xs text-[#5b4a2c]">
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {experiences.length > 0 && (
        <section>
          <Title icon={<Compass size={18} />}>{t("todo")}</Title>
          <ul className="grid gap-2 sm:grid-cols-2">
            {experiences.map((e) => (
              <li key={e.name} className="rounded-xl border border-gr-line bg-white px-3 py-2 text-sm [break-inside:avoid]">
                <span className="block font-semibold text-gr-primary-ink">{e.name}</span>
                <span className="text-slate-600">{e.description}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {itineraries.length > 0 && (
        <section>
          <Title icon={<Route size={18} />}>{t("itineraries")}</Title>
          <div className="grid gap-3 md:grid-cols-2">
            {itineraries.map((it) => (
              <article key={it.title} className="rounded-2xl border border-gr-line bg-white p-4 [break-inside:avoid]">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-gr-primary-ink">{it.title}</h4>
                  <span className="shrink-0 rounded-full bg-gr-primary px-2.5 py-0.5 text-xs font-bold text-white">{t("days", { n: it.days })}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-gr-accent-text">{it.route}</p>
                <p className="mt-1 text-sm text-slate-600">{it.description}</p>
                {"plan" in it && Array.isArray((it as LibraryItinerary).plan) && (
                  <p className="mt-1 text-xs font-medium text-emerald-700">{t("dayByDay")}</p>
                )}
                {useItinerary && ((it as LibraryItinerary).notes?.length ?? 0) > 0 && (
                  <details className="mt-2 text-xs text-slate-600 print:hidden">
                    <summary className="cursor-pointer font-medium text-gr-primary">{t("itineraryNotes")}</summary>
                    <ul className="mt-1 list-disc space-y-1 pl-4">
                      {(it as LibraryItinerary).notes!.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {useItinerary && <UseItineraryButton kind="country" code={useItinerary.code} label={useItinerary.label} itinerary={it as LibraryItinerary} />}
              </article>
            ))}
          </div>
        </section>
      )}

      {agentTips.length > 0 && (
        <section className="rounded-2xl border-2 border-gr-primary bg-[#eef2f8] p-4 print:hidden">
          <Title icon={<Briefcase size={18} />}>{t("agentTips")}</Title>
          <p className="-mt-1 mb-2 text-xs text-slate-500">{t("agentOnly")}</p>
          <ul className="flex flex-col gap-1.5 text-sm text-slate-700">
            {agentTips.map((tip, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gr-primary" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Title({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h3 className="mb-3 flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-semibold text-gr-primary">
      <span className="text-gr-accent-strong">{icon}</span>
      {children}
    </h3>
  );
}
