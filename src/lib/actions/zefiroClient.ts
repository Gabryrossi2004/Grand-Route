"use server";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { costInEuro, parseAiPlan, planById, type PricedModel } from "@/lib/aiPricing";
import { buildClientSystemPrompt, buildClientTripDigest, toneInstructions } from "@/lib/clientTripDigest";
import { loadTripStops, romeToday, type DayInput } from "@/lib/destinationInfo";
import { detectNearbyCategory, fetchNearby, formatNearby } from "@/lib/nearbyPlaces";
import { guideFor, resolveTopics } from "@/lib/zefiroTopics";
import { answerFromCountries, localAnswer, type FaqItem } from "@/lib/zefiroLocal";
import { placeAnswer, placesInAnswer } from "@/lib/zefiroPlaces";
import type { PlaceLink } from "@/lib/placeUrls";
import type { Activity, Trip, TripDay, TripPayment } from "@/lib/types";
import { agencyProfiles, tripForViewer } from "@/lib/clientTrips";

// Zefiro risponde alle domande dei clienti sul loro viaggio. Si usa il modello
// più economico (le domande sono semplici e molte); se per qualche motivo non
// risponde, si ripiega su quello più capace. Il costo va al budget dell'agenzia.
const PRIMARY: { id: string; priced: PricedModel } = { id: "claude-haiku-5-5", priced: "haiku" };
const FALLBACK: { id: string; priced: PricedModel } = { id: "claude-sonnet-5-5", priced: "sonnet" };

// I clienti possono usare al massimo questa parte del budget giornaliero
// dell'agenzia: il resto resta all'agenzia.
const CLIENT_SHARE_OF_BUDGET = 0.7;

const MAX_QUESTION = 500;
const MAX_HISTORY = 6;
const MAX_HISTORY_CHARS = 800;

const AnswerSchema = z.object({
  answer: z.string().describe("La risposta al cliente, breve e chiara."),
  needs_agency: z
    .boolean()
    .describe("True se l'informazione manca nei dati o serve l'agenzia (domande non coperte, emergenze, argomenti da non trattare)."),
  general: z
    .boolean()
    .describe(
      "True SOLO se la risposta è un'informazione generale valida per chiunque viaggi in quel paese (usanze, mance, clima, cucina, sicurezza, trasporti in generale) e NON usa il programma, le date, gli hotel, i pagamenti o altri dati di questo cliente.",
    ),
});

export type ZefiroTurn = { role: "user" | "assistant"; content: string };
export type ZefiroReply =
  | { answer: string; needsAgency: boolean; free?: boolean; places?: PlaceLink[] }
  | { error: string; suggestAgency?: boolean };

type Db = Awaited<ReturnType<typeof createClient>>;

async function getUsage(response: { usage: unknown }) {
  return response.usage as {
    input_tokens?: number;
    output_tokens?: number;
    cache_read_input_tokens?: number;
    cache_creation_input_tokens?: number;
  };
}

async function callModel(
  model: { id: string; priced: PricedModel },
  system: string,
  messages: ZefiroTurn[],
) {
  const client = new Anthropic();
  const response = await client.messages.parse({
    model: model.id,
    max_tokens: 1500,
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages,
    output_config: { effort: "low", format: zodOutputFormat(AnswerSchema) },
  });
  return { response, usage: await getUsage(response), priced: model.priced };
}

// Solo gli ultimi scambi, in ordine corretto (si parte sempre da una domanda del cliente)
function cleanHistory(history: ZefiroTurn[] | undefined): ZefiroTurn[] {
  const valid = (history ?? [])
    .filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.content === "string" && t.content.trim())
    .slice(-MAX_HISTORY)
    .map((t) => ({ role: t.role, content: t.content.trim().slice(0, MAX_HISTORY_CHARS) }));
  while (valid.length > 0 && valid[0].role !== "user") valid.shift();
  const alternating: ZefiroTurn[] = [];
  for (const turn of valid) {
    if (alternating.length > 0 && alternating[alternating.length - 1].role === turn.role) alternating.pop();
    alternating.push(turn);
  }
  // L'ultimo scambio deve essere una risposta, perché poi arriva la nuova domanda
  if (alternating.length > 0 && alternating[alternating.length - 1].role === "user") alternating.pop();
  return alternating;
}

export type ZefiroLocation = { lat: number; lon: number };

// Coordinate valide, arrotondate a circa 100 metri (la posizione non viene salvata)
function cleanLocation(location: ZefiroLocation | undefined): ZefiroLocation | null {
  if (!location) return null;
  const { lat, lon } = location;
  if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  return { lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000 };
}

