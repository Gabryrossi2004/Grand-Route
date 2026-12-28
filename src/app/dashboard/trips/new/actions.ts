"use server";

import { lineServices, MAX_AMOUNT, tripTotals } from "@/lib/quickQuote";
import { ownQuickQuote } from "@/lib/quickQuoteData";
import { figuresOf } from "@/lib/tripMoney";
import { serverErr } from "@/lib/i18n/serverErrors";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { generatePublicSlug } from "@/lib/slug";
import { reserveAiCall, MAX_DRAFT_CHARS, tooLongMessage } from "@/lib/aiQuota";
import {
  extractClientRequest as extractClientRequestAi,
  type ClientRequest,
} from "@/lib/clientRequestAi";
import { draftFilesFrom, readDraftFiles } from "@/lib/draftFiles";
import { parseMode } from "@/lib/itineraryMode";
import { analyzeRequest, requestNotes, type RequestAnalysis } from "@/lib/requestAnalysis";
import { romeToday } from "@/lib/destinationInfo";
import { getProLang, getProTexts } from "@/lib/i18n/server";
import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { companyIdOf, getTeamContext } from "@/lib/team";

const MAX_AUTO_DAYS = 90;

function dateRange(start: string, end: string): string[] {
  const startDate = new Date(`${start}T00:00:00Z`);
  const endDate = new Date(`${end}T00:00:00Z`);
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime()) ||
    startDate > endDate
  )
    return [];

  const dates: string[] = [];
  const cursor = startDate;
  while (cursor <= endDate && dates.length < MAX_AUTO_DAYS) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

type NewTripFields = {
  title: string;
  destination: string | null;
  startDate: string | null;
  endDate: string | null;
  clientId: string | null;
  clientRequestNotes?: string | null;
  priceMode?: string;
  priceAmount?: number | null;
  priceNet?: number | null;
  priceCommission?: number | null;
  itineraryMode?: string;
};

// Crea il viaggio e, se ci sono le date, un giorno vuoto per ciascuna.
async function insertTripWithDays(
  supabase: SupabaseClient,
  userId: string,
  fields: NewTripFields,
): Promise<{ id: string } | { error: string }> {
  const priceMode = fields.priceMode ?? "nessuno";
  const row = {
    owner_id: userId,
    title: fields.title,
    destination: fields.destination,
    start_date: fields.startDate,
    end_date: fields.endDate,
    client_id: fields.clientId,
    client_request_notes: fields.clientRequestNotes ?? null,
    public_slug: generatePublicSlug(),
    price_mode: priceMode,
    price_amount: priceMode === "lordo" ? (fields.priceAmount ?? null) : null,
    price_net: priceMode === "commissioni" ? (fields.priceNet ?? null) : null,
    price_commission:
      priceMode === "commissioni" ? (fields.priceCommission ?? null) : null,
  };
  // Se la migrazione 0043 non c'è ancora la colonna non esiste: si crea il viaggio senza (solo per attività)
  let { data: trip, error } = await supabase
    .from("trips")
    .insert({ ...row, itinerary_mode: parseMode(fields.itineraryMode) })
    .select("id")
    .single();
  if (error)
    ({ data: trip, error } = await supabase
      .from("trips")
      .insert(row)
      .select("id")
      .single());

  if (error || !trip) {
    return { error: await serverErr("Errore durante la creazione del viaggio. Riprova.") };
  }

  if (fields.startDate && fields.endDate) {
    const days = dateRange(fields.startDate, fields.endDate);
    if (days.length > 0) {
      await supabase.from("trip_days").insert(
        days.map((day_date, index) => ({
          trip_id: trip.id,
          day_date,
          day_order: index,
        })),
      );
    }
  }

  return { id: trip.id };
}

function readBudget(formData: FormData): { budget: number; budget_people: number | null } | null {
  const text = String(formData.get("budget") ?? "");
  const budget = Number(text);
  if (!text || !(budget >= 0 && budget <= MAX_AMOUNT)) return null;
  const people = Number(formData.get("budget_people") || 0);
  return { budget, budget_people: Number.isInteger(people) && people >= 1 && people <= 999 ? people : null };
}

