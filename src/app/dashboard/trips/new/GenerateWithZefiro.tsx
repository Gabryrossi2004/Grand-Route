"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, BookOpen, CheckCircle2, Loader2, RotateCcw, Search, Sparkles } from "lucide-react";
import type { Client, PromptStyle } from "@/lib/types";
import type { GeneratedItinerary } from "@/lib/itineraryAi";
import Modal from "@/components/Modal";
import DateField from "@/components/DateField";
import DropzoneUpload from "@/components/DropzoneUpload";
import GuidedBrief from "./GuidedBrief";
import AiQuestions, { formatClarifications } from "@/components/AiQuestions";
import AssistantIcon from "@/components/AssistantIcon";
import { ZefiroThinking } from "@/components/Zefiro";
import ItineraryModePicker from "@/components/ItineraryModePicker";
import type { ItineraryMode } from "@/lib/itineraryMode";
import { ZEFIRO_ACTION_EVENT } from "@/components/ZefiroFloating";
import HotelPrefsForm from "@/components/HotelPrefsForm";
import { EMPTY_HOTEL_PREFS, type HotelPrefs } from "@/lib/hotelPrefs";
import { addHotelSuggestions, applyProposalsToTrip, consultProposals, createTripFromProposals, generateProposal, planTripWithZefiro, type PlanOk } from "./zefiroActions";
import { destinationOptions, listAgencyItineraries, type DestinationOption } from "@/lib/actions/agencyItineraries";
import { useTexts } from "@/components/I18nProvider";
import { fill } from "@/lib/i18n/texts";
import { NEW_TRIP_TEXTS } from "@/components/newTrip.texts";

const inputClass = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent";
const labelClass = "mb-1 block text-sm font-medium text-slate-700";

type Proposal = {
  name: string;
  route: string;
  summary: string;
  status: "loading" | "ready" | "error";
  itinerary?: GeneratedItinerary;
  error?: string;
  keep: boolean;
  agency?: boolean;
  // strutture già cercate sul web per questa proposta (non si ripete la ricerca)
  hotelsDone?: boolean;
};

function isRedirect(error: unknown) {
  return Boolean(error && typeof error === "object" && "digest" in error && String((error as { digest: string }).digest).startsWith("NEXT_REDIRECT"));
}

