"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink } from "lucide-react";
import Modal from "@/components/Modal";
import AssistantIcon from "@/components/AssistantIcon";
import { ZefiroThinking } from "@/components/Zefiro";
import HotelPrefsForm from "@/components/HotelPrefsForm";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { EMPTY_HOTEL_PREFS, type HotelPrefs } from "@/lib/hotelPrefs";
import { bookingSearchUrl, siteSearchUrl } from "@/lib/hotelNote";
import { applyHotelChoices, getHotelRules, proposeHotels, type HotelProposalStay } from "@/lib/actions/zefiroTools";
import { useTexts } from "@/components/I18nProvider";
import { fill } from "@/lib/i18n/texts";
import { ZEFIRO_TRIP_TEXTS } from "./zefiroTrip.texts";

const btnPrimary = "rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-50";
const btnGhost = "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60";
const linkClass = "inline-flex items-center gap-1 rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700 transition hover:border-gr-primary hover:text-gr-primary";

type Found = { searchedOn: string; stays: HotelProposalStay[] };

// L'ultima ricerca resta nel browser per 7 giorni: se si ricarica la pagina non si perde (la ricerca costa).
const storageKey = (tripId: string) => `gr-hotels-${tripId}`;
const KEEP_MS = 7 * 24 * 3600 * 1000;

function readSaved(tripId: string): Found | null {
  try {
    const raw = window.localStorage.getItem(storageKey(tripId));
    if (!raw) return null;
    const data = JSON.parse(raw) as { at: number; found: Found };
    if (!data?.found?.stays || Date.now() - data.at > KEEP_MS) return null;
    return data.found;
  } catch {
    return null;
  }
}

function writeSaved(tripId: string, found: Found | null) {
  try {
    if (found) window.localStorage.setItem(storageKey(tripId), JSON.stringify({ at: Date.now(), found }));
    else window.localStorage.removeItem(storageKey(tripId));
  } catch {
    // spazio pieno o navigazione privata: pazienza
  }
}

