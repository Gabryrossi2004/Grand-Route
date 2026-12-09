"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { getProLang } from "@/lib/i18n/server";
import { partyLang } from "@/lib/i18n/recipientLang";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { deliverReminder } from "@/lib/reminders/services";
import type { ReminderService } from "@/lib/reminders/template";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const NOT_READY = "Serve l'aggiornamento del database (migrazione 0070, in Supabase → SQL Editor).";
const fail = async (m?: string): Promise<{ ok: false; error: string }> => ({ ok: false, error: await serverErr(m && !/function|relation|schema cache|does not exist|permission denied|violates/i.test(m) ? m : NOT_READY) });

function refresh() {
  revalidatePath("/rete/agenda");
  revalidatePath("/rete/home");
  revalidatePath("/rete/lavori");
}

export type ReminderPrefs = { mode: "auto" | "manual" | "off"; subject: string; intro: string; outro: string };

// Promemoria della sera prima: modalità (automatico / lo rivedo io / spento) e testo dell'email (vuoto = testo standard)
export async function setReminderPrefs(p: ReminderPrefs): Promise<Result> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  if (!["auto", "manual", "off"].includes(p.mode)) return { ok: false, error: await serverErr("Scelta non valida.") };
  if (p.subject.length > 200 || p.intro.length > 1500 || p.outro.length > 1500) return { ok: false, error: await serverErr("Il testo è troppo lungo.") };
  const supabase = await createClient();
  const { error } = await supabase.from("network_prefs").upsert({
    user_id: user.id,
    reminder_mode: p.mode,
    reminder_subject: p.subject.trim() || null,
    reminder_intro: p.intro.trim() || null,
    reminder_outro: p.outro.trim() || null,
    updated_at: new Date().toISOString(),
  });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

