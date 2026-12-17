"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/Modal";
import AssistantIcon from "@/components/AssistantIcon";
import { ZefiroThinking } from "@/components/Zefiro";
import { ZEFIRO_ACTION_EVENT } from "@/components/ZefiroFloating";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { activityTypes } from "@/lib/activityTypes";
import type { PromptStyle } from "@/lib/types";
import type { Suggestion } from "@/lib/tripToolsAi";
import {
  applyActivityPhotos,
  applyChecklist,
  applyDescriptions,
  applyHotels,
  applySuggestions,
  proposeActivityPhotos,
  proposeChecklist,
  proposeDescriptions,
  proposeHotels,
  proposeSuggestions,
  type DescribeProposal,
  type PhotoProposal,
} from "@/lib/actions/zefiroTools";
import { thumbOf } from "@/lib/photoSrc";
import { useTexts } from "@/components/I18nProvider";
import { ZEFIRO_TRIP_TEXTS } from "./zefiroTrip.texts";
import HotelPrefsForm from "@/components/HotelPrefsForm";
import { EMPTY_HOTEL_PREFS, type HotelPrefs } from "@/lib/hotelPrefs";

type Tool = "describe" | "checklist" | "suggest" | "photos" | "hotels" | null;

const btnPrimary = "rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-50";
const btnGhost = "rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60";
const inputClass = "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

// Tre strumenti di Zefiro dentro il viaggio: completa le descrizioni, checklist, suggerisci attività.
// Si aprono dal personaggio o dal menu «Zefiro» dell'itinerario.
export default function ZefiroTripTools({
  tripId,
  mode,
  days,
  promptStyles,
  missingDescriptions,
}: {
  tripId: string;
  mode: "activities" | "days";
  days: { id: string; label: string }[];
  promptStyles: PromptStyle[];
  missingDescriptions: number;
}) {
  const [tool, setTool] = useState<Tool>(null);

  useEffect(() => {
    const onAction = (event: Event) => {
      const d = (event as CustomEvent).detail;
      if (d === "trip-describe") setTool("describe");
      else if (d === "trip-checklist") setTool("checklist");
      else if (d === "trip-suggest") setTool("suggest");
      else if (d === "trip-photos") setTool("photos");
      else if (d === "trip-hotels") setTool("hotels");
    };
    window.addEventListener(ZEFIRO_ACTION_EVENT, onAction);
    return () => window.removeEventListener(ZEFIRO_ACTION_EVENT, onAction);
  }, []);

  if (!tool) return null;
  const close = () => setTool(null);
  if (tool === "describe") return <DescribeModal tripId={tripId} mode={mode} promptStyles={promptStyles} missing={missingDescriptions} onClose={close} />;
  if (tool === "checklist") return <ChecklistModal tripId={tripId} onClose={close} />;
  if (tool === "photos") return <PhotosModal tripId={tripId} onClose={close} />;
  if (tool === "hotels") return <HotelsModal tripId={tripId} onClose={close} />;
  return <SuggestModal tripId={tripId} mode={mode} days={days} promptStyles={promptStyles} onClose={close} />;
}