// «Suggerisci strutture ricettive»: breve sondaggio → ricerca → l'agenzia sceglie una struttura per
// sistemazione → la scelta va nell'attività «Alloggio» dell'itinerario.
export default function HotelsModal({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<HotelPrefs>(EMPTY_HOTEL_PREFS);
  const [found, setFound] = useState<Found | null>(null);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [applied, setApplied] = useState<number | null>(null);
  const [rules, setRules] = useState("");
  const [useMemory, setUseMemory] = useState(true);

  useEffect(() => {
    const saved = readSaved(tripId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage si legge solo nel browser, dopo il montaggio
    if (saved) setFound(saved);
    getHotelRules()
      .then((text) => setRules((current) => current || text))
      .catch(() => undefined);
  }, [tripId]);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await proposeHotels(tripId, prefs, { rules, useMemory });
      if ("error" in r) setError(r.error);
      else {
        setFound(r);
        setPicked({});
        writeSaved(tripId, r);
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  const choices = found
    ? found.stays.flatMap((stay) => {
        const index = picked[stay.activityId];
        const option = index === undefined ? null : stay.options[index];
        return option
          ? [{ activityId: stay.activityId, name: option.name, area: option.area, why: option.why, place: stay.place ?? "", rating: option.rating ?? "", bookingUrl: option.bookingUrl ?? null }]
          : [];
      })
    : [];

  async function apply() {
    if (choices.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applyHotelChoices(tripId, choices, prefs.budget ?? null);
      if ("error" in r) setError(r.error);
      else {
        setApplied(r.applied);
        writeSaved(tripId, null);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  function newSearch() {
    setFound(null);
    setPicked({});
    setError(null);
    writeSaved(tripId, null);
  }

  return (
    <Modal title={t("hotelsTitle")} icon={<AssistantIcon size={26} />} wide={!!found && applied === null} onClose={() => !busy && onClose()}>
      {applied !== null ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{applied === 1 ? t("hotelsAppliedOne") : fill(t("hotelsApplied"), { n: applied })}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : found ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{fill(t("hotelsPick"), { date: found.searchedOn })}</p>
          <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
            {found.stays.map((stay) => (
              <section key={stay.activityId} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-800">
                  {fill(t("hotelsDay"), { n: stay.day })} · {stay.title}
                  {stay.place && <span className="font-normal text-slate-500"> · {stay.place}</span>}
                  {stay.source === "archive" && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{t("hotelsFromArchive")}</span>}
                  {stay.source === "memory" && <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">{t("hotelsFromMemory")}</span>}
                </p>
                {stay.options.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">{t("hotelsNone")}</p>
                ) : (
                  <div className="mt-2 flex flex-col gap-2">
                    {stay.options.map((option, index) => {
                      const on = picked[stay.activityId] === index;
                      return (
                        <div
                          key={index}
                          className={`flex flex-wrap items-start gap-3 rounded-lg border bg-white p-2.5 transition ${on ? "border-gr-primary ring-2 ring-gr-primary/30" : "border-slate-200"}`}
                        >
                          <button
                            type="button"
                            onClick={() => setPicked((prev) => ({ ...prev, [stay.activityId]: index }))}
                            aria-pressed={on}
                            className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                          >
                            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-gr-primary bg-gr-primary text-white" : "border-slate-300 bg-white"}`}>
                              {on && <Check size={13} />}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-medium text-slate-900">{option.name}</span>
                              {(option.area || option.rating) && (
                                <span className="block text-xs text-slate-500">
                                  {option.area}
                                  {option.area && option.rating && " · "}
                                  {option.rating && <span className="font-medium text-amber-700">★ {option.rating}</span>}
                                </span>
                              )}
                              {option.why && <span className="mt-0.5 block text-xs text-slate-600">{option.why}</span>}
                            </span>
                          </button>
                          <div className="flex shrink-0 flex-wrap gap-1.5">
                            <a href={siteSearchUrl(option.name)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                              {t("hotelsFindSite")} <ExternalLink size={11} />
                            </a>
                            <a href={bookingSearchUrl(option, stay.location)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                              {t("hotelsBooking")} <ExternalLink size={11} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                    {picked[stay.activityId] !== undefined && (
                      <button
                        type="button"
                        onClick={() =>
                          setPicked((prev) => {
                            const next = { ...prev };
                            delete next[stay.activityId];
                            return next;
                          })
                        }
                        className="w-fit text-xs font-medium text-slate-500 underline decoration-dotted"
                      >
                        {t("hotelsKeep")}
                      </button>
                    )}
                  </div>
                )}
              </section>
            ))}
          </div>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={newSearch} disabled={busy} className={btnGhost}>
              {t("hotelsNewSearch")}
            </button>
            <button type="button" onClick={apply} disabled={busy || choices.length === 0} className={btnPrimary}>
              {busy ? t("oneMoment") : fill(t("hotelsApply"), { n: choices.length })}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("hotelsIntro", { name: ASSISTANT_NAME })}</p>
          {!busy && (
            <>
              <HotelPrefsForm value={prefs} onChange={setPrefs} />
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-700">
                {t("hotelsRules")}
                <textarea
                  value={rules}
                  maxLength={1000}
                  rows={2}
                  onChange={(e) => setRules(e.target.value)}
                  placeholder={t("hotelsRulesPlaceholder")}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-normal text-slate-800"
                />
                <span className="font-normal text-slate-500">{t("hotelsRulesHint")}</span>
              </label>
              <label className="flex items-start gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={useMemory} onChange={(e) => setUseMemory(e.target.checked)} className="mt-0.5" />
                <span>
                  {t("hotelsUseMemory")}
                  <span className="block text-xs text-slate-500">{t("hotelsUseMemoryHint")}</span>
                </span>
              </label>
            </>
          )}
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("hotelsSearching", { name: ASSISTANT_NAME })} hint={t("hotelsSearchingHint")} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
              {t("cancel")}
            </button>
            <button type="button" onClick={run} disabled={busy} className={btnPrimary}>
              {busy ? t("oneMoment") : t("hotelsSearch")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
