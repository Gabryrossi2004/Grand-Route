"use client";

import { useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import GlobeLoader from "@/components/GlobeLoader";
import type { Letterhead } from "@/lib/letterhead";
import type { ItalyView } from "@/components/ItalyPanel";
import type { AgencyCountryStat, AgencyGlobeData } from "@/components/TravelGlobe";
import { codeOf, countryNameIn, flagOf, namesOf } from "@/lib/geo/countryCodes";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { ATLAS_TEXTS } from "@/components/atlas.texts";

export type AgencyTrip = {
  id: string;
  title: string;
  client: string | null;
  from: string | null;
  countries: string[]; // codici ISO
  confirmed: boolean;
  paid: boolean;
  value: number;
};

type Mode = "sold" | "confirmed" | "all";
const MODES = [
  { id: "sold", label: "mSold", hint: "mSoldHint" },
  { id: "confirmed", label: "mConfirmed", hint: "mConfirmedHint" },
  { id: "all", label: "mAll", hint: "mAllHint" },
] as const satisfies readonly { id: Mode; label: string; hint: string }[];
// pezzi minori che condividono il codice di un paese più grande: niente numero sopra
const MINOR = new Set(["Baikonur", "Ashmore and Cartier Is."]);
const NO_TRIPS: [] = [];
const NO_ZONES: { id: string; name: string; lat: number; lon: number }[] = [];
// pannello Italia (regioni e zone): si scarica solo quando si apre
const ItalyPanel = dynamic(() => import("@/components/ItalyPanel"), { ssr: false });
// La scheda paese si scarica solo quando la apri
const CountrySheetPanel = dynamic(() => import("@/components/CountrySheetPanel"), { ssr: false });
const euroIn = (locale: string) => (n: number) => n.toLocaleString(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export default function AgencyGlobeView({ trips, pending, head }: { trips: AgencyTrip[]; pending: number; head: Letterhead }) {
  const t = useTexts(ATLAS_TEXTS);
  const { lang, locale } = useI18n();
  const euro = euroIn(locale);
  const [mode, setMode] = useState<Mode>("sold");
  const years = useMemo(() => [...new Set(trips.map((tr) => tr.from?.slice(0, 4)).filter((y): y is string => !!y))].sort().reverse(), [trips]);
  const [year, setYear] = useState<string>("all");
  const [focus, setFocus] = useState<{ name: string; nonce: number } | null>(null);
  const [sheet, setSheet] = useState<{ code: string; name: string } | null>(null);
  const [italy, setItaly] = useState<ItalyView | null>(null);
  const [regionReq, setRegionReq] = useState<{ code: string | null; nonce: number } | null>(null);
  const [region, setRegion] = useState<string | null>(null);
  const [zoneMarks, setZoneMarks] = useState(NO_ZONES);

  // regione scelta sul globo o nel pannello: compaiono le sue zone come etichette cliccabili
  const regionChanged = useCallback((code: string | null) => {
    setRegion(code);
    if (!code) return setZoneMarks(NO_ZONES);
    (lang === "en" ? import("@/lib/italyLibraryEn").then((m) => m.ITALY_REGIONS_IN_EN) : import("@/lib/italyLibrary").then((m) => m.ITALY_REGIONS)).then((regions) => {
      const r = regions[code];
      setZoneMarks(r ? r.zones.map((z) => ({ id: z.id, name: z.name, lat: z.lat, lon: z.lon })) : NO_ZONES);
    });
  }, [lang]);
  const openZone = useCallback((id: string) => setItaly((cur) => ({ region: cur?.region ?? region, zone: id })), [region, setItaly]);

  const filtered = useMemo(
    () =>
      trips.filter(
        (tr) =>
          (mode === "all" || (mode === "confirmed" ? tr.confirmed : tr.confirmed && tr.paid)) && (year === "all" || tr.from?.startsWith(year)),
      ),
    [trips, mode, year],
  );

  const { data, ranking, withoutCountry } = useMemo(() => {
    const stats: Record<string, AgencyCountryStat> = {};
    const byCode = new Map<string, { code: string; count: number; value: number }>();
    let without = 0;
    for (const tr of filtered) {
      if (tr.countries.length === 0) {
        without++;
        continue;
      }
      // un viaggio in più paesi conta in ognuno; il valore si divide in parti uguali
      const share = tr.value / tr.countries.length;
      for (const code of tr.countries) {
        const r = byCode.get(code) ?? { code, count: 0, value: 0 };
        r.count++;
        r.value += share;
        byCode.set(code, r);
        const names = namesOf(code);
        for (const name of names) {
          if (MINOR.has(name) && names.length > 1) continue;
          const s = (stats[name] ??= { count: 0, value: 0, trips: [] });
          s.count++;
          s.value += share;
          s.trips.push({ id: tr.id, title: tr.title, from: tr.from, client: tr.client });
        }
      }
    }
    const data: AgencyGlobeData = {
      stats,
      countLabel: mode === "sold" ? t("countSold") : mode === "confirmed" ? t("countConfirmed") : t("countAll"),
      showValue: mode !== "all",
    };
    const ranking = [...byCode.values()].sort((a, b) => b.count - a.count || b.value - a.value);
    return { data, ranking, withoutCountry: without };
  }, [filtered, mode, t]);

  const totalValue = filtered.reduce((s, tr) => s + tr.value, 0);

  function openSheet(name: string) {
    const code = codeOf(name);
    if (code) setSheet({ code, name: countryNameIn(code, lang) });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-hidden rounded-full border border-gr-line bg-white text-sm" role="group" aria-label={t("whichTrips")}>
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              title={t(m.hint)}
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              className={`px-3.5 py-1.5 font-medium transition ${mode === m.id ? "bg-gr-primary text-white" : "text-gr-primary-ink hover:bg-[#f6eedc]"}`}
            >
              {t(m.label)}
            </button>
          ))}
        </div>
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          aria-label={t("year")}
          className="rounded-full border border-gr-line bg-white px-3 py-1.5 text-sm"
        >
          <option value="all">{t("allYears")}</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {t("departures", { y })}
            </option>
          ))}
        </select>
        <p className="text-sm text-slate-600">
          <Bold
            text={t("tripsIn", {
              n: filtered.length,
              trips: t(filtered.length === 1 ? "trip1" : "tripN"),
              c: ranking.length,
              countries: t(ranking.length === 1 ? "country1" : "countryN"),
            })}
          />
          {mode !== "all" && totalValue > 0 ? t("income", { amount: euro(totalValue) }) : ""}
        </p>
      </div>
      <p className="-mt-2 text-xs text-slate-500">{t(MODES.find((m) => m.id === mode)?.hint ?? "mSoldHint")}</p>

      {pending > 0 && (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {pending === 1 ? t("pending1") : t("pendingN", { n: pending })}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <GlobeLoader
          trips={NO_TRIPS}
          mode="agency"
          agency={data}
          onOpenSheet={openSheet}
          focusRequest={focus}
          onOpenItaly={(r) => setItaly({ region: r, zone: null })}
          regionRequest={regionReq}
          zoneMarks={zoneMarks}
          onZone={openZone}
          onRegionChange={regionChanged}
        />

        <aside className="flex flex-col gap-2 rounded-2xl border border-gr-line bg-white/80 p-4">
          <button
            type="button"
            onClick={() => {
              setItaly({ region: null, zone: null });
              setRegionReq({ code: null, nonce: Date.now() });
            }}
            className="mb-2 flex items-center gap-3 rounded-xl border border-gr-accent-strong bg-gr-cream px-3 py-2.5 text-left text-sm hover:bg-[#f6eedc]"
          >
            <span className="text-2xl leading-none">🇮🇹</span>
            <span>
              <span className="block font-semibold text-gr-primary">{t("italyTitle")}</span>
              <span className="block text-xs text-slate-500">{t("italyHint")}</span>
            </span>
          </button>
          <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">{t("ranking")}</h2>
          {ranking.length === 0 ? (
            <p className="text-sm text-slate-600">
              {t("noTrips")}
              {mode === "sold" ? t("trySold") : ""}
            </p>
          ) : (
            <ol className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
              {ranking.map((r, i) => {
                const name = namesOf(r.code)[0];
                return (
                  <li key={r.code}>
                    <button
                      type="button"
                      onClick={() => name && setFocus({ name, nonce: Date.now() })}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm hover:bg-[#f6eedc]"
                    >
                      <span className="w-5 text-right text-xs text-slate-400">{i + 1}</span>
                      <span className="text-lg leading-none">{flagOf(r.code)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium text-gr-primary-ink">{countryNameIn(r.code, lang)}</span>
                      <span className="rounded-full bg-gr-primary px-2 py-0.5 text-xs font-bold text-white">{r.count}</span>
                      {mode !== "all" && r.value > 0 && <span className="w-16 text-right text-xs text-slate-500">{euro(r.value)}</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          {withoutCountry > 0 && (
            <p className="mt-1 text-xs text-slate-500">
              {withoutCountry === 1 ? t("without1") : t("withoutN", { n: withoutCountry })}
            </p>
          )}
          <p className="mt-auto pt-2 text-xs text-slate-500">{t("splitNote")}</p>
        </aside>
      </div>

      {italy && (
        <ItalyPanel
          start={italy}
          head={head}
          onClose={() => setItaly(null)}
          onNavigate={(v) => setRegionReq({ code: v.region, nonce: Date.now() })}
          onOpenCountrySheet={() => {
            setItaly(null);
            setSheet({ code: "IT", name: t("italy") });
          }}
        />
      )}
      {sheet && <CountrySheetPanel key={sheet.code} code={sheet.code} name={sheet.name} head={head} onClose={() => setSheet(null)} />}
    </div>
  );
}