export async function createTrip(
  _prevState: { error?: string } | undefined,
  formData: FormData,
) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: await serverErr("Devi essere loggato.") };
  }
  const companyId = await companyIdOf(user.id);

  const title = String(formData.get("title") ?? "").trim();
  if (!title) {
    return { error: await serverErr("Il titolo del viaggio è obbligatorio.") };
  }

  // Da un preventivo rapido: si rilegge adesso, le cifre non arrivano dal modulo
  const quoteId = String(formData.get("quick_quote") ?? "");
  const quote = quoteId ? await ownQuickQuote(supabase, companyId, quoteId) : null;
  if (quoteId && !quote) return { error: await serverErr("Non ho trovato il preventivo rapido: forse è stato eliminato. Ricarica la pagina.") };

  const created = await insertTripWithDays(supabase, companyId, {
    title,
    destination: String(formData.get("destination") ?? "").trim() || null,
    startDate: String(formData.get("start_date") ?? "") || null,
    endDate: String(formData.get("end_date") ?? "") || null,
    clientId: String(formData.get("client_id") ?? "") || null,
    clientRequestNotes:
      String(formData.get("client_request_notes") ?? "").trim() || null,
    priceMode: String(formData.get("price_mode") ?? "nessuno"),
    priceAmount: formData.get("price_amount")
      ? Number(formData.get("price_amount"))
      : null,
    priceNet: formData.get("price_net")
      ? Number(formData.get("price_net"))
      : null,
    priceCommission: formData.get("price_commission")
      ? Number(formData.get("price_commission"))
      : null,
    itineraryMode: String(formData.get("itinerary_mode") ?? "activities"),
  });
  if ("error" in created) return created;

  // Budget del cliente e conto del preventivo rapido: restano in tabelle interne, il cliente non le legge
  const budget = readBudget(formData);
  const totals = quote && tripTotals(quote.lines);
  const figures = totals && (totals.net !== null || totals.gross !== null) ? figuresOf(totals.net, totals.gross) : null;
  if (budget || figures) {
    const { error } = await supabase.from("trip_money").insert({ ...budget, ...figures, trip_id: created.id, owner_id: companyId });
    if (error) console.error("[createTrip] budget", error.code, error.message);
  }
  if (quote) {
    const { t } = await getProTexts(QUICK_TEXTS);
    const services = lineServices(quote.lines, (n) => t("itemN", { n }));
    const { error } = services.length ? await supabase.from("trip_services").insert(services.map((s) => ({ ...s, trip_id: created.id }))) : { error: null };
    if (error) {
      // un viaggio senza i servizi promessi confonderebbe: si toglie quello appena creato, così si può riprovare
      console.error("[createTrip] servizi", error.code, error.message);
      await supabase.from("trips").delete().eq("id", created.id).eq("owner_id", companyId);
      return { error: await serverErr("Errore durante la creazione del viaggio. Riprova.") };
    }
  }

  // Con il team il viaggio nuovo lo segue chi l'ha creato (si cambia dalla pagina del viaggio)
  const team = await getTeamContext();
  if (team && (team.isMember || team.accountMode === "azienda")) {
    await supabase.from("trips").update({ assigned_to: user.id }).eq("id", created.id);
  }

  redirect(`/dashboard/trips/${created.id}`);
}

// Legge la mail/richiesta di un cliente (testo e/o foto) e la fa
// interpretare dall'AI, restituendo i dati suggeriti SENZA creare nulla:
// l'agente li rivede e corregge nel form prima di creare il viaggio.
// Lettura della richiesta SENZA AI (gratis): dati, punti critici e cose da chiedere.
// Foto e PDF non si leggono senza AI: in quel caso si propone la lettura con l'AI.
export async function analyzeClientRequestLocal(
  formData: FormData,
): Promise<{ analysis: RequestAnalysis; data: ClientRequest; attachmentsSkipped: boolean } | { needsAi: true } | { error: string }> {
  const read = await readDraftFiles(draftFilesFrom(formData, "file"), String(formData.get("text") ?? "").trim());
  if ("error" in read) return { error: await serverErr(read.error) };
  const { text, images } = read;
  if (!text && images.length === 0) {
    return { error: await serverErr("Incolla il testo della mail, oppure carica una foto o un file di testo.") };
  }
  if (!text) return { needsAi: true };
  if (text.length > MAX_DRAFT_CHARS) return { error: await serverErr(tooLongMessage(MAX_DRAFT_CHARS)) };
  const lang = (await getProLang()) === "en" ? "en" : "it";
  const analysis = analyzeRequest(text, { today: romeToday(), lang });
  return {
    analysis,
    attachmentsSkipped: images.length > 0,
    data: {
      suggested_title: analysis.title,
      destination: analysis.destination,
      start_date: analysis.startDate,
      end_date: analysis.endDate,
      client_name: analysis.clientName,
      notes: requestNotes(analysis, text, lang),
    },
  };
}

export async function extractClientRequest(
  formData: FormData,
): Promise<{ data: ClientRequest } | { error: string }> {
  const read = await readDraftFiles(draftFilesFrom(formData, "file"), String(formData.get("text") ?? "").trim());
  if ("error" in read) return { error: await serverErr(read.error) };
  const { text, images } = read;

  if (!text && images.length === 0) {
    return { error: await serverErr("Incolla il testo della mail, oppure carica una foto o un file di testo.") };
  }
  if (text.length > MAX_DRAFT_CHARS)
    return { error: await serverErr(tooLongMessage(MAX_DRAFT_CHARS)) };

  const quota = await reserveAiCall("client_request");
  if (!quota.ok) return { error: await serverErr(quota.error) };

  try {
    const data = await extractClientRequestAi({ text, images });
    return { data };
  } catch {
    return {
      error: await serverErr("Non sono riuscito a interpretare la richiesta. Riprova, o compila il viaggio a mano."),
    };
  }
}
