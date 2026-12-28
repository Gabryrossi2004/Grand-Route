"use client";

import { useActionState, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { createTrip } from "./actions";
import type { Client, PriceMode, PromptStyle } from "@/lib/types";
import type { ClientRequest } from "@/lib/clientRequestAi";
import Modal from "@/components/Modal";
import ClientRequestExtractor from "./ClientRequestExtractor";
import GenerateWithZefiro from "./GenerateWithZefiro";
import BudgetFields, { type Budget } from "@/components/money/BudgetFields";
import DateField from "@/components/DateField";
import ItineraryModePicker from "@/components/ItineraryModePicker";
import type { ItineraryMode } from "@/lib/itineraryMode";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { formatEuro } from "@/lib/price";
import { cents } from "@/lib/quickQuote";
import { NEW_TRIP_TEXTS } from "@/components/newTrip.texts";

// Il preventivo rapido da cui nasce il viaggio: i totali sono vuoti se mancano dei numeri
export type FromQuote = { id: string; title: string; client_name: string; notes: string; items: number; net: number | null; gross: number | null };

export default function NewTripForm({
  quote = null,
  clients,
  promptStyles,
  defaultMode = "activities",
}: {
  quote?: FromQuote | null;
  clients: Pick<Client, "id" | "full_name" | "email">[];
  promptStyles: PromptStyle[];
  // come l'agenzia organizza di solito gli itinerari (Impostazioni → Funzioni del gestionale)
  defaultMode?: ItineraryMode;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const { locale } = useI18n();
  const [state, formAction, pending] = useActionState(createTrip, undefined);
  const [priceMode, setPriceMode] = useState<PriceMode>("nessuno");
  const [budget, setBudget] = useState<Budget>({ budget: null, budget_people: null });
  const [showExtractor, setShowExtractor] = useState(false);
  const [itineraryMode, setItineraryMode] = useState<ItineraryMode>(defaultMode);

  const titleRef = useRef<HTMLInputElement>(null);
  const destinationRef = useRef<HTMLInputElement>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const clientSelectRef = useRef<HTMLSelectElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  // Se il nome corrisponde (anche parzialmente) a un cliente già in rubrica, lo preseleziona: l'agente può comunque cambiarlo.
  function findClient(name: string) {
    const needle = name.trim().toLowerCase();
    if (!needle) return undefined;
    return clients.find((client) => client.full_name.toLowerCase().includes(needle) || needle.includes(client.full_name.toLowerCase()));
  }

  function handleExtracted(data: ClientRequest, found: Budget | null) {
    if (found) setBudget(found);
    if (titleRef.current) titleRef.current.value = data.suggested_title;
    if (destinationRef.current) destinationRef.current.value = data.destination ?? "";
    setStartDate(data.start_date ?? "");
    setEndDate(data.end_date ?? "");
    if (notesRef.current) notesRef.current.value = data.notes ?? "";

    const match = findClient(data.client_name ?? "");
    if (match && clientSelectRef.current) clientSelectRef.current.value = match.id;

    setShowExtractor(false);
  }

  const quoteClient = quote ? findClient(quote.client_name) : undefined;
  const quoteFigures = quote && [quote.net !== null && t("quoteNet", { amount: formatEuro(quote.net, locale) }), quote.gross !== null && t("quoteGross", { amount: formatEuro(quote.gross, locale) })].filter(Boolean).join(", ");

  return (
    <>
      {quote ? (
        <div className="mb-4 rounded-xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-slate-700">
          <p className="break-words font-medium text-gr-primary">{t("fromQuote", { name: quote.title || t("quoteUntitled") })}</p>
          <p className="mt-1">
            {t(quote.items === 1 ? "quoteItems_one" : "quoteItems_other", { n: quote.items })} {quoteFigures ? t("quoteTotals", { figures: quoteFigures }) : ""}{" "}
            {(quote.net === null || quote.gross === null) && t("quoteIncomplete")}
          </p>
          <p className="mt-1">{t("quotePrivate")}</p>
          {quote.client_name.trim() && !quoteClient && <p className="mt-1 text-amber-800">{t("quoteNoClient", { name: quote.client_name.trim() })}</p>}
        </div>
      ) : (
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setShowExtractor(true)}
            className="flex items-center gap-1.5 rounded-md border border-gr-primary/30 px-3 py-1.5 text-sm font-medium text-gr-primary hover:bg-gr-primary/5"
          >
            <Sparkles size={14} /> {t("startFromRequest")}
          </button>
          <GenerateWithZefiro clients={clients} promptStyles={promptStyles} defaultMode={defaultMode} />
        </div>
      )}

      <form action={formAction} className="flex flex-col gap-4 rounded-xl border border-gr-line bg-white p-6">
        {quote && <input type="hidden" name="quick_quote" value={quote.id} />}
        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-700">
            {t("tripTitle")}
          </label>
          <input
            ref={titleRef}
            id="title"
            name="title"
            type="text"
            required
            defaultValue={quote?.title}
            placeholder={t("tripTitlePh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>

        <div>
          <label htmlFor="destination" className="mb-1 block text-sm font-medium text-slate-700">
            {t("destination")}
          </label>
          <input
            ref={destinationRef}
            id="destination"
            name="destination"
            type="text"
            placeholder={t("destinationPh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="start_date" className="mb-1 block text-sm font-medium text-slate-700">
              {t("startDate")}
            </label>
            <DateField id="start_date" name="start_date" value={startDate} onChange={setStartDate} highlightFrom={startDate} highlightTo={endDate} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
          </div>
          <div>
            <label htmlFor="end_date" className="mb-1 block text-sm font-medium text-slate-700">
              {t("endDate")}
            </label>
            <DateField id="end_date" name="end_date" value={endDate} onChange={setEndDate} openAt={startDate} highlightFrom={startDate} highlightTo={endDate} className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
          </div>
        </div>

        <ItineraryModePicker value={itineraryMode} onChange={setItineraryMode} name="itinerary_mode" />

        {clients.length > 0 && (
          <div>
            <label htmlFor="client_id" className="mb-1 block text-sm font-medium text-slate-700">
              {t("linkedClient")}
            </label>
            <select
              ref={clientSelectRef}
              id="client_id"
              name="client_id"
              defaultValue={quoteClient?.id}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
            >
              <option value="">{t("none")}</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.full_name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="client_request_notes" className="mb-1 block text-sm font-medium text-slate-700">
            {t("requestNotes")}
          </label>
          <textarea
            ref={notesRef}
            id="client_request_notes"
            name="client_request_notes"
            rows={3}
            defaultValue={quote?.notes}
            placeholder={t("requestNotesPh")}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
          />
        </div>

        <BudgetFields value={budget} onChange={setBudget} />

        <div className="rounded-md bg-slate-50 p-3">
          <label htmlFor="price_mode" className="mb-1 block text-sm font-medium text-slate-700">
            {t("priceModeLabel")}
          </label>
          <select
            id="price_mode"
            name="price_mode"
            value={priceMode}
            onChange={(e) => setPriceMode(e.target.value as PriceMode)}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
          >
            <option value="nessuno">{t("priceNone")}</option>
            <option value="lordo">{t("priceGross")}</option>
            <option value="commissioni">{t("priceCommission")}</option>
          </select>

          {priceMode === "lordo" && (
            <div className="mt-3">
              <label htmlFor="price_amount" className="mb-1 block text-xs font-medium text-slate-600">
                {t("totalPrice")}
              </label>
              <input
                id="price_amount"
                name="price_amount"
                defaultValue={quote?.gross ?? undefined}
                type="number"
                step="0.01"
                min="0"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
              />
            </div>
          )}

          {priceMode === "commissioni" && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="price_net" className="mb-1 block text-xs font-medium text-slate-600">
                  {t("netCost")}
                </label>
                <input
                  id="price_net"
                  name="price_net"
                  defaultValue={quote?.net ?? undefined}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                />
              </div>
              <div>
                <label htmlFor="price_commission" className="mb-1 block text-xs font-medium text-slate-600">
                  {t("yourCommission")}
                </label>
                <input
                  id="price_commission"
                  name="price_commission"
                  defaultValue={quote && quote.net !== null && quote.gross !== null ? cents(quote.gross - quote.net) : undefined}
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent"
                />
              </div>
            </div>
          )}
        </div>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 w-fit rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? t("creating") : t("createTrip")}
        </button>
      </form>

      {showExtractor && (
        <Modal title={t("fillFromRequest")} onClose={() => setShowExtractor(false)}>
          <ClientRequestExtractor onExtracted={handleExtracted} onCancel={() => setShowExtractor(false)} />
        </Modal>
      )}
    </>
  );
}