export async function askZefiroAboutTrip(
  tripId: string,
  question: string,
  history?: ZefiroTurn[],
  location?: ZefiroLocation,
): Promise<ZefiroReply> {
  const { t, lang } = await getT();
  const text = String(question ?? "").trim();
  if (!text) return { error: t("zefiro.err.empty") };
  if (text.length > MAX_QUESTION) return { error: t("zefiro.err.tooLong", { max: MAX_QUESTION }) };

  const supabase: Db = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: t("zefiro.err.session") };

  // 1. Zefiro è acceso per questo viaggio? C'è ancora budget oggi?
  const { data: statusRows, error: statusError } = await supabase.rpc("client_zefiro_status", { p_trip_id: tripId });
  const status = (statusRows as { enabled: boolean; plan: string; spent_today: number }[] | null)?.[0];
  if (statusError || !status) {
    if (statusError) console.error("[askZefiro] stato", statusError.code, statusError.message);
    return { error: t("zefiro.err.unavailable"), suggestAgency: true };
  }
  if (!status.enabled) return { error: t("zefiro.err.off"), suggestAgency: true };

  try {
    // 3. I dati che il cliente può già vedere (le regole del database valgono anche qui)
    const trip = await tripForViewer<Trip>(supabase, tripId);
    if (!trip) return { error: t("zefiro.err.noTrip") };
    const [{ data: days }, { data: payments }, { data: owner }] = await Promise.all([
      supabase
        .from("trip_days")
        .select("*, activities(*)")
        .eq("trip_id", tripId)
        .order("day_order", { ascending: true }),
      supabase.from("trip_payments").select("*").eq("trip_id", tripId).eq("direction", "incasso"),
      agencyProfiles(supabase, [(trip as Trip).owner_id], "agency_name, emergency_phone, ai_preferences").then((rows) => ({ data: rows[0] ?? null })),
    ]);

    const orderedDays = ((days as (TripDay & { activities: Activity[] })[]) ?? []).map((day) => ({
      ...day,
      activities: day.activities ?? [],
    }));
    const today = romeToday();
    const digest = buildClientTripDigest({
      trip: trip as Trip,
      days: orderedDays,
      payments: (payments as TripPayment[]) ?? [],
      today,
    });
    const ownerRow = owner as { agency_name: string | null; emergency_phone: string | null; ai_preferences: Record<string, string> | null } | null;
    const plan = parseAiPlan(status.plan);
    const topics = resolveTopics(ownerRow?.ai_preferences, plan);
    const guide = guideFor(ownerRow?.ai_preferences, plan);

    // 3b. L'archivio: risposta gratuita dal viaggio, dalle domande frequenti dell'agenzia, dalle schede
    //     paese o dalle risposte già date. Le regole sul viaggio sono in italiano: per le altre lingue l'AI.
    const { data: knowledge } = await supabase.rpc("client_zefiro_knowledge", { p_trip_id: tripId });
    const kb = (knowledge ?? {}) as { faqs?: FaqItem[]; memory?: (FaqItem & { id: string })[] };
    const faqs = Array.isArray(kb.faqs) ? kb.faqs : [];
    const memory = Array.isArray(kb.memory) ? kb.memory : [];
    const tripRow = trip as Trip & { countries?: string[] | null; auto_countries?: string[] | null };
    const countries = [...new Set([...(tripRow.countries ?? []), ...(tripRow.auto_countries ?? [])])];
    const agencyPhone = (trip as Trip).show_emergency_button ? (ownerRow?.emergency_phone ?? null) : null;
    const placeCtx = { trip: tripRow, days: orderedDays, today };
    // Dov'è l'imbarco, il ritrovo, l'hotel? Si risponde (in italiano e in inglese) con i luoghi scritti nel programma
    const place = placeAnswer(text, placeCtx, lang, cleanHistory(history).at(-1)?.content);
    if (place) {
      const { error: freeError } = await supabase.rpc("client_zefiro_free", { p_trip_id: tripId, p_source: "viaggio", p_memory_id: null });
      if (freeError && !/function|does not exist|schema cache/i.test(freeError.message)) console.error("[askZefiro] gratis", freeError.message);
      return { answer: place.answer, needsAgency: place.needsAgency, free: true, places: place.places };
    }
    if (lang === "it") {
      const local = localAnswer(text, {
        trip: trip as Trip,
        days: orderedDays,
        payments: (payments as TripPayment[]) ?? [],
        today,
        agencyPhone,
        agencyName: ownerRow?.agency_name || "l'agenzia",
        topics,
        countries,
        faqs,
        memory,
      });
      if (local) {
        const memoryId = local.source === "memoria" ? memory.find((m) => m.answer === local.answer)?.id ?? null : null;
        const { error: freeError } = await supabase.rpc("client_zefiro_free", { p_trip_id: tripId, p_source: local.source, p_memory_id: memoryId });
        if (freeError && !/function|does not exist|schema cache/i.test(freeError.message)) console.error("[askZefiro] gratis", freeError.message);
        return { answer: local.answer, needsAgency: false, free: true, places: local.source === "viaggio" ? placesInAnswer(local.answer, placeCtx) : [] };
      }
    }

    // In inglese le schede paese rispondono lo stesso (ci sono in due lingue); il resto passa all'AI
    if (lang === "en") {
      const answer = answerFromCountries(text, countries, topics, "en");
      if (answer) {
        const { error: freeError } = await supabase.rpc("client_zefiro_free", { p_trip_id: tripId, p_source: "paese", p_memory_id: null });
        if (freeError && !/function|does not exist|schema cache/i.test(freeError.message)) console.error("[askZefiro] gratis", freeError.message);
        return { answer, needsAgency: false, free: true, places: [] };
      }
    }

    // 3c. Serve l'AI: budget dell'agenzia e limiti per cliente
    const budget = planById(parseAiPlan(status.plan)).dailyBudgetEur;
    if (Number(status.spent_today) >= budget * CLIENT_SHARE_OF_BUDGET) {
      return { error: t("zefiro.err.budget"), suggestAgency: true };
    }
    // 2. Prenota la domanda (qui il database applica i limiti per cliente)
    const { data: callId, error: reserveError } = await supabase.rpc("client_zefiro_reserve", { p_trip_id: tripId });
    if (reserveError || !callId) {
      if (/limite_zefiro/.test(reserveError?.message ?? "")) {
        return { error: t("zefiro.err.limit"), suggestAgency: true };
      }
      console.error("[askZefiro] prenotazione", reserveError?.code, reserveError?.message);
      return { error: t("zefiro.err.contact") };
    }

    // Ricerca sulla mappa (solo se l'argomento è attivo e la domanda chiede "cosa c'è vicino"):
    // dalla posizione del cliente, se l'ha condivisa, altrimenti dal centro della tappa di oggi.
    let nearby: string | null = null;
    const category = topics.includes("servizi") ? detectNearbyCategory(text) : null;
    if (category) {
      let origin = cleanLocation(location);
      let originLabel = "la posizione condivisa dal cliente";
      if (!origin) {
        const inputs: DayInput[] = orderedDays.map((day) => ({
          date: day.day_date,
          title: day.title,
          places: day.activities.map((a) => ({ location: a.location, type: a.activity_type })),
        }));
        const stops = await loadTripStops((trip as Trip).destination, (trip as Trip).start_date, inputs);
        const todayIndex = orderedDays.findIndex((d) => d.day_date?.slice(0, 10) === today);
        const stop = stops.find((s) => todayIndex >= 0 && s.firstDay <= todayIndex + 1 && todayIndex + 1 <= s.lastDay) ?? stops[0];
        if (stop) {
          origin = { lat: Math.round(stop.latitude * 1000) / 1000, lon: Math.round(stop.longitude * 1000) / 1000 };
          originLabel = `il centro di ${stop.place} (il cliente non ha condiviso la posizione: dillo e suggerisci di usare il pulsante della posizione per risultati più precisi)`;
        }
      }
      nearby = origin
        ? formatNearby(category, await fetchNearby(origin.lat, origin.lon, category), originLabel)
        : formatNearby(category, null, "");
    }

    const system = buildClientSystemPrompt({
      agencyName: ownerRow?.agency_name || "di viaggi",
      agencyPhone: (trip as Trip).show_emergency_button ? (ownerRow?.emergency_phone ?? null) : null,
      today,
      digest,
      tone: toneInstructions(ownerRow?.ai_preferences),
      topics,
      guide: [guide, faqs.length ? `DOMANDE FREQUENTI DELL'AGENZIA (risposte ufficiali, usale se pertinenti):\n${faqs.map((f) => `D: ${f.question}\nR: ${f.answer}`).join("\n").slice(0, 6000)}` : ""].filter(Boolean).join("\n\n"),
      nearby,
      language: lang,
    });

    const messages: ZefiroTurn[] = [...cleanHistory(history), { role: "user", content: text }];

    // 4. Risposta: prima il modello economico, poi, se serve, quello più capace
    let result;
    try {
      result = await callModel(PRIMARY, system, messages);
    } catch (error) {
      console.error("[askZefiro] modello principale:", (error as Error).message);
      result = await callModel(FALLBACK, system, messages);
    }

    // 5. Il costo vero, al budget dell'agenzia
    const euro = costInEuro(result.usage, result.priced);
    const { error: costError } = await supabase.rpc("client_zefiro_record_cost", {
      p_call_id: callId,
      p_input: (result.usage.input_tokens ?? 0) + (result.usage.cache_read_input_tokens ?? 0) + (result.usage.cache_creation_input_tokens ?? 0),
      p_output: result.usage.output_tokens ?? 0,
      p_cost: Number(euro.toFixed(5)),
    });
    if (costError) console.error("[askZefiro] costo non registrato:", costError.message);

    if (result.response.stop_reason === "refusal" || !result.response.parsed_output) {
      return { answer: t("zefiro.err.refusal"), needsAgency: true };
    }
    const out = result.response.parsed_output;
    // Risposta generale (non legata a questo cliente): si salva in memoria per le prossime domande simili
    if (out.general && !out.needs_agency && lang === "it" && countries.length > 0) {
      const { error: memError } = await supabase.rpc("client_zefiro_remember", { p_trip_id: tripId, p_call_id: callId, p_question: text, p_answer: out.answer });
      if (memError && !/function|does not exist|schema cache/i.test(memError.message)) console.error("[askZefiro] memoria", memError.message);
    }
    return { answer: out.answer, needsAgency: out.needs_agency, places: placesInAnswer(out.answer, placeCtx) };
  } catch (error) {
    console.error("[askZefiro]", (error as Error).message);
    return { error: t("zefiro.err.fail"), suggestAgency: true };
  }
}
