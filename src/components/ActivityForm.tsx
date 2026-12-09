"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, FileText, Plane, Plus, Search, Trash2, X } from "lucide-react";
import type {
  Activity,
  ActivityDetails,
  ActivityPhoto,
  ActivityTemplate,
  ActivityType,
  TripDocument,
} from "@/lib/types";
import {
  activityTypeOptions,
  activityTypeLabel,
  detailFields,
  labelIn,
  CHECK_OUT_DATE_KEY,
} from "@/lib/activityTypes";
import RichTextEditor from "@/components/LazyRichTextEditor";
import DropzoneUpload from "@/components/DropzoneUpload";
import UploadForm from "@/components/UploadForm";
import { toSafeHtml } from "@/lib/richText";
import {
  deleteActivityPhoto,
  deleteDocument,
  uploadActivityPhoto,
  uploadDocument,
} from "@/app/dashboard/trips/[id]/actions";
import {
  findConnections,
  searchFlight,
  searchRoute,
  type ConnectionOption,
  type FlightLookupResult,
} from "@/app/dashboard/trips/[id]/flightActions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { fill } from "@/lib/i18n/texts";
import { ACTIVITY_FORM_TEXTS } from "./ActivityForm.texts";

// Quanto il titolo scritto dall'utente assomiglia al titolo di un template di
// libreria (parole in comune / parole totali): usato solo per ordinare i
// suggerimenti, mai per inventare testo nuovo.
function titleSimilarity(a: string, b: string): number {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
  const wordsA = new Set(normalize(a));
  const wordsB = new Set(normalize(b));
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  let common = 0;
  for (const word of wordsA) if (wordsB.has(word)) common++;
  return common / Math.max(wordsA.size, wordsB.size);
}