function StyleSelect({ promptStyles, value, onChange }: { promptStyles: PromptStyle[]; value: string; onChange: (v: string) => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  if (promptStyles.length === 0) return null;
  return (
    <div>
      <label htmlFor="zt_style" className="mb-1 block text-sm font-medium text-slate-700">
        {t("writingStyle")}
      </label>
      <select id="zt_style" value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">{t("noStyle")}</option>
        {promptStyles.map((s) => (
          <option key={s.id} value={s.id}>
            {s.title}
          </option>
        ))}
      </select>
    </div>
  );
}

// ── Completa le descrizioni ──────────────────────────────────────────────

function DescribeModal({ tripId, mode, promptStyles, missing, onClose }: { tripId: string; mode: "activities" | "days"; promptStyles: PromptStyle[]; missing: number; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [style, setStyle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<(DescribeProposal & { keep: boolean })[] | null>(null);
  const [capped, setCapped] = useState(false);
  const [done, setDone] = useState<number | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await proposeDescriptions(tripId, style || null);
      if ("error" in r) setError(r.error);
      else {
        setItems(r.items.map((i) => ({ ...i, keep: true })));
        setCapped(r.capped);
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    const chosen = (items ?? []).filter((i) => i.keep).map((i) => ({ id: i.id, description: i.description }));
    if (chosen.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applyDescriptions(tripId, chosen);
      if ("error" in r) setError(r.error);
      else {
        setDone(r.applied);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  const chosenCount = items?.filter((i) => i.keep).length ?? 0;
  return (
    <Modal title={t("describeTitle")} icon={<AssistantIcon size={26} />} onClose={() => !busy && onClose()}>
      {done !== null ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{done === 1 ? t("descDoneOne") : t("descDoneMany", { n: done })}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : items ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("descReview")}</p>
          {capped && <p className="text-xs text-amber-700">{t("descCapped")}</p>}
          <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.id}>
                <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${i.keep ? "border-gr-accent bg-gr-cream/60" : "border-slate-200 opacity-70"}`}>
                  <input type="checkbox" checked={i.keep} onChange={(e) => setItems((prev) => prev?.map((x) => (x.id === i.id ? { ...x, keep: e.target.checked } : x)) ?? null)} className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="min-w-0 text-sm text-slate-800">
                    <span className="block text-xs font-semibold text-slate-500">
                      {t("dayTitle", { n: i.day, title: i.title })}
                    </span>
                    {i.description}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("savingDescs")} hint={t("fewSeconds")} />}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setItems(null)} disabled={busy} className={btnGhost}>
              {t("back")}
            </button>
            <button type="button" onClick={apply} disabled={busy || chosenCount === 0} className={btnPrimary}>
              {chosenCount === 1 ? t("addDescOne") : t("addDescMany", { n: chosenCount })}
            </button>
          </div>
        </div>
      ) : mode === "days" ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{t("descFullDay")}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : missing === 0 ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{t("descAllDone")}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">
            {t("descIntroA", { name: ASSISTANT_NAME })}<strong>{missing}</strong>{t("descIntroB")}
          </p>
          <StyleSelect promptStyles={promptStyles} value={style} onChange={setStyle} />
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("writing", { name: ASSISTANT_NAME })} hint={t("writingHint")} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
              {t("cancel")}
            </button>
            <button type="button" onClick={run} disabled={busy} className={btnPrimary}>
              {busy ? t("oneMoment") : t("writeDescs")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Checklist ────────────────────────────────────────────────────────────

function ChecklistModal({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<{ label: string; keep: boolean }[] | null>(null);
  const [done, setDone] = useState<number | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await proposeChecklist(tripId);
      if ("error" in r) setError(r.error);
      else setItems(r.items.map((label) => ({ label, keep: true })));
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    const chosen = (items ?? []).filter((i) => i.keep).map((i) => i.label);
    if (chosen.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applyChecklist(tripId, chosen);
      if ("error" in r) setError(r.error);
      else {
        setDone(r.added);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  const chosenCount = items?.filter((i) => i.keep).length ?? 0;
  return (
    <Modal title={t("checklistTitle")} icon={<AssistantIcon size={26} />} onClose={() => !busy && onClose()}>
      {done !== null ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{done === 1 ? t("checkDoneOne") : t("checkDoneMany", { n: done })}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : items ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("checkReview")}</p>
          <ul className="flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto pr-1">
            {items.map((i, index) => (
              <li key={index}>
                <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 ${i.keep ? "border-gr-accent bg-gr-cream/60" : "border-slate-200 opacity-70"}`}>
                  <input type="checkbox" checked={i.keep} onChange={(e) => setItems((prev) => prev?.map((x, j) => (j === index ? { ...x, keep: e.target.checked } : x)) ?? null)} className="mt-0.5 h-4 w-4 shrink-0" />
                  <span className="text-sm text-slate-800">{i.label}</span>
                </label>
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setItems(null)} disabled={busy} className={btnGhost}>
              {t("back")}
            </button>
            <button type="button" onClick={apply} disabled={busy || chosenCount === 0} className={btnPrimary}>
              {busy ? t("adding") : chosenCount === 1 ? t("addItemOne") : t("addItemMany", { n: chosenCount })}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">
            {t("checkIntro", { name: ASSISTANT_NAME })}
          </p>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("preparingChecklist", { name: ASSISTANT_NAME })} hint={t("fewSeconds")} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
              {t("cancel")}
            </button>
            <button type="button" onClick={run} disabled={busy} className={btnPrimary}>
              {busy ? t("oneMoment") : t("prepareChecklist")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Strutture ricettive ──────────────────────────────────────────────────

function HotelsModal({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [prefs, setPrefs] = useState<HotelPrefs>(EMPTY_HOTEL_PREFS);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await proposeHotels(tripId, prefs);
      if ("error" in r) setError(r.error);
      else setNote(r.note);
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!note) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applyHotels(tripId, note);
      if ("error" in r) setError(r.error);
      else {
        setSaved(true);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={t("hotelsTitle")} icon={<AssistantIcon size={26} />} onClose={() => !busy && onClose()}>
      {saved ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{t("hotelsSaved")}</p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : note ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("hotelsReview")}</p>
          <pre className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-3 font-sans text-sm text-slate-800">{note}</pre>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setNote(null)} disabled={busy} className={btnGhost}>
              {t("back")}
            </button>
            <button type="button" onClick={save} disabled={busy} className={btnPrimary}>
              {busy ? t("oneMoment") : t("hotelsSave")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("hotelsIntro", { name: ASSISTANT_NAME })}</p>
          {!busy && <HotelPrefsForm value={prefs} onChange={setPrefs} />}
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

// ── Suggerisci attività ──────────────────────────────────────────────────

function SuggestModal({ tripId, mode, days, promptStyles, onClose }: { tripId: string; mode: "activities" | "days"; days: { id: string; label: string }[]; promptStyles: PromptStyle[]; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [dayId, setDayId] = useState(days[0]?.id ?? "");
  const [preference, setPreference] = useState("");
  const [style, setStyle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<(Suggestion & { keep: boolean })[] | null>(null);
  const [done, setDone] = useState<number | null>(null);

  async function run() {
    if (!dayId) return;
    setBusy(true);
    setError(null);
    try {
      const r = await proposeSuggestions(tripId, dayId, preference, style || null);
      if ("error" in r) setError(r.error);
      else setItems(r.suggestions.map((s) => ({ ...s, keep: false })));
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    const chosen = (items ?? []).filter((i) => i.keep).map(({ keep: _keep, ...s }) => s);
    if (chosen.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applySuggestions(tripId, dayId, chosen);
      if ("error" in r) setError(r.error);
      else {
        setDone(r.added);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  const chosenCount = items?.filter((i) => i.keep).length ?? 0;
  const dayLabel = days.find((d) => d.id === dayId)?.label ?? "";
  return (
    <Modal title={t("suggestTitle")} icon={<AssistantIcon size={26} />} onClose={() => !busy && onClose()}>
      {days.length === 0 ? (
        <p className="text-sm text-slate-700">{t("addDayFirst")}</p>
      ) : done !== null ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">
            {done === 1 ? t("actDoneOne", { day: dayLabel }) : t("actDoneMany", { n: done, day: dayLabel })}
          </p>
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : items ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("pickToAdd", { day: dayLabel })}</p>
          <ul className="flex flex-col gap-2">
            {items.map((s, index) => {
              const meta = activityTypes[s.activity_type];
              return (
                <li key={index}>
                  <label className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 ${s.keep ? "border-gr-accent bg-gr-cream/60" : "border-slate-200"}`}>
                    <input type="checkbox" checked={s.keep} onChange={(e) => setItems((prev) => prev?.map((x, j) => (j === index ? { ...x, keep: e.target.checked } : x)) ?? null)} className="mt-0.5 h-4 w-4 shrink-0" />
                    <span className="min-w-0 text-sm text-slate-800">
                      <span className="flex flex-wrap items-center gap-2">
                        <strong>
                          {s.start_time ? `${s.start_time} ` : ""}
                          {s.title}
                        </strong>
                        <span style={{ color: meta.color, borderColor: meta.color }} className="rounded-full border px-1.5 text-[11px] font-medium">
                          {meta.label}
                        </span>
                      </span>
                      {s.location && <span className="block text-xs text-slate-500">{s.location}</span>}
                      <span className="block">{s.description}</span>
                      <span className="block text-xs italic text-slate-500">{s.why}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {mode === "days" && <p className="text-xs text-slate-500">{t("daysModeNote")}</p>}
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setItems(null)} disabled={busy} className={btnGhost}>
              {t("back")}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={run} disabled={busy} className={btnGhost}>
                {t("moreIdeas")}
              </button>
              <button type="button" onClick={apply} disabled={busy || chosenCount === 0} className={btnPrimary}>
                {busy ? t("adding") : chosenCount === 1 ? t("addActOne") : t("addActMany", { n: chosenCount })}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">
            {t("suggestIntro", { name: ASSISTANT_NAME })}
          </p>
          <div>
            <label htmlFor="zt_day" className="mb-1 block text-sm font-medium text-slate-700">
              {t("whichDay")}
            </label>
            <select id="zt_day" value={dayId} onChange={(e) => setDayId(e.target.value)} className={inputClass}>
              {days.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="zt_pref" className="mb-1 block text-sm font-medium text-slate-700">
              {t("lookingFor")}
            </label>
            <input id="zt_pref" value={preference} onChange={(e) => setPreference(e.target.value)} placeholder={t("lookingForPh")} className={inputClass} />
          </div>
          <StyleSelect promptStyles={promptStyles} value={style} onChange={setStyle} />
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("thinking", { name: ASSISTANT_NAME })} hint={t("fewSeconds")} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
              {t("cancel")}
            </button>
            <button type="button" onClick={run} disabled={busy || !dayId} className={btnPrimary}>
              {busy ? t("oneMoment") : t("suggest")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Foto delle attività ─────────────────────────────────────────────────

function PhotosModal({ tripId, onClose }: { tripId: string; onClose: () => void }) {
  const t = useTexts(ZEFIRO_TRIP_TEXTS);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<(PhotoProposal & { keep: boolean[] })[] | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [limited, setLimited] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [redo, setRedo] = useState(false);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const r = await proposeActivityPhotos(tripId, redo);
      if ("error" in r) setError(r.error);
      else {
        setItems(r.items.map((i) => ({ ...i, keep: i.photos.map(() => true) })));
        setRemaining(r.remaining);
        setLimited(Boolean(r.limited));
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  async function apply() {
    const picks = (items ?? [])
      .map((i) => ({ id: i.id, places: i.places, photos: i.photos.filter((_, k) => i.keep[k]) }))
      .filter((i) => i.photos.length > 0);
    if (picks.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await applyActivityPhotos(tripId, picks, redo);
      if ("error" in r) setError(r.error);
      else {
        setDone(r.added);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id: string, k: number) =>
    setItems((prev) => prev?.map((x) => (x.id === id ? { ...x, keep: x.keep.map((v, j) => (j === k ? !v : v)) } : x)) ?? null);
  const chosenCount = (items ?? []).reduce((n, i) => n + i.keep.filter(Boolean).length, 0);

  return (
    <Modal title={t("photosTitle")} icon={<AssistantIcon size={26} />} onClose={() => !busy && onClose()} wide>
      {done !== null ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-slate-700">{done === 1 ? t("photosDoneOne") : t("photosDoneMany", { n: done })}</p>
          {remaining > 0 && <p className="text-xs text-slate-500">{t("photosRemaining", { n: remaining })}</p>}
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className={btnPrimary}>
              {t("close")}
            </button>
          </div>
        </div>
      ) : items ? (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("photosReview")}</p>
          {limited && <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">{t("photosLimited")}</p>}
          <ul className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.id} className="rounded-lg border border-slate-200 p-2.5">
                <p className="mb-2 text-xs font-semibold text-slate-600">
                  {t("dayTitle", { n: i.day, title: i.title })}
                  {activityTypes[i.type as keyof typeof activityTypes] && (
                    <span className="ml-1.5 font-normal text-slate-400">· {activityTypes[i.type as keyof typeof activityTypes].label}</span>
                  )}
                </p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {i.photos.map((p, k) => (
                    <button
                      key={p.file}
                      type="button"
                      onClick={() => toggle(i.id, k)}
                      aria-pressed={i.keep[k]}
                      className={`relative aspect-[4/3] overflow-hidden rounded-md ring-2 transition ${i.keep[k] ? "ring-gr-accent" : "opacity-40 ring-transparent grayscale"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumbOf(p.url, 500)} alt="" loading="lazy" className="h-full w-full object-cover" />
                      <span className={`absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${i.keep[k] ? "bg-gr-primary text-white" : "bg-white/80 text-slate-400"}`}>
                        {i.keep[k] ? "✓" : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("savingPhotos")} hint={t("fewSeconds")} />}
          <div className="flex items-center justify-between gap-2">
            <button type="button" onClick={() => setItems(null)} disabled={busy} className={btnGhost}>
              {t("back")}
            </button>
            <button type="button" onClick={apply} disabled={busy || chosenCount === 0} className={btnPrimary}>
              {chosenCount === 1 ? t("addPhotoOne") : t("addPhotoMany", { n: chosenCount })}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="-mt-2 text-sm text-slate-500">{t("photosIntro", { name: ASSISTANT_NAME })}</p>
          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={redo} onChange={(e) => setRedo(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
            {t("photosRedo", { name: ASSISTANT_NAME })}
          </label>
          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
          {busy && <ZefiroThinking title={t("searchingPhotos", { name: ASSISTANT_NAME })} hint={t("searchingPhotosHint")} />}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={btnGhost}>
              {t("cancel")}
            </button>
            <button type="button" onClick={run} disabled={busy} className={btnPrimary}>
              {busy ? t("oneMoment") : t("searchPhotos")}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