// "Genera con Zefiro": si descrive il viaggio a grandi linee (o nel dettaglio) e Zefiro prepara
// una proposta, oppure tre se la richiesta è generica. Si scelgono quelle da tenere (le altre
// diventano varianti dello stesso viaggio) e si crea tutto in un colpo.
export default function GenerateWithZefiro({
  clients,
  promptStyles,
  trip,
  showButton = true,
  traveler = null,
  defaultMode,
}: {
  clients: Client[];
  promptStyles: PromptStyle[];
  // Dentro un viaggio già creato: le proposte vanno qui (se vuoto) o diventano varianti
  trip?: { id: string; hasContent: boolean; startDate: string | null; mode?: ItineraryMode };
  showButton?: boolean;
  // Viaggiatore privato: itinerari AI rimasti questo mese (solo testo, nessun file, nessuno stile)
  traveler?: { left: number; total: number } | null;
  // modo predefinito dell'agenzia per i viaggi nuovi (Impostazioni → Funzioni del gestionale)
  defaultMode?: ItineraryMode;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // «choose» = le due strade: Genera itinerario (AI) o Consulta proposte (libreria, gratis)
  const [phase, setPhase] = useState<"choose" | "browse" | "brief" | "questions" | "review" | "done">("choose");
  // «Guidato» = domande una alla volta (senza AI); «Libero» = descrizione a parole
  const [briefMode, setBriefMode] = useState<"guided" | "free">("guided");
  const [briefText, setBriefText] = useState("");
  // Proposte pronte dalla libreria (gratis): si mostrano prima di chiedere a Zefiro
  const [libraryLabel, setLibraryLabel] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState("");
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [plan, setPlan] = useState<PlanOk | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [clientId, setClientId] = useState("");
  const [startDate, setStartDate] = useState(trip?.startDate ?? "");
  const [itineraryMode, setItineraryMode] = useState<ItineraryMode>(trip?.mode ?? defaultMode ?? "activities");
  const [saving, setSaving] = useState(false);
  // «Segnalami le strutture ricettive»: ricerca sul web al momento del salvataggio (solo agenzie)
  const [wantHotels, setWantHotels] = useState(false);
  const [hotelPrefs, setHotelPrefs] = useState<HotelPrefs>(EMPTY_HOTEL_PREFS);
  const [searchingHotels, setSearchingHotels] = useState(false);
  const briefRef = useRef<HTMLTextAreaElement>(null);
  const lastForm = useRef<FormData | null>(null);

  // Si apre dal pulsante, dal personaggio fluttuante o arrivando da "Creami un viaggio".
  useEffect(() => {
    const wanted = trip ? "trip-generate" : "new-trip";
    const wantedProposals = trip ? "trip-proposals" : "new-trip-proposals";
    const onAction = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail === wanted || detail === wantedProposals) {
        resetAll(detail === wanted ? "brief" : "browse");
        setOpen(true);
      }
    };
    window.addEventListener(ZEFIRO_ACTION_EVENT, onAction);
    const params = !trip ? new URLSearchParams(window.location.search) : null;
    const param = params?.get("zefiro") ?? null;
    // la barra di Zefiro può portare qui con la descrizione già scritta («?brief=…»)
    const preset = param === "genera" ? (params?.get("brief") ?? "").trim().slice(0, 600) : "";
    const timer = param
      ? window.setTimeout(() => {
          resetAll(param === "proposte" ? "browse" : param === "genera" ? "brief" : "choose");
          if (preset) {
            setBriefMode("free");
            setBriefText(preset);
          }
          setOpen(true);
        }, 0)
      : null;
    return () => {
      window.removeEventListener(ZEFIRO_ACTION_EVENT, onAction);
      if (timer) window.clearTimeout(timer);
    };
  }, [trip]);

  function close() {
    if (planning || saving) return;
    setOpen(false);
    if (phase === "done") router.refresh();
  }

  // Riparte da capo sulla schermata indicata (la scelta, la ricerca delle proposte o la richiesta a Zefiro)
  function resetAll(to: "choose" | "browse" | "brief") {
    setLibraryLabel(null);
    setPhase(to);
    setBriefMode("guided");
    setBriefText("");
    setError(null);
    setQuestions([]);
    setAnswers([]);
    setPlan(null);
    setProposals([]);
    setWantHotels(false);
    setHotelPrefs(EMPTY_HOTEL_PREFS);
  }

  function openChooser() {
    resetAll("choose");
    setOpen(true);
  }

  function reset() {
    setLibraryLabel(null);
    setPhase("brief");
    setError(null);
    setQuestions([]);
    setAnswers([]);
    setPlan(null);
    setProposals([]);
  }

  function runProposal(index: number, base: PlanOk, concept: { name: string; route: string; summary: string }) {
    setProposals((prev) => prev.map((p, i) => (i === index ? { ...p, status: "loading", error: undefined } : p)));
    generateProposal({ brief: base.brief, concept, durationDays: base.durationDays, styleId: base.styleId, faithful: base.mode === "single" })
      .then((result) => {
        setProposals((prev) =>
          prev.map((p, i) =>
            i !== index
              ? p
              : "error" in result
                ? { ...p, status: "error", error: result.error }
                : { ...p, status: "ready", itinerary: result.itinerary },
          ),
        );
      })
      .catch(() => {
        setProposals((prev) => prev.map((p, i) => (i === index ? { ...p, status: "error", error: t("connectionRetry") } : p)));
      });
  }

  async function runPlan(formData: FormData) {
    setPlanning(true);
    setError(null);
    try {
      const result = await planTripWithZefiro(formData);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if ("questions" in result) {
        setQuestions(result.questions);
        setAnswers(result.questions.map(() => ""));
        setPhase("questions");
        return;
      }
      if ("direct" in result) {
        setPlan(null);
        setTitle(result.direct.title);
        setDestination("");
        setProposals([{ name: "", route: "", summary: "", status: "ready", itinerary: result.direct.itinerary, keep: true }]);
        setPhase("review");
        return;
      }
      const p = result.plan;
      setPlan(p);
      setTitle(p.title);
      setDestination(p.destination ?? "");
      setProposals(p.concepts.map((c) => ({ ...c, status: "loading", keep: true })));
      setPhase("review");
      // Le proposte si scrivono insieme: il tempo totale è quello di una sola.
      p.concepts.forEach((c, i) => runProposal(i, p, c));
    } catch {
      setError(t("somethingWrong"));
    } finally {
      setPlanning(false);
    }
  }

  function onSubmitBrief(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (planning) return;
    const formData = new FormData(event.currentTarget);
    lastForm.current = formData;
    const file = formData.get("file");
    const hasFile = file instanceof File && file.size > 0;
    if (hasFile) {
      void runPlan(formData);
      return;
    }
    void runPlan(formData);
  }

  // «Consulta proposte»: itinerari pronti per la destinazione scelta (gratis, nessuna AI)
  async function showProposals(input: { kind: "country" | "italy"; key: string } | { text: string }) {
    setPlanning(true);
    setError(null);
    try {
      const lib = await consultProposals(input);
      if (!lib || lib.proposals.length === 0) {
        setError(
          lib
            ? fill(t("noReadyIdeas"), { place: lib.label })
            : t("placeNotFound"),
        );
        return;
      }
      lastForm.current = null;
      setPlan(null);
      setLibraryLabel(lib.label);
      setTitle(`${lib.label} · ${lib.proposals[0].name}`);
      setDestination(lib.label);
      setProposals(lib.proposals.map((p, i) => ({ name: p.name, route: p.route, summary: p.summary, status: "ready", itinerary: p.itinerary, keep: i === 0, agency: p.agency })));
      setPhase("review");
    } catch {
      setError(t("somethingWrong"));
    } finally {
      setPlanning(false);
    }
  }

  // Dalle proposte della libreria a nuove proposte scritte da Zefiro (con AI)
  function generateWithAi() {
    if (planning) return;
    const label = libraryLabel;
    resetAll("brief");
    if (label) {
      setBriefText(fill(t("tripTo"), { place: label }));
      setBriefMode("free");
    }
  }

  function onContinueWithAnswers() {
    if (!lastForm.current || planning) return;
    const formData = new FormData();
    lastForm.current.forEach((value, key) => { if (key !== "clarifications") formData.append(key, value); });
    formData.set("clarifications", formatClarifications(questions, answers));
    void runPlan(formData);
  }

  const selected = proposals.filter((p) => p.keep);
  const waiting = selected.some((p) => p.status === "loading");
  const unusable = selected.some((p) => p.status === "error");
  const canSave = selected.length > 0 && !waiting && !unusable && (trip ? true : title.trim().length > 0) && !saving;

  // Prima di salvare: strutture consigliate per ogni sistemazione delle proposte scelte (in parallelo).
  // Se la ricerca non riesce si salva lo stesso, senza strutture.
  async function withHotels(list: Proposal[]): Promise<Proposal[]> {
    if (!wantHotels || traveler) return list;
    const brief = plan?.brief ?? String(lastForm.current?.get("brief") ?? "").trim();
    const todo = list.filter((p) => !p.hotelsDone && p.itinerary);
    if (todo.length === 0) return list;
    setSearchingHotels(true);
    try {
      const results = await Promise.all(
        list.map(async (p) => {
          if (p.hotelsDone || !p.itinerary) return p;
          const result = await addHotelSuggestions({ brief: brief || title, itinerary: p.itinerary, prefs: hotelPrefs }).catch(() => null);
          if (!result || "error" in result) return p;
          return { ...p, itinerary: result.itinerary, hotelsDone: true };
        }),
      );
      setProposals((prev) => prev.map((p) => results.find((r) => r.name === p.name && r.route === p.route) ?? p));
      return results;
    } finally {
      setSearchingHotels(false);
    }
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const chosen = await withHotels(selected);
      if (trip) {
        const applied = await applyProposalsToTrip({
          tripId: trip.id,
          startDate: startDate || null,
          itineraryMode,
          proposals: chosen.map((p) => ({ name: p.name || title, itinerary: p.itinerary as GeneratedItinerary })),
        });
        if ("error" in applied) {
          setError(applied.error);
          return;
        }
        setDoneMessage(
          applied.filled
            ? applied.variants > 0
              ? fill(t("filledWithVariants"), { variants: (applied.variants === 1 ? t("variantsOne") : fill(t("variantsMany"), { n: applied.variants })) })
              : t("filled")
            : fill(t("notTouched"), { variants: (applied.variants === 1 ? t("variantsOne") : fill(t("variantsMany"), { n: applied.variants })) }),
        );
        setPhase("done");
        router.refresh();
        return;
      }
      const result = await createTripFromProposals({
        title: title.trim(),
        destination: destination.trim() || null,
        clientId: clientId || null,
        startDate: startDate || null,
        itineraryMode,
        proposals: chosen.map((p) => ({ name: p.name || title, itinerary: p.itinerary as GeneratedItinerary })),
      });
      if (result?.error) setError(result.error);
    } catch (caught) {
      if (isRedirect(caught)) throw caught;
      setError(t("createFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {showButton && (
        <button
          type="button"
          onClick={openChooser}
          className="flex items-center gap-1.5 rounded-md bg-gr-primary px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-gr-primary-dark"
        >
          <Sparkles size={14} /> {t("zefiroItineraries")}
        </button>
      )}

      {open && (
        <Modal
          title={
            phase === "choose"
              ? t("zefiroCreate")
              : phase === "browse" || (phase === "review" && libraryLabel)
                ? t("browseIdeas")
                : t("generateWithZefiro")
          }
          icon={<AssistantIcon size={26} />}
          wide={phase === "review"}
          onClose={close}
        >
          {phase === "choose" && (
            <div className="flex flex-col gap-3">
              <p className="-mt-2 text-sm text-slate-500">{t("howStart")}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => resetAll("brief")}
                  className="flex flex-col gap-2 rounded-2xl border-2 border-gr-primary bg-white p-4 text-left transition hover:bg-[#eef2f8]"
                >
                  <span className="flex items-center gap-2 text-base font-semibold text-gr-primary">
                    <Sparkles size={18} /> {t("generateItinerary")}
                  </span>
                  <span className="text-sm text-slate-600">
                    {traveler
                      ? t("generateTravelerHint")
                      : t("generateAgencyHint")}
                  </span>
                  <span className="mt-auto w-fit rounded-full bg-gr-primary px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {traveler ? fill(t("createdWithAiCount"), { left: traveler.left, total: traveler.total }) : t("createdWithAi")}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => resetAll("browse")}
                  className="flex flex-col gap-2 rounded-2xl border-2 border-emerald-600 bg-white p-4 text-left transition hover:bg-emerald-50"
                >
                  <span className="flex items-center gap-2 text-base font-semibold text-emerald-800">
                    <BookOpen size={18} /> {t("browseIdeas")}
                  </span>
                  <span className="text-sm text-slate-600">
                    {traveler
                      ? t("browseTravelerHint")
                      : t("browseAgencyHint")}
                  </span>
                  <span className="mt-auto w-fit rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">{t("freeNoAi")}</span>
                </button>
              </div>
            </div>
          )}

          {phase === "browse" && (
            <BrowseProposals
              busy={planning}
              error={error}
              onPick={(input) => void showProposals(input)}
              onBack={() => resetAll("choose")}
              onAi={() => resetAll("brief")}
            />
          )}

          {phase === "brief" && briefMode === "guided" && (
            <GuidedBrief
              onDone={(text) => {
                setBriefText(text);
                setBriefMode("free");
              }}
              onSkip={() => setBriefMode("free")}
            />
          )}

          {phase === "brief" && briefMode === "free" && (
            <form onSubmit={onSubmitBrief} className="flex flex-col gap-3">
              <p className="-mt-2 text-sm text-slate-500">
                {traveler ? (
                  <>
                    {t("briefTravelerA")}
                    <strong>{fill(t("briefTravelerB"), { n: Math.min(3, traveler.left) })}</strong>
                    {fill(t("briefTravelerC"), { total: traveler.total })}
                    <strong>{traveler.left}</strong>
                    {t("briefTravelerD")}
                  </>
                ) : (
                  <>
                    {t("briefAgencyA")}
                    <strong>{t("briefAgencyB")}</strong>{t("briefAgencyC")}
                  </>
                )}
              </p>
              <textarea
                ref={briefRef}
                name="brief"
                rows={7}
                autoFocus
                key={briefText}
                defaultValue={briefText}
                placeholder={t("briefPh")}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => {
                  if (briefRef.current) briefRef.current.value = t("example");
                }}
                className="w-fit text-xs font-medium text-gr-primary underline decoration-dotted"
              >
                {t("insertExample")}
              </button>
              <button type="button" onClick={() => setBriefMode("guided")} className="w-fit text-xs font-medium text-gr-primary underline decoration-dotted">
                {t("backToGuided")}
              </button>
              {!traveler && !(trip && trip.hasContent) && <ItineraryModePicker value={itineraryMode} onChange={setItineraryMode} />}
              {!traveler && (
                <label className="flex items-start gap-2 text-sm text-slate-700">
                  <input type="checkbox" checked={wantHotels} onChange={(e) => setWantHotels(e.target.checked)} className="mt-0.5" />
                  <span>
                    {t("hotelsOption")}
                    <span className="block text-xs text-slate-500">{t("hotelsOptionHint")}</span>
                  </span>
                </label>
              )}
              {!traveler && wantHotels && <HotelPrefsForm value={hotelPrefs} onChange={setHotelPrefs} />}
              {!traveler && promptStyles.length > 0 && (
                <div>
                  <label htmlFor="gen_style" className={labelClass}>
                    {t("writingStyle")}
                  </label>
                  <select id="gen_style" name="prompt_style_id" defaultValue="" className={`${inputClass} bg-white`}>
                    <option value="">{t("noStyle")}</option>
                    {promptStyles.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {!traveler && (
                <DropzoneUpload
                  name="file"
                  accept="image/*,.heic,.heif,application/pdf,.pdf,.docx,.xlsx,.csv,.txt,.md"
                  label={t("draftUpload")}
                  autoSubmit={false}
                  multiple
                  forAi
                />
              )}
              {error && (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}
              {planning && (
                <ZefiroThinking title={t("readingTitle")} hint={t("readingHint")} />
              )}
              <div className="mt-1 flex items-center justify-end gap-2">
                <button type="button" onClick={close} disabled={planning} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
                  {t("cancel")}
                </button>
                <button type="submit" disabled={planning} className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
                  {planning ? t("oneMoment") : t("generateWithZefiro")}
                </button>
              </div>
            </form>
          )}

          {phase === "questions" && (
            <div className="flex flex-col gap-3">
              <AiQuestions
                questions={questions}
                answers={answers}
                onChange={(index, value) => setAnswers((prev) => prev.map((a, i) => (i === index ? value : a)))}
              />
              {error && (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}
              {planning && <ZefiroThinking title={t("preparingTitle")} hint={t("fewSeconds")} />}
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={reset} disabled={planning} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
                  {t("back")}
                </button>
                <button type="button" onClick={onContinueWithAnswers} disabled={planning} className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
                  {t("continue")}
                </button>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-slate-700">{doneMessage}</p>
              <div className="flex justify-end">
                <button type="button" onClick={close} className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark">
                  {t("close")}
                </button>
              </div>
            </div>
          )}

          {phase === "review" && (
            <div className="flex flex-col gap-4">
              {libraryLabel && (
                <div className="-mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
                  <span>
                    <strong>{fill(t("readyFor"), { place: libraryLabel })}</strong>{t("readyForHint")}
                  </span>
                  <button
                    type="button"
                    onClick={generateWithAi}
                    disabled={planning || saving}
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-emerald-700 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <Sparkles size={13} /> {t("generateNew")}
                  </button>
                </div>
              )}
              {planning && <ZefiroThinking title={t("readingTitle")} hint={t("newIdeasHint")} />}
              <p className="-mt-2 text-sm text-slate-500">
                {trip
                  ? trip.hasContent
                    ? t("reviewHasContent")
                    : t("reviewEmpty")
                  : proposals.length > 1
                    ? t("reviewMany")
                    : t("reviewOne")}
              </p>

              <div className="grid gap-3 md:grid-cols-2">
                {!trip && (
                  <div>
                    <label htmlFor="gen_title" className={labelClass}>
                      {t("tripTitle")}
                    </label>
                    <input id="gen_title" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
                  </div>
                )}
                {!trip && (
                  <div>
                    <label htmlFor="gen_destination" className={labelClass}>
                      {t("destination")}
                    </label>
                    <input id="gen_destination" value={destination} onChange={(e) => setDestination(e.target.value)} className={inputClass} />
                  </div>
                )}
                {!trip && clients.length > 0 && (
                  <div>
                    <label htmlFor="gen_client" className={labelClass}>
                      {t("clientOptional")}
                    </label>
                    <select id="gen_client" value={clientId} onChange={(e) => setClientId(e.target.value)} className={`${inputClass} bg-white`}>
                      <option value="">{t("none")}</option>
                      {clients.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label htmlFor="gen_start" className={labelClass}>
                    {t("departureOptional")}
                  </label>
                  <DateField id="gen_start" name="gen_start" value={startDate} onChange={setStartDate} className={inputClass} />
                  <p className="mt-1 text-xs text-slate-500">{t("datesAutoLater")}</p>
                </div>
              </div>

              <div className={`grid gap-3 ${proposals.length > 1 ? "lg:grid-cols-3" : ""}`}>
                {proposals.map((p, index) => (
                  <ProposalCard
                    key={index}
                    proposal={p}
                    single={proposals.length === 1}
                    onToggle={(keep) => setProposals((prev) => prev.map((x, i) => (i === index ? { ...x, keep } : x)))}
                    onRetry={plan ? () => runProposal(index, plan, p) : undefined}
                  />
                ))}
              </div>

              {error && (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button type="button" onClick={() => resetAll(libraryLabel ? "browse" : "choose")} disabled={saving} className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
                  <RotateCcw size={14} /> {libraryLabel ? t("otherDestination") : t("startOver")}
                </button>
                <div className="flex items-center gap-2">
                  {waiting && <span className="text-xs text-slate-500">{t("stillWriting")}</span>}
                  <button type="button" onClick={save} disabled={!canSave} className="rounded-md bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50">
                    {saving
                      ? searchingHotels
                        ? t("searchingHotels")
                        : t("saving")
                      : trip
                        ? selected.length > 1
                          ? fill(t("useN"), { n: selected.length })
                          : t("useThis")
                        : selected.length > 1
                          ? fill(t("createWithVariants"), { n: selected.length })
                          : t("createTheTrip")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}

function ProposalCard({
  proposal,
  single,
  onToggle,
  onRetry,
}: {
  proposal: Proposal;
  single: boolean;
  onToggle: (keep: boolean) => void;
  onRetry?: () => void;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const days = proposal.itinerary ? [...proposal.itinerary.days].sort((a, b) => a.day_index - b.day_index) : [];
  return (
    <div className={`flex min-w-0 flex-col gap-2 rounded-xl border p-4 ${proposal.keep ? "border-gr-accent bg-gr-cream/50" : "border-slate-200 bg-white opacity-70"}`}>
      {!single && (
        <label className="flex items-start gap-2">
          <input type="checkbox" checked={proposal.keep} onChange={(e) => onToggle(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
          <span className="min-w-0 text-base font-semibold text-gr-primary">{proposal.name}</span>
        </label>
      )}
      {proposal.agency && (
        <span className="w-fit rounded-full bg-gr-primary px-2 py-0.5 text-[11px] font-semibold text-white">{t("yourItinerary")}</span>
      )}
      {proposal.route && <p className="text-xs font-medium text-slate-600">{proposal.route}</p>}
      {proposal.summary && <p className="text-sm text-slate-700">{proposal.summary}</p>}

      <div className="mt-1">
        {proposal.status === "loading" && (
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 size={15} className="animate-spin" /> {t("writingItinerary")}
          </p>
        )}
        {proposal.status === "error" && (
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-1.5 text-sm text-red-600">
              <AlertCircle size={15} /> {proposal.error}
            </p>
            {onRetry && (
              <button type="button" onClick={onRetry} className="w-fit text-sm font-medium text-gr-primary underline">
                {t("retry")}
              </button>
            )}
          </div>
        )}
        {proposal.status === "ready" && (
          <details>
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-green-700">
              <CheckCircle2 size={15} /> {fill(t("readyDays"), { n: days.length })} <span className="text-xs font-normal text-slate-500">{t("seeDays")}</span>
            </summary>
            <ol className="mt-2 flex max-h-64 flex-col gap-1.5 overflow-y-auto pr-1 text-xs text-slate-700">
              {days.map((day, i) => (
                <li key={i}>
                  <span className="font-semibold">{fill(t("dayN"), { n: i + 1 })}</span>
                  {day.title ? ` · ${day.title}` : ""}
                  <span className="block text-slate-500">{day.activities.map((a) => a.title).join(" · ")}</span>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </div>
  );
}

// Ricerca della destinazione per «Consulta proposte»: elenco di paesi e regioni italiane, oppure un
// luogo scritto a mano (es. «Petra», «Machu Picchu»). In cima le destinazioni con itinerari dell'agenzia.
function BrowseProposals({
  busy,
  error,
  onPick,
  onBack,
  onAi,
}: {
  busy: boolean;
  error: string | null;
  onPick: (input: { kind: "country" | "italy"; key: string } | { text: string }) => void;
  onBack: () => void;
  onAi: () => void;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const [options, setOptions] = useState<DestinationOption[]>([]);
  const [mine, setMine] = useState<{ kind: "country" | "italy"; key: string; label: string; count: number }[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let alive = true;
    destinationOptions().then((o) => alive && setOptions(o)).catch(() => {});
    listAgencyItineraries()
      .then((res) => {
        if (!alive || !res.ok) return;
        const byPlace = new Map<string, { kind: "country" | "italy"; key: string; label: string; count: number }>();
        for (const it of res.items) {
          const id = `${it.kind}:${it.place_key}`;
          const cur = byPlace.get(id) ?? { kind: it.kind, key: it.place_key, label: it.place_label, count: 0 };
          cur.count += 1;
          byPlace.set(id, cur);
        }
        setMine([...byPlace.values()].sort((a, b) => b.count - a.count).slice(0, 12));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const n = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const q = n(query);
  const suggestions = q.length >= 2 ? options.filter((o) => n(o.label).includes(q)).slice(0, 8) : [];

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || q.length < 2) return;
    const exact = options.find((o) => n(o.label) === q) ?? (suggestions.length === 1 ? suggestions[0] : null);
    onPick(exact ? { kind: exact.kind, key: exact.key } : { text: query });
  }

  const chip = "rounded-full border border-gr-line bg-white px-3 py-1 text-sm text-gr-primary hover:border-gr-accent hover:bg-gr-cream disabled:opacity-60";

  return (
    <div className="flex flex-col gap-3">
      <p className="-mt-2 text-sm text-slate-500">
        {t("browseHint")}
      </p>
      <form onSubmit={submit} className="relative">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("browsePh")}
          className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-24 text-sm outline-none focus:border-gr-accent"
        />
        <button
          type="submit"
          disabled={busy || q.length < 2}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {busy ? t("searching") : t("search")}
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((o) => (
            <button key={`${o.kind}:${o.key}`} type="button" disabled={busy} onClick={() => onPick({ kind: o.kind, key: o.key })} className={chip}>
              {o.label}
              {o.kind === "italy" && <span className="ml-1 text-xs text-slate-500">{t("italy")}</span>}
            </button>
          ))}
        </div>
      )}
      {mine.length > 0 && q.length < 2 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-slate-500">{t("whereYours")}</p>
          <div className="flex flex-wrap gap-1.5">
            {mine.map((m) => (
              <button key={`${m.kind}:${m.key}`} type="button" disabled={busy} onClick={() => onPick({ kind: m.kind, key: m.key })} className={chip}>
                {m.label} <span className="text-xs text-slate-500">· {m.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {busy && (
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 size={15} className="animate-spin" /> {t("searchingIdeas")}
        </p>
      )}
      {error && (
        <div className="flex flex-col gap-1.5 text-sm text-red-600" role="alert">
          <span>{error}</span>
          <button type="button" onClick={onAi} className="w-fit font-medium text-gr-primary underline">
            {t("generateAi")}
          </button>
        </div>
      )}
      <div className="flex justify-start">
        <button type="button" onClick={onBack} disabled={busy} className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60">
          {t("back")}
        </button>
      </div>
    </div>
  );
}