// Il fornitore segna che l'agenzia gli ha già riconfermato (anche per WhatsApp o telefono): niente sollecito
export async function markReconfirmReceived(ids: string[], received = true): Promise<Result<{ count: number }>> {
  const clean = [...new Set(ids)].filter((i) => UUID.test(i)).slice(0, 200);
  if (!clean.length) return { ok: false, error: await serverErr("Scegli almeno un servizio.") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_reconfirm_received", { p_orders: clean, p_received: received });
  if (error) return fail(error.message);
  refresh();
  return { ok: true, count: Number(data) || 0 };
}

// Invio dell'email di riconferma, scritta (e magari modificata) dal fornitore: una sola email in blocco per agenzia
export async function sendReminderDraft(input: { buyerId: string; subject: string; body: string }): Promise<Result> {
  if (!UUID.test(input.buyerId)) return { ok: false, error: await serverErr("Agenzia non valida.") };
  const subject = input.subject.trim().slice(0, 200);
  const body = input.body.trim().slice(0, 20000);
  if (!subject) return { ok: false, error: await serverErr("Scrivi l'oggetto dell'email.") };
  if (body.length < 10) return { ok: false, error: await serverErr("Il testo dell'email è troppo corto.") };
  const supabase = await createClient();
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  // Nell'agenzia con un team l'email va a chi spetta secondo lo Smistamento (la stessa email a tutte le persone interessate)
  let routedEmails: string[] = [];
  try {
    const { data: draftRows } = await supabase.rpc("network_reminder_drafts");
    const ids = ((draftRows ?? []) as { buyer_id: string; services: ReminderService[] }[]).find((x) => x.buyer_id === input.buyerId)?.services.map((x) => x.id) ?? [];
    if (ids.length) {
      const { data: routed } = await supabase.rpc("team_reconfirm_recipients", { p_secret: null, p_buyer: input.buyerId, p_orders: ids });
      routedEmails = [...new Set(((routed ?? []) as { email: string }[]).map((r) => r.email).filter(Boolean))];
    }
  } catch {
    routedEmails = [];
  }
  const { data, error } = await supabase.rpc("network_reminder_claim", { p_buyer: input.buyerId });
  if (error) return fail(error.message);
  const row = (data as { buyer_name: string; buyer_email: string; seller_name: string; seller_email: string | null }[] | null)?.[0];
  if (!row?.buyer_email || row.buyer_email.endsWith("@demo.grandroute.invalid")) return { ok: false, error: await serverErr("Questo è un profilo di prova: non ha un indirizzo email vero.") };
  const recipients = routedEmails.length ? routedEmails : [row.buyer_email];
  const lang = await getProLang();
  const results = await Promise.all(recipients.map((to) => deliverReminder({ to, subject, body, sellerId: user.id, sellerName: row.seller_name, sellerEmail: row.seller_email, lang })));
  const sent = results.find((r) => r.ok) ?? results[0];
  if (!sent.ok) return { ok: false, error: await serverErr(sent.error === "not_configured" ? "L'invio delle email non è ancora configurato sul sito." : "Non sono riuscito a inviare l'email: riprova tra poco.") };
  const { error: markError } = await supabase.rpc("network_reminder_mark_sent", { p_buyer: input.buyerId });
  if (markError) console.error("[riconferma] segno invio:", markError.message);
  // notifica all'agenzia (se ha il telefono collegato): usa il primo servizio della bozza
  try {
    const { data: drafts } = await supabase.rpc("network_reminder_drafts");
    const d = ((drafts ?? []) as { buyer_id: string; services: ReminderService[] }[]).find((x) => x.buyer_id === input.buyerId);
    const first = d?.services?.[0]?.id;
    if (first) {
      const { data: targets } = await supabase.rpc("network_party_push_targets", { p_order: first, p_invoice: null });
      const list = (targets as PushTarget[] | null) ?? [];
      if (list.length) {
        const en = (await partyLang(supabase, { order: first })) === "en";
        await sendPushToTargets(list, {
          title: en ? "Service reconfirmation" : "Riconferma dei servizi",
          body: en ? `${row.seller_name} asks you to reconfirm the services: check your email` : `${row.seller_name} chiede di riconfermare i servizi: guarda la tua email`,
          url: "/rete/posta",
        });
      }
    }
  } catch (e) {
    console.error("[riconferma] notifica:", (e as Error).message);
  }
  refresh();
  return { ok: true };
}

// ---------- Calendario interno: i tuoi impegni ----------
export async function addCalendarEvent(input: { kind: "non_disponibile" | "nota"; title: string; from: string; to: string }): Promise<Result> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  if (!["non_disponibile", "nota"].includes(input.kind)) return { ok: false, error: await serverErr("Scelta non valida.") };
  if (!ISO.test(input.from) || !ISO.test(input.to)) return { ok: false, error: await serverErr("Scegli le date.") };
  if (input.to < input.from) return { ok: false, error: await serverErr("L'ultimo giorno non può essere prima del primo.") };
  if (new Date(`${input.to}T12:00:00Z`).getTime() - new Date(`${input.from}T12:00:00Z`).getTime() > 366 * 86_400_000) return { ok: false, error: await serverErr("Al massimo un anno.") };
  const title = input.title.trim().slice(0, 120);
  if (input.kind === "nota" && !title) return { ok: false, error: await serverErr("Scrivi la nota.") };
  const supabase = await createClient();
  const { error } = await supabase.from("network_calendar_events").insert({ user_id: user.id, kind: input.kind, title, day_from: input.from, day_to: input.to });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

export async function deleteCalendarEvent(id: string): Promise<Result> {
  if (!UUID.test(id)) return { ok: false, error: await serverErr("Impegno non valido.") };
  const supabase = await createClient();
  const { error } = await supabase.from("network_calendar_events").delete().eq("id", id);
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

// ---------- Disponibilità visibile ai partner ----------
// Il fornitore decide se mostrare ai partner (collaborazione attiva) i giorni in cui non è disponibile e, se vuole,
// anche quelli già impegnati con altri servizi: mai nomi, luoghi o note.
export async function setAvailabilitySharing(input: { share: boolean; busy: boolean }): Promise<Result> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  const supabase = await createClient();
  const { error } = await supabase.from("network_prefs").upsert({
    user_id: user.id,
    share_availability: !!input.share,
    share_busy: !!input.share && !!input.busy,
    updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: await serverErr(/schema cache|column|does not exist/i.test(error.message) ? "Serve l'aggiornamento del database (migrazione 0071, in Supabase → SQL Editor)." : "Non sono riuscito a salvare: riprova.") };
  refresh();
  revalidatePath("/rete", "layout");
  return { ok: true };
}

export type AvailabilityCheck = { ok: true; state: "non_condivisa" | "libero" | "non_disponibile" | "impegnato"; days: number } | { ok: false; error: string };

// Per chi ordina: il fornitore ha segnato questa data (o periodo) come non disponibile o già impegnata?
export async function checkAvailability(userId: string, from: string, to?: string): Promise<AvailabilityCheck> {
  if (!UUID.test(userId) || !ISO.test(from) || (to && !ISO.test(to))) return { ok: false, error: await serverErr("Dati non validi.") };
  const end = to && to >= from ? to : from;
  if (new Date(`${end}T12:00:00Z`).getTime() - new Date(`${from}T12:00:00Z`).getTime() > 120 * 86_400_000) return { ok: true, state: "non_condivisa", days: 0 };
  const supabase = await createClient();
  const [{ data: info }, { data: rows }] = await Promise.all([
    supabase.rpc("network_availability_info", { p_user: userId }),
    supabase.rpc("network_availability", { p_user: userId, p_from: from, p_to: end }),
  ]);
  const i = (info as { shared: boolean }[] | null)?.[0];
  if (!i?.shared) return { ok: true, state: "non_condivisa", days: 0 };
  const list = (rows ?? []) as { day: string; state: string }[];
  const off = list.filter((r) => r.state === "non_disponibile").length;
  if (off > 0) return { ok: true, state: "non_disponibile", days: off };
  const busy = list.filter((r) => r.state === "impegnato").length;
  if (busy > 0) return { ok: true, state: "impegnato", days: busy };
  return { ok: true, state: "libero", days: 0 };
}

// Indirizzo segreto del calendario sul telefono (migrazione 0082). Con renew = true se ne crea uno nuovo e il vecchio smette di funzionare.
export async function getCalendarToken(renew = false): Promise<Result<{ token: string }>> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_calendar_token", { p_rotate: renew });
  if (error || typeof data !== "string") return { ok: false, error: await serverErr("Serve l'aggiornamento del database (migrazione 0082, in Supabase → SQL Editor).") };
  return { ok: true, token: data };
}