export default function ActivityForm({
  action,
  templates,
  initialActivity,
  onCancel,
  onSubmitted,
  tripId,
  photos,
  documents,
  dayDate,
}: {
  action: (formData: FormData) => void | Promise<void | { ok?: true; error?: string }>;
  templates: ActivityTemplate[];
  initialActivity?: Activity;
  onCancel?: () => void;
  onSubmitted?: () => void;
  tripId?: string;
  photos?: ActivityPhoto[];
  documents?: (TripDocument & { signedUrl: string | null })[];
  dayDate?: string | null;
}) {
  const t = useTexts(ACTIVITY_FORM_TEXTS);
  const { lang } = useI18n();
  const isEdit = Boolean(initialActivity);

  const [activityType, setActivityType] = useState<ActivityType>(
    initialActivity?.activity_type ?? "altro",
  );
  const [title, setTitle] = useState(initialActivity?.title ?? "");
  const [location, setLocation] = useState(initialActivity?.location ?? "");
  const [description, setDescription] = useState(
    toSafeHtml(initialActivity?.description),
  );
  const [startTime, setStartTime] = useState(
    initialActivity?.start_time?.slice(0, 5) ?? "",
  );
  const [details, setDetails] = useState<ActivityDetails>(
    initialActivity?.details ?? {},
  );
  const [templateId, setTemplateId] = useState("");
  const [flightNumberInput, setFlightNumberInput] = useState("");
  // Ricerca per numero di volo oppure per tratta (es. Roma → Delhi) nella data del giorno
  const [flightMode, setFlightMode] = useState<"numero" | "tratta">("numero");
  const [routeFrom, setRouteFrom] = useState("");
  const [routeTo, setRouteTo] = useState("");
  // Volo con coincidenza (numeri diversi): la prima tratta cercata e la ricerca della seconda
  const [firstLeg, setFirstLeg] = useState<FlightLookupResult | null>(null);
  const [conn, setConn] = useState<
    | { status: "closed" }
    | { status: "open"; input: string; error?: string }
    | { status: "loading"; input: string }
    | { status: "results"; input: string; results: (FlightLookupResult | ConnectionOption)[] }
  >({ status: "closed" });
  // Coincidenza trovata da sola: destinazione finale scritta dall'utente
  const [connDest, setConnDest] = useState("");
  const [connFinding, setConnFinding] = useState(false);
  const [flightSearchState, setFlightSearchState] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "results"; results: FlightLookupResult[] }
  >({ status: "idle" });

  const availableTemplates = templates.filter(
    (t) => t.activity_type === activityType,
  );
  const sortedTemplates = [...availableTemplates].sort(
    (a, b) => titleSimilarity(title, b.title) - titleSimilarity(title, a.title),
  );
  const bestMatchId =
    title.trim() && titleSimilarity(title, sortedTemplates[0]?.title ?? "") > 0
      ? sortedTemplates[0].id
      : null;
  const fields = detailFields[activityType];

  function changeType(newType: ActivityType) {
    setActivityType(newType);
    setDetails({});
    setTemplateId("");
    setFlightSearchState({ status: "idle" });
    setFirstLeg(null);
    setConn({ status: "closed" });
  }

  function applyFlightResult(result: FlightLookupResult) {
    setDetails((prev) => ({
      ...prev,
      compagnia: result.airline || prev.compagnia,
      numero_volo: result.flightNumber,
      aeroporto_partenza: result.departureAirport || prev.aeroporto_partenza,
      aeroporto_arrivo: result.arrivalAirport || prev.aeroporto_arrivo,
      orario_arrivo: result.arrivalTime || prev.orario_arrivo,
      // Chiavi interne (non mostrate), usate dal server per creare in automatico
      // il blocco "Arrivo a ..." nel giorno giusto, anche se diverso da questo.
      _arrivo_citta: result.arrivalCity,
      _arrivo_iata: result.arrivalIata,
      _arrivo_data: result.arrivalDate,
    }));
    if (result.departureTime) setStartTime(result.departureTime);
    if (!title.trim() && result.departureAirport && result.arrivalAirport) {
      setTitle(
        fill(t("flightTitle"), { from: result.departureAirport.split(" – ")[0], to: result.arrivalAirport.split(" – ")[0] }),
      );
    }
    setFlightSearchState({ status: "idle" });
    setFirstLeg(result);
    setConn({ status: "closed" });
  }

  function layoverText(first: FlightLookupResult, second: FlightLookupResult) {
    const from = new Date(
      `${first.arrivalDate}T${first.arrivalTime}`,
    ).getTime();
    const to = new Date(
      `${second.departureDate}T${second.departureTime}`,
    ).getTime();
    if (Number.isNaN(from) || Number.isNaN(to) || to < from) return "";
    const minutes = Math.round((to - from) / 60000);
    return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
  }

  // Unisce la seconda tratta alla prima: un solo volo che va dalla partenza alla destinazione finale
  function applyConnection(second: FlightLookupResult) {
    if (!firstLeg) return;
    const first = firstLeg;
    const stop = first.arrivalAirport.split(" – ")[0] || first.arrivalCity;
    const wait = layoverText(first, second);
    const sameAirline = first.airline && first.airline === second.airline;
    setDetails((prev) => ({
      ...prev,
      compagnia: sameAirline
        ? first.airline
        : [first.airline, second.airline].filter(Boolean).join(" / "),
      numero_volo: `${first.flightNumber} + ${second.flightNumber}`,
      aeroporto_arrivo: second.arrivalAirport || prev.aeroporto_arrivo,
      orario_arrivo: second.arrivalTime || prev.orario_arrivo,
      scalo:
        fill(t("stopover"), {
          stop: first.arrivalAirport || stop,
          arr: first.arrivalTime,
          flight: second.flightNumber,
          dep: second.departureTime,
        }) + (wait ? fill(t("wait"), { wait }) : ""),
      _arrivo_citta: second.arrivalCity,
      _arrivo_iata: second.arrivalIata,
      _arrivo_data: second.arrivalDate,
    }));
    const from = first.departureAirport.split(" – ")[0];
    const to = second.arrivalAirport.split(" – ")[0];
    // Se il titolo è quello automatico della prima tratta, diventa il percorso completo
    setTitle((cur) =>
      !cur.trim() || /^(Volo|Flight) [A-Z]{3} → [A-Z]{3}/.test(cur)
        ? fill(t("flightTitleStop"), { from, to, stop })
        : cur,
    );
    setFirstLeg(null);
    setConn({ status: "closed" });
  }

  async function runConnectionSearch() {
    if (conn.status !== "open" && conn.status !== "results") return;
    const input = conn.input;
    if (!input.trim()) {
      setConn({
        status: "open",
        input,
        error: t("needSecondFlight"),
      });
      return;
    }
    setConn({ status: "loading", input });
    // La coincidenza parte di solito lo stesso giorno dell'arrivo della prima tratta
    const day = firstLeg?.arrivalDate || dayDate || "";
    const result = await searchFlight(input, day);
    if (result.error || !result.data) {
      setConn({
        status: "open",
        input,
        error: result.error ?? t("flightNotFound"),
      });
      return;
    }
    // Solo voli che partono dall'aeroporto dello scalo (se lo sappiamo)
    const stopIata = firstLeg?.arrivalIata;
    const fitting = stopIata
      ? result.data.filter((r) => r.departureAirport.startsWith(stopIata))
      : result.data;
    const list = fitting.length > 0 ? fitting : result.data;
    if (list.length === 1) applyConnection(list[0]);
    else setConn({ status: "results", input, results: list });
  }

  async function runFindConnection() {
    if (!firstLeg || (conn.status !== "open" && conn.status !== "results")) return;
    const input = conn.input;
    setConnFinding(true);
    const result = await findConnections({
      stopIata: firstLeg.arrivalIata,
      arrivalDate: firstLeg.arrivalDate || dayDate || "",
      arrivalTime: firstLeg.arrivalTime,
      destination: connDest,
      airline: firstLeg.airline,
    });
    setConnFinding(false);
    if (result.error || !result.data) {
      setConn({ status: "open", input, error: result.error ?? t("noConnection") });
      return;
    }
    setConn({ status: "results", input, results: result.data });
  }

  async function runRouteSearch() {
    if (!dayDate) {
      setFlightSearchState({ status: "error", message: t("setDayDate") });
      return;
    }
    if (!routeFrom.trim() || !routeTo.trim()) {
      setFlightSearchState({ status: "error", message: t("routeNeeded") });
      return;
    }
    setFlightSearchState({ status: "loading" });
    const result = await searchRoute({ from: routeFrom, to: routeTo, date: dayDate });
    if (result.error || !result.data) {
      setFlightSearchState({ status: "error", message: result.error ?? t("noFlights") });
      return;
    }
    setFlightSearchState({ status: "results", results: result.data });
  }

  async function runFlightSearch() {
    if (!dayDate) {
      setFlightSearchState({
        status: "error",
        message: t("setDayDate"),
      });
      return;
    }
    if (!flightNumberInput.trim()) {
      setFlightSearchState({
        status: "error",
        message: t("needFlightNumber"),
      });
      return;
    }
    setFlightSearchState({ status: "loading" });
    const result = await searchFlight(flightNumberInput, dayDate);
    if (result.error || !result.data) {
      setFlightSearchState({
        status: "error",
        message: result.error ?? t("flightNotFound"),
      });
      return;
    }
    if (result.data.length === 1) {
      applyFlightResult(result.data[0]);
    } else {
      setFlightSearchState({ status: "results", results: result.data });
    }
  }

  function applyTemplate(id: string) {
    setTemplateId(id);
    if (!id) return;
    const template = templates.find((t) => t.id === id);
    if (!template) return;
    setTitle(template.title);
    setLocation(template.location ?? "");
    setDescription(toSafeHtml(template.description));
    setDetails(template.details ?? {});
  }

  function resetAll(formEl: HTMLFormElement | null) {
    setActivityType("altro");
    setTitle("");
    setLocation("");
    setDescription("");
    setStartTime("");
    setDetails({});
    setTemplateId("");
    formEl?.reset();
  }

  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();

  // Si aspetta che il salvataggio sul server sia davvero concluso prima di
  // chiudere il modale o svuotare il form, invece di indovinare un tempo
  // d'attesa: così non si perde mai un'attività per una chiusura troppo rapida.
  // router.refresh() forza l'aggiornamento immediato dei dati della pagina:
  // avvolgendo l'azione in questa funzione client, Next.js non la riconosce
  // più come invio diretto di una Server Action e non la rinfresca da solo.
  // Se il salvataggio non riesce, il modulo resta aperto con i dati inseriti e un messaggio chiaro
  // (prima un errore di rete faceva "crollare" tutta la pagina).
  const [saveError, dispatch, pending] = useActionState(
    async (_prevState: string | null, formData: FormData): Promise<string | null> => {
      try {
        const result = await action(formData);
        if (result && typeof result === "object" && result.error) return result.error;
      } catch {
        return t("saveFailed");
      }
      router.refresh();
      if (isEdit) {
        onCancel?.();
      } else {
        resetAll(formRef.current);
        onSubmitted?.();
      }
      return null;
    },
    null,
  );

  return (
    <>
      <form
        ref={formRef}
        action={dispatch}
        className="flex flex-col gap-2 border-t border-slate-100 pt-3"
      >
        <input type="hidden" name="details" value={JSON.stringify(details)} />

        <div className="grid gap-2 sm:grid-cols-[100px_140px_1fr]">
          <input
            name="start_time"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
          <select
            name="activity_type"
            value={activityType}
            onChange={(e) => changeType(e.target.value as ActivityType)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            {activityTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {activityTypeLabel(option.value, lang)}
              </option>
            ))}
          </select>
          {!isEdit &&
            (availableTemplates.length > 0 ? (
              <select
                value={templateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
              >
                <option value="">{t("fromScratch")}</option>
                {sortedTemplates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.id === bestMatchId
                      ? t("suggested")
                      : t("fromLibrary")}
                    {template.title}
                  </option>
                ))}
              </select>
            ) : (
              <span className="flex items-center text-xs text-slate-500">
                {t("noTemplates")}
              </span>
            ))}
        </div>

        <input
          name="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("titlePh")}
          required
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
        <input
          name="location"
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder={t("locationPh")}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
        <input type="hidden" name="description" value={description} />
        <RichTextEditor
          value={description}
          onChange={setDescription}
          placeholder={t("descriptionPh")}
        />

        {activityType === "volo" && (
          <div className="rounded-md border border-gr-sand bg-gr-cream/60 p-3">
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-medium text-[#11161b]">
              <span className="flex items-center gap-1.5">
                <Plane size={13} /> {t("autofill")}
              </span>
              <span className="flex overflow-hidden rounded-full border border-gr-accent-soft bg-white">
                {(["numero", "tratta"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setFlightMode(m);
                      setFlightSearchState({ status: "idle" });
                    }}
                    className={`px-2.5 py-0.5 text-xs font-medium ${flightMode === m ? "bg-gr-primary text-white" : "text-gr-primary hover:bg-gr-cream"}`}
                  >
                    {m === "numero" ? t("byNumber") : t("byRoute")}
                  </button>
                ))}
              </span>
            </div>
            {flightMode === "numero" ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={flightNumberInput}
                  onChange={(e) => setFlightNumberInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      runFlightSearch();
                    }
                  }}
                  placeholder={t("flightNumberPh")}
                  className="w-32 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                />
                <button
                  type="button"
                  onClick={runFlightSearch}
                  disabled={flightSearchState.status === "loading"}
                  className="flex items-center gap-1 rounded-md bg-gr-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
                >
                  <Search size={13} />
                  {flightSearchState.status === "loading" ? t("searching") : t("search")}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { value: routeFrom, set: setRouteFrom, ph: t("fromPh") },
                  { value: routeTo, set: setRouteTo, ph: t("toPh") },
                ].map((f, i) => (
                  <input
                    key={i}
                    type="text"
                    value={f.value}
                    onChange={(e) => f.set(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        runRouteSearch();
                      }
                    }}
                    placeholder={f.ph}
                    className="w-36 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                  />
                ))}
                <button
                  type="button"
                  onClick={runRouteSearch}
                  disabled={flightSearchState.status === "loading"}
                  className="flex items-center gap-1 rounded-md bg-gr-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
                >
                  <Search size={13} />
                  {flightSearchState.status === "loading" ? t("searching") : t("searchFlights")}
                </button>
                <p className="w-full text-[11px] text-slate-500">
                  {t("searchFlightsHint")}
                </p>
              </div>
            )}
            {!dayDate && (
              <p className="mt-1.5 text-xs text-amber-600">
                {t("noDayDate")}
              </p>
            )}
            {flightSearchState.status === "error" && (
              <p className="mt-1.5 text-xs text-red-600">
                {flightSearchState.message}
              </p>
            )}
            {firstLeg && flightSearchState.status !== "results" && (
              <div className="mt-2 rounded-md border border-dashed border-gr-accent-soft bg-white/70 p-2">
                {conn.status === "closed" ? (
                  <button
                    type="button"
                    onClick={() => setConn({ status: "open", input: "" })}
                    className="text-xs font-medium text-gr-primary hover:underline"
                  >
                    {t("continuesWithConnection")}
                  </button>
                ) : (
                  <>
                    <p className="mb-1 text-xs font-medium text-slate-600">
                      {fill(t("secondFlight"), { from: firstLeg.arrivalAirport.split(" – ")[0] })}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={conn.input}
                        onChange={(e) =>
                          setConn({ status: "open", input: e.target.value })
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            runConnectionSearch();
                          }
                        }}
                        placeholder={t("secondFlightPh")}
                        className="w-32 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-gr-accent"
                      />
                      <button
                        type="button"
                        onClick={runConnectionSearch}
                        disabled={conn.status === "loading"}
                        className="rounded-md bg-gr-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
                      >
                        {conn.status === "loading" ? t("searching") : t("add")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConn({ status: "closed" })}
                        className="px-2 text-xs text-slate-500 hover:underline"
                      >
                        {t("cancel")}
                      </button>
                    </div>
                    <p className="mb-1 mt-2 text-xs font-medium text-slate-600">
                      {fill(t("dontKnowNumber"), { from: firstLeg.arrivalAirport.split(" – ")[0] })}
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={connDest}
                        onChange={(e) => setConnDest(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            runFindConnection();
                          }
                        }}
                        placeholder={t("finalDestPh")}
                        className="w-40 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-gr-accent"
                      />
                      <button
                        type="button"
                        onClick={runFindConnection}
                        disabled={connFinding || conn.status === "loading"}
                        className="flex items-center gap-1 rounded-md border border-gr-primary bg-white px-3 py-1.5 text-sm font-medium text-gr-primary hover:bg-[#eef2f8] disabled:opacity-60"
                      >
                        <Search size={13} />
                        {connFinding ? t("searching") : t("findConnection")}
                      </button>
                    </div>
                    {conn.status === "open" && conn.error && (
                      <p className="mt-1 text-xs text-red-600">{conn.error}</p>
                    )}
                    {conn.status === "results" && (
                      <ul className="mt-2 flex flex-col gap-1">
                        {conn.results.map((r, i) => (
                          <li key={i}>
                            <button
                              type="button"
                              onClick={() => applyConnection(r)}
                              className="w-full rounded-md border border-gr-line bg-white px-2 py-1.5 text-left text-xs text-slate-700 hover:border-gr-accent-soft hover:bg-gr-cream"
                            >
                              {"sameAirline" in r && r.sameAirline && (
                                <span className="mr-1.5 rounded-full bg-gr-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  {t("sameAirline")}
                                </span>
                              )}
                              {r.airline} {r.flightNumber}: {r.departureAirport}{" "}
                              ({r.departureTime}) → {r.arrivalAirport}
                              {r.arrivalTime ? ` (${r.arrivalTime})` : ""}
                              {"wait" in r && (
                                <span className="ml-1 text-slate-500">{fill(t("waitShort"), { wait: r.wait })}</span>
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>
            )}
            {flightSearchState.status === "results" && (
              <ul className="mt-2 flex flex-col gap-1">
                {flightSearchState.results.map((result, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => applyFlightResult(result)}
                      className="w-full rounded-md border border-gr-line bg-white px-2 py-1.5 text-left text-xs text-slate-700 hover:border-gr-accent-soft hover:bg-gr-cream"
                    >
                      {result.stops && (
                        <span className="mr-1.5 rounded-full bg-gr-primary px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {fill(t("fullRoute"), { stops: result.stops.join(", ") })}
                        </span>
                      )}
                      {result.airline} {result.flightNumber}:{" "}
                      {result.departureAirport} ({result.departureTime}) →{" "}
                      {result.arrivalAirport} ({result.arrivalTime})
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {fields.length > 0 && (
          <div className="grid gap-2 rounded-md bg-slate-50 p-3 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key}>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  {labelIn(field.label, lang)}
                </label>
                {field.type === "select" ? (
                  <select
                    value={details[field.key] ?? ""}
                    onChange={(e) =>
                      setDetails({ ...details, [field.key]: e.target.value })
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                  >
                    <option value="">—</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {labelIn(opt, lang)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={field.type}
                    value={details[field.key] ?? ""}
                    onChange={(e) =>
                      setDetails({ ...details, [field.key]: e.target.value })
                    }
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                  />
                )}
                {field.key === CHECK_OUT_DATE_KEY && !isEdit && (
                  <p className="mt-1 text-xs text-slate-500">
                    {t("checkoutAuto")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {saveError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveError}
          </p>
        )}
        <div className="flex justify-end gap-2">
          {isEdit && (
            <button
              type="button"
              onClick={onCancel}
              disabled={pending}
              className="flex w-fit items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60"
            >
              <X size={15} /> {t("cancel")}
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className="flex w-fit items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {!pending && (isEdit ? <Check size={15} /> : <Plus size={15} />)}
            {pending
              ? t("saving")
              : isEdit
                ? t("saveChanges")
                : t("addActivity")}
          </button>
        </div>
      </form>

      {isEdit && initialActivity && tripId && (
        <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">{t("photos")}</p>
            {photos && photos.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {photos.map((photo) => (
                  <div key={photo.id} className="group relative h-28 w-28">
                    <div className="relative h-full w-full overflow-hidden rounded-md">
                      <Image
                        src={photo.url}
                        alt=""
                        fill
                        sizes="7rem"
                        className="object-cover"
                      />
                    </div>
                    <form
                      action={deleteActivityPhoto.bind(
                        null,
                        tripId,
                        photo.id,
                        photo.file_path,
                      )}
                    >
                      <button
                        type="submit"
                        title={t("deletePhoto")}
                        className="absolute -right-2 -top-2 hidden rounded-full bg-red-600 p-1.5 text-white group-hover:block"
                      >
                        <Trash2 size={14} />
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            )}
            <UploadForm
              action={uploadActivityPhoto.bind(
                null,
                tripId,
                initialActivity.id,
              )}
            >
              <DropzoneUpload
                name="photo"
                accept="image/*"
                label={t("uploadPhoto")}
                compressImages
              />
            </UploadForm>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-700">{t("documents")}</p>
            {documents && documents.length > 0 && (
              <ul className="mb-3 flex flex-col gap-1">
                {documents.map((document) => (
                  <li
                    key={document.id}
                    className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-sm text-slate-700">
                      <FileText size={14} className="shrink-0 text-slate-500" />
                      {document.signedUrl ? (
                        <a
                          href={document.signedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate font-medium text-gr-primary hover:underline"
                        >
                          {document.file_name}
                        </a>
                      ) : (
                        <span className="truncate">{document.file_name}</span>
                      )}
                    </span>
                    <form
                      action={deleteDocument.bind(
                        null,
                        tripId,
                        document.id,
                        document.file_path,
                      )}
                    >
                      <button
                        type="submit"
                        title={t("deleteDocument")}
                        className="shrink-0 rounded-md p-1.5 text-red-500 transition hover:bg-red-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <UploadForm
              action={uploadDocument.bind(null, tripId, initialActivity.id)}
            >
              <DropzoneUpload
                name="file"
                label={t("uploadDocument")}
              />
            </UploadForm>
          </div>
        </div>
      )}
    </>
  );
}

