"use server";

import { serverErr } from "@/lib/i18n/serverErrors";
import { partyLang } from "@/lib/i18n/recipientLang";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import { sendPushToTargets, type PushTarget } from "@/lib/webpush";
import { sendMail } from "@/lib/email";
import { checkInvoice, computeTotals, isValidIban, type InvoiceDoc, type InvoiceLine, type Natura } from "@/lib/invoicing/engine";
import { buildDraft, DEFAULT_SETTINGS, partyFromProfile, type BillingSettings } from "@/lib/invoicing/draft";
import { addDays, todayRome, type OrderRow } from "@/lib/orders/shared";
import { ensureOrderThread } from "@/lib/actions/mail";
import { charterPayload, checkCharter, type CharterInfo, type CharterInput } from "@/lib/charter";
import { siteOrigin } from "@/lib/areas";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NOT_READY = "Per gli ordini serve l'aggiornamento del database (migrazione 0065).";
const message = (m?: string) => (m && !/function|relation|schema cache|does not exist|permission denied/i.test(m) ? m : NOT_READY);

function refresh() {
  revalidatePath("/rete/lavori");
  revalidatePath("/rete/fatture");
  revalidatePath("/dashboard/ordini");
  revalidatePath("/rete", "layout");
  revalidatePath("/dashboard", "layout");
}

// Avvisa l'altra parte (notifica sul telefono e, per le cose importanti, email). Non blocca mai l'azione.
type Push = { title: string; body: string; url: string };
type Mail = { subject: string; text: string };
type InLang<T> = T | ((en: boolean) => T);
async function notify(ref: { order?: string; invoice?: string }, pushIn: InLang<Push>, mailIn?: InLang<Mail>) {
  try {
    const supabase = await createClient();
    // Testi nella lingua del gestionale di chi li riceve
    const en = typeof pushIn === "function" || typeof mailIn === "function" ? (await partyLang(supabase, ref)) === "en" : false;
    const push = typeof pushIn === "function" ? pushIn(en) : pushIn;
    const mail = typeof mailIn === "function" ? mailIn(en) : mailIn;
    const args = { p_order: ref.order ?? null, p_invoice: ref.invoice ?? null };
    const { data: targets } = await supabase.rpc("network_party_push_targets", args);
    const list = (targets as PushTarget[] | null) ?? [];
    if (list.length) {
      const { expiredEndpoints } = await sendPushToTargets(list, push);
      if (expiredEndpoints.length) await supabase.from("push_subscriptions").delete().in("endpoint", expiredEndpoints);
    }
    if (mail) {
      const { data: email } = await supabase.rpc("network_party_email", args);
      if (typeof email === "string" && email.includes("@")) {
        const site = siteOrigin("pro");
        const link = `${site}${push.url}`;
        const safe = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c] as string);
        await sendMail({
          to: email,
          subject: mail.subject,
          text: `${mail.text}\n\n${en ? "Open on Grand Route" : "Apri su Grand Route"}: ${link}`,
          html: `<p>${safe(mail.text).replace(/\n/g, "<br>")}</p><p><a href="${link}">${en ? "Open on Grand Route" : "Apri su Grand Route"}</a></p>`,
        });
      }
    }
  } catch (e) {
    console.error("[orders notify]", (e as Error).message);
  }
}

// Riga di evento nella conversazione dell'ordine (se c'è): conferme, modifiche, variazioni, fatture…
async function orderEvent(orderId: string, text: string) {
  try {
    const supabase = await createClient();
    await supabase.rpc("mail_order_event", { p_order: orderId, p_text: text });
  } catch {
    // la posta è un di più: non deve bloccare l'ordine
  }
}

const eur = (n: number) => n.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ---------------- Ordini ----------------
export type OrderInput = {
  title: string;
  details?: string;
  service_date: string;
  end_date?: string;
  start_time?: string;
  place?: string;
  pax?: string;
  reference?: string;
  lead_name?: string;
  quantity: string;
  unit: string;
  unit_price: string;
  currency: string;
  free_cancel_days: string;
  penalty_pct: string;
  // allergie, intolleranze e diete (si possono aggiornare senza nuova conferma) e cosa si fa in caso di maltempo
  dietary?: string;
  weather_policy?: string;
};

function checkOrder(i: OrderInput): string | null {
  if (i.title.trim().length < 2) return "Scrivi che servizio è.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.service_date)) return "Scegli la data del servizio.";
  if (i.end_date && (!/^\d{4}-\d{2}-\d{2}$/.test(i.end_date) || i.end_date < i.service_date)) return "La data di fine non può essere prima dell'inizio.";
  if (i.start_time && !/^\d{2}:\d{2}$/.test(i.start_time)) return "Controlla l'orario.";
  const q = Number(i.quantity.replace(",", "."));
  const p = Number(i.unit_price.replace(",", "."));
  if (!(q > 0) || q > 99999) return "La quantità deve essere maggiore di zero.";
  if (!(p >= 0) || p > 999999) return "Controlla il prezzo.";
  if (i.pax && !(Number(i.pax) >= 1 && Number(i.pax) <= 9999)) return "Controlla il numero di persone.";
  const fc = Number(i.free_cancel_days);
  const pp = Number(i.penalty_pct);
  if (!(fc >= 0 && fc <= 365)) return "Controlla i giorni di cancellazione gratuita.";
  if (!(pp >= 0 && pp <= 100)) return "La penale va da 0 a 100%.";
  return null;
}

function orderPayload(i: OrderInput) {
  return {
    title: i.title.trim().slice(0, 200),
    details: (i.details ?? "").trim().slice(0, 2000),
    service_date: i.service_date,
    end_date: i.end_date && i.end_date !== i.service_date ? i.end_date : "",
    start_time: i.start_time ?? "",
    place: (i.place ?? "").trim().slice(0, 200),
    pax: i.pax ?? "",
    reference: (i.reference ?? "").trim().slice(0, 200),
    lead_name: (i.lead_name ?? "").trim().slice(0, 120),
    quantity: String(Number(i.quantity.replace(",", "."))),
    unit: i.unit.trim().slice(0, 20) || "servizio",
    unit_price: String(Math.round(Number(i.unit_price.replace(",", ".")) * 100) / 100),
    currency: i.currency,
    free_cancel_days: String(Math.round(Number(i.free_cancel_days))),
    penalty_pct: String(Math.round(Number(i.penalty_pct))),
    dietary: (i.dietary ?? "").trim().slice(0, 600),
    weather_policy: (i.weather_policy ?? "").trim().slice(0, 200),
  };
}

export async function createOrder(role: "buyer" | "seller", counterpart: string, input: OrderInput, buyerServiceId?: string | null): Promise<ActionResult<{ id: string }>> {
  if (!UUID.test(counterpart)) return { ok: false, error: await serverErr("Scegli con chi lavori.") };
  const bad = checkOrder(input);
  if (bad) return { ok: false, error: await serverErr(bad) };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_order_create", {
    p: { role, counterpart, buyer_service_id: buyerServiceId && UUID.test(buyerServiceId) ? buyerServiceId : "", ...orderPayload(input) },
  });
  if (error || typeof data !== "string") return { ok: false, error: await serverErr(message(error?.message)) };
  refresh();
  if (buyerServiceId) revalidatePath("/dashboard/trips", "layout");
  // La richiesta apre la sua conversazione nella posta, con il testo nello stile delle vostre email
  const thread = await ensureOrderThread(data);
  const url = thread.ok ? `/rete/posta/${thread.threadId}` : role === "buyer" ? "/rete/lavori" : "/rete/lavori?vista=ordini";
  await notify(
    { order: data },
    (en) => ({
      title: role === "buyer" ? (en ? "New service request" : "Nuova richiesta di servizio") : en ? "A supplier has registered a service" : "Un fornitore ha registrato un servizio",
      body: `${input.title} – ${input.service_date}`,
      url,
    }),
    (en) =>
      en
        ? {
            subject: role === "buyer" ? `New service request: ${input.title}` : `Service registered: ${input.title}`,
            text: role === "buyer" ? `You have received a new service request on Grand Route: ${input.title} (${input.service_date}). Confirm it or reply in the conversation.` : `One of your suppliers has registered a service on Grand Route: ${input.title} (${input.service_date}). Check it and confirm it.`,
          }
        : {
            subject: role === "buyer" ? `Nuova richiesta di servizio: ${input.title}` : `Servizio registrato: ${input.title}`,
            text: role === "buyer" ? `Hai ricevuto una nuova richiesta di servizio su Grand Route: ${input.title} (${input.service_date}). Confermala o rispondi nella conversazione.` : `Un tuo fornitore ha registrato un servizio su Grand Route: ${input.title} (${input.service_date}). Controllalo e confermalo.`,
          },
  );
  return { ok: true, id: data };
}

export async function updateOrder(id: string, input: OrderInput): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: await serverErr("Ordine non trovato.") };
  const bad = checkOrder(input);
  if (bad) return { ok: false, error: await serverErr(bad) };
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_order_update", { p_id: id, p: orderPayload(input) });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  await orderEvent(id, `Ha modificato l'ordine (${input.service_date.split("-").reverse().join("/")}${input.start_time ? ` ore ${input.start_time}` : ""}, ${eur(Number(input.quantity.replace(",", ".")) * Number(input.unit_price.replace(",", ".")))} ${input.currency} + IVA): va riconfermato se sono cambiati data, prezzo o condizioni.${input.dietary?.trim() ? ` Allergie e diete: «${input.dietary.trim().slice(0, 300)}».` : ""}`);
  await notify({ order: id }, (en) => ({ title: en ? "Order changed" : "Ordine modificato", body: en ? `${input.title}: check and confirm the changes` : `${input.title}: controlla e conferma le modifiche`, url: "/rete/lavori" }));
  return { ok: true };
}

export async function confirmOrder(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_order_confirm", { p_id: id });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  await orderEvent(id, "Ha confermato il servizio.");
  refresh();
  revalidatePath("/dashboard/trips", "layout");
  await notify({ order: id }, (en) => ({ title: en ? "Order confirmed" : "Ordine confermato", body: en ? "The service is confirmed." : "Il servizio è confermato.", url: "/rete/lavori" }));
  return { ok: true };
}

export async function declineOrder(id: string, reason: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_order_decline", { p_id: id, p_reason: reason });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  await orderEvent(id, `Ha rifiutato il servizio${reason ? `: «${reason}»` : "."}`);
  refresh();
  await notify({ order: id }, (en) => ({ title: en ? "Order declined" : "Ordine rifiutato", body: reason || (en ? "The proposal was not accepted." : "La proposta non è stata accettata."), url: "/rete/lavori" }),
    (en) => (en ? { subject: "Order declined", text: `An order on Grand Route has been declined.${reason ? ` Reason: ${reason}` : ""}` } : { subject: "Ordine rifiutato", text: `Un ordine su Grand Route è stato rifiutato.${reason ? ` Motivo: ${reason}` : ""}` }));
  return { ok: true };
}

export async function cancelOrder(id: string): Promise<ActionResult<{ penalty: number }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_order_cancel", { p_id: id });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  const penalty = Number(data ?? 0);
  await orderEvent(id, penalty > 0 ? `Ha annullato il servizio oltre la data limite: penale di ${eur(penalty)}.` : "Ha annullato il servizio, senza penale.");
  refresh();
  revalidatePath("/dashboard/trips", "layout");
  await notify(
    { order: id },
    (en) =>
      en
        ? { title: "Service cancelled", body: penalty > 0 ? `Cancelled with a ${penalty.toFixed(2)} penalty` : "Cancelled with no penalty.", url: "/rete/lavori" }
        : { title: "Servizio annullato", body: penalty > 0 ? `Annullato con penale di ${penalty.toFixed(2)}` : "Annullato senza penale.", url: "/rete/lavori" },
    (en) =>
      en
        ? { subject: "Service cancelled", text: `A service on Grand Route has been cancelled${penalty > 0 ? `, with a ${penalty.toFixed(2)} penalty under the agreed terms` : " with no penalty"}.` }
        : { subject: "Servizio annullato", text: `Un servizio su Grand Route è stato annullato${penalty > 0 ? `, con una penale di ${penalty.toFixed(2)} secondo le condizioni concordate` : " senza penale"}.` },
  );
  return { ok: true, penalty };
}

export async function setPenalty(id: string, amount: number): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_order_set_penalty", { p_id: id, p_amount: Math.max(0, Math.round(amount * 100) / 100) });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  await orderEvent(id, amount > 0 ? `Ha ridotto la penale a ${eur(amount)}.` : "Ha tolto la penale.");
  refresh();
  return { ok: true };
}

// ---------------- Variazioni ----------------
export async function addExtra(orderId: string, kind: "servizio" | "spesa", description: string, quantity: number, unitPrice: number, receiptPath: string | null): Promise<ActionResult> {
  if (description.trim().length < 2) return { ok: false, error: await serverErr("Scrivi di cosa si tratta.") };
  if (!(quantity > 0) || !Number.isFinite(unitPrice) || Math.abs(unitPrice) > 999999) return { ok: false, error: await serverErr("Controlla quantità e importo.") };
  if (kind === "spesa" && unitPrice < 0) return { ok: false, error: await serverErr("Una spesa anticipata non può essere negativa: per uno sconto scegli «extra / sconto».") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_extra_add", {
    p_order: orderId,
    p_kind: kind,
    p_description: description.trim().slice(0, 300),
    p_quantity: quantity,
    p_unit_price: Math.round(unitPrice * 100) / 100,
    p_receipt: receiptPath && receiptPath.startsWith(`${orderId}/`) ? receiptPath : null,
  });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  await orderEvent(orderId, `Ha aggiunto una variazione${kind === "spesa" ? " (spesa anticipata)" : ""}: ${description.trim()} (${quantity} × ${eur(unitPrice)} = ${eur(quantity * unitPrice)})${receiptPath ? ", con ricevuta" : ""}.`);
  if (quantity * unitPrice > 0)
    await notify({ order: orderId }, (en) => ({ title: en ? "New price change" : "Nuova variazione di prezzo", body: en ? `${description.trim()}: you have 3 days to dispute it` : `${description.trim()}: hai 3 giorni per contestarla`, url: "/rete/lavori?vista=ordini" }));
  return { ok: true };
}

export async function updateExtra(id: string, kind: "servizio" | "spesa", description: string, quantity: number, unitPrice: number): Promise<ActionResult> {
  if (description.trim().length < 2 || !(quantity > 0) || !Number.isFinite(unitPrice)) return { ok: false, error: await serverErr("Controlla i dati della variazione.") };
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_extra_update", { p_id: id, p_kind: kind, p_description: description.trim().slice(0, 300), p_quantity: quantity, p_unit_price: Math.round(unitPrice * 100) / 100 });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  return { ok: true };
}

export async function deleteExtra(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_extra_delete", { p_id: id });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  return { ok: true };
}

export async function decideExtra(id: string, orderId: string, accept: boolean, note: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_extra_decide", { p_id: id, p_accept: accept, p_note: note });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  await orderEvent(orderId, accept ? "Ha accettato una variazione di prezzo." : `Ha contestato una variazione di prezzo${note ? `: «${note}»` : "."}`);
  refresh();
  if (!accept) await notify({ order: orderId }, (en) => ({ title: en ? "Price change disputed" : "Variazione contestata", body: note || (en ? "The client has disputed a price change." : "Il cliente ha contestato una variazione."), url: "/rete/lavori" }));
  return { ok: true };
}

// Link temporaneo (1 minuto) per aprire una ricevuta
export async function receiptUrl(path: string): Promise<ActionResult<{ url: string }>> {
  if (!/^[0-9a-f-]{36}\/[\w.-]+$/i.test(path)) return { ok: false, error: await serverErr("File non trovato.") };
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("network-orders").createSignedUrl(path, 60);
  if (error || !data) return { ok: false, error: await serverErr("File non trovato.") };
  return { ok: true, url: data.signedUrl };
}

// Copia nel servizio del viaggio il costo fatturato (IVA compresa) per quell'ordine
export async function syncServiceCost(orderId: string): Promise<ActionResult<{ amount: number }>> {
  const supabase = await createClient();
  const { data: rows } = await supabase.rpc("network_orders_list", { p_role: "buyer" });
  const o = ((rows ?? []) as OrderRow[]).find((r) => r.id === orderId);
  if (!o?.buyer_service_id || !o.invoice_id) return { ok: false, error: await serverErr("Ordine non collegato a un viaggio o non ancora fatturato.") };
  const { data: inv } = await supabase.from("network_invoices").select("doc").eq("id", o.invoice_id).maybeSingle();
  const doc = (inv as { doc?: InvoiceDoc } | null)?.doc;
  if (!doc?.lines) return { ok: false, error: await serverErr("Fattura non trovata.") };
  const t = computeTotals({ ...doc, lines: doc.lines.filter((l) => l.order_id === orderId) });
  const { error } = await supabase.from("trip_services").update({ net_cost: t.totale }).eq("id", o.buyer_service_id);
  if (error) return { ok: false, error: await serverErr("Non sono riuscito ad aggiornare il viaggio.") };
  revalidatePath("/dashboard/trips", "layout");
  refresh();
  return { ok: true, amount: t.totale };
}

// ---------------- Impostazioni di fatturazione ----------------
export async function saveBillingSettings(input: BillingSettings): Promise<ActionResult> {
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const iban = (input.iban ?? "").replace(/\s+/g, "").toUpperCase() || null;
  if (iban && !isValidIban(iban)) return { ok: false, error: await serverErr("L'IBAN non è valido: controllalo.") };
  if (input.person && (!input.first_name?.trim() || !input.last_name?.trim())) return { ok: false, error: await serverErr("Per una persona fisica servono nome e cognome.") };
  if (!["RF01", "RF02", "RF19"].includes(input.regime)) return { ok: false, error: await serverErr("Scegli il regime fiscale.") };
  if (![0, 4, 5, 10, 22].includes(Number(input.default_vat))) return { ok: false, error: await serverErr("Scegli l'aliquota IVA.") };
  if (!input.number_pattern.includes("{n}")) return { ok: false, error: "Il formato del numero deve contenere {n}." };
  const supabase = await createClient();
  const row = {
    user_id: user.id,
    person: !!input.person,
    first_name: input.person ? input.first_name!.trim().slice(0, 60) : null,
    last_name: input.person ? input.last_name!.trim().slice(0, 60) : null,
    regime: input.regime,
    default_vat: input.regime === "RF01" ? Number(input.default_vat) : 0,
    default_natura: input.regime === "RF01" ? (Number(input.default_vat) === 0 ? (input.default_natura ?? "N2.1") : null) : "N2.2",
    ritenuta: input.regime === "RF01" && !!input.ritenuta,
    ritenuta_rate: Math.min(50, Math.max(1, Number(input.ritenuta_rate) || 20)),
    ritenuta_type: input.ritenuta_type === "RT02" ? "RT02" : "RT01",
    bollo_charge: !!input.bollo_charge,
    iban,
    bank: (input.bank ?? "").trim().slice(0, 80) || null,
    payment_days: Math.min(180, Math.max(0, Math.round(Number(input.payment_days) || 0))),
    next_number: Math.min(999999, Math.max(1, Math.round(Number(input.next_number) || 1))),
    number_pattern: input.number_pattern.trim().slice(0, 30),
    free_cancel_days: Math.min(365, Math.max(0, Math.round(Number(input.free_cancel_days) || 0))),
    penalty_pct: Math.min(100, Math.max(0, Math.round(Number(input.penalty_pct) || 0))),
    invoice_notes: (input.invoice_notes ?? "").trim().slice(0, 400) || null,
    auto_reminders: input.auto_reminders !== false,
    updated_at: new Date().toISOString(),
  };
  let { error } = await supabase.from("network_billing_settings").upsert(row, { onConflict: "user_id" });
  // senza la migrazione 0066 la colonna dei solleciti non c'è ancora: si salva il resto
  if (error && /auto_reminders/.test(error.message)) {
    const { auto_reminders: _skip, ...rest } = row;
    void _skip;
    ({ error } = await supabase.from("network_billing_settings").upsert(rest, { onConflict: "user_id" }));
  }
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  revalidatePath("/rete/fatture", "layout");
  return { ok: true };
}

// ---------------- Fatture ----------------
type Parties = {
  seller: (Record<string, string | null> & { business_name: string; country: string; address: string; city: string }) | null;
  buyer: (Record<string, string | null> & { business_name: string; country: string; address: string; city: string }) | null;
  settings: BillingSettings | null;
};

export async function createInvoiceDraft(buyerId: string, orderIds: string[]): Promise<ActionResult<{ id: string }>> {
  if (!UUID.test(buyerId) || orderIds.length === 0 || orderIds.some((x) => !UUID.test(x))) return { ok: false, error: await serverErr("Scegli almeno un servizio.") };
  const supabase = await createClient();
  const { data: partiesRaw, error: pErr } = await supabase.rpc("network_invoice_parties", { p_buyer: buyerId });
  if (pErr) return { ok: false, error: await serverErr(message(pErr.message)) };
  const parties = partiesRaw as Parties;
  if (!parties.seller) return { ok: false, error: await serverErr("Completa prima il tuo profilo (Partner → Il mio profilo): servono i tuoi dati in fattura.") };
  if (!parties.buyer) return { ok: false, error: await serverErr("Mancano i dati di fatturazione del cliente.") };
  const { data: rows, error: oErr } = await supabase.rpc("network_orders_list", { p_role: "seller" });
  if (oErr) return { ok: false, error: await serverErr(message(oErr.message)) };
  const orders = ((rows ?? []) as OrderRow[]).filter((o) => orderIds.includes(o.id));
  if (orders.length !== orderIds.length) return { ok: false, error: await serverErr("Alcuni servizi non sono più disponibili: ricarica la pagina.") };
  const settings: BillingSettings = { ...DEFAULT_SETTINGS, ...(parties.settings ?? {}) } as BillingSettings;
  const seller = partyFromProfile(parties.seller as never, settings);
  const buyer = partyFromProfile(parties.buyer as never, null);
  const today = todayRome();
  const { doc, number } = buildDraft(orders, seller, buyer, settings, today);
  const t = computeTotals(doc);
  const { data, error } = await supabase.rpc("network_invoice_create", {
    p_buyer: buyerId,
    p_orders: orderIds,
    p_doc: doc,
    p_number: number,
    p_issue_date: today,
    p_due_date: addDays(today, settings.payment_days),
    p_totals: { imponibile: t.imponibile, iva: t.iva, ritenuta: t.ritenuta, bollo: t.bollo, totale: t.totale, netto: t.netto },
  });
  if (error || typeof data !== "string") return { ok: false, error: await serverErr(message(error?.message)) };
  refresh();
  return { ok: true, id: data };
}

// Ripulisce le righe arrivate dalla pagina (il calcolo lo rifà sempre il server)
function sanitizeLines(lines: InvoiceLine[]): InvoiceLine[] {
  const natura = (n: unknown): Natura | null => (n === "N1" || n === "N2.1" || n === "N2.2" || n === "N4" ? n : null);
  return lines.slice(0, 200).map((l, i) => {
    const vat = [22, 10, 5, 4, 0].includes(Number(l.vat_rate)) ? Number(l.vat_rate) : 22;
    return {
      id: String(l.id || `l${i + 1}`).slice(0, 20),
      order_id: l.order_id && UUID.test(l.order_id) ? l.order_id : null,
      kind: l.kind === "spesa" || l.kind === "bollo" ? l.kind : "servizio",
      description: String(l.description ?? "").slice(0, 1000),
      quantity: Math.round((Number(l.quantity) || 0) * 100) / 100,
      unit: l.unit ? String(l.unit).slice(0, 10) : null,
      unit_price: Math.round((Number(l.unit_price) || 0) * 100) / 100,
      vat_rate: vat,
      natura: vat === 0 ? natura(l.natura) : null,
      ritenuta: !!l.ritenuta,
    };
  });
}

export async function saveInvoice(
  id: string,
  doc: InvoiceDoc,
  meta: { number: string; issueDate: string; dueDate: string | null },
  emit: boolean,
): Promise<ActionResult> {
  if (!UUID.test(id)) return { ok: false, error: await serverErr("Fattura non trovata.") };
  const supabase = await createClient();
  const { data: current } = await supabase.from("network_invoices").select("*").eq("id", id).maybeSingle();
  const cur = current as { doc: InvoiceDoc; currency: string; status: string; doc_type?: string } | null;
  const isCredit = cur?.doc_type === "TD04";
  if (!cur || cur.status !== "bozza") return { ok: false, error: await serverErr("Questa fattura non è più una bozza.") };
  // Intestazioni e regime restano quelli della bozza: dalla pagina cambiano solo righe, bollo, note e pagamento
  const clean: InvoiceDoc = {
    ...cur.doc,
    lines: sanitizeLines(doc.lines ?? []),
    bollo: !!doc.bollo,
    notes: (doc.notes ?? "").slice(0, 1200) || null,
    payment: { iban: (doc.payment?.iban ?? "").replace(/\s+/g, "").toUpperCase() || null, bank: (doc.payment?.bank ?? "").slice(0, 80) || null, method: "MP05" },
    ritenuta: { ...cur.doc.ritenuta, enabled: !!doc.ritenuta?.enabled && cur.doc.regime === "RF01", rate: Math.min(50, Math.max(1, Number(doc.ritenuta?.rate) || 20)) },
    buyer: { ...cur.doc.buyer, sdi_code: (doc.buyer?.sdi_code ?? cur.doc.buyer.sdi_code ?? "")?.toUpperCase().slice(0, 7) || null, pec: (doc.buyer?.pec ?? cur.doc.buyer.pec ?? "").slice(0, 120) || null },
  };
  const number = meta.number.trim().slice(0, 20);
  const issue = /^\d{4}-\d{2}-\d{2}$/.test(meta.issueDate) ? meta.issueDate : null;
  const due = meta.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(meta.dueDate) ? meta.dueDate : null;
  if (emit) {
    const errors = checkInvoice(clean, { number, issueDate: issue, currency: cur.currency }).filter((p) => p.level === "errore");
    if (errors.length) return { ok: false, error: await serverErr(errors.map((e) => e.text).join(" ")) };
  }
  const t = computeTotals(clean);
  const totals = { imponibile: t.imponibile, iva: t.iva, ritenuta: t.ritenuta, bollo: t.bollo, totale: t.totale, netto: t.netto };
  const { error } = await supabase.rpc(emit ? "network_invoice_emit" : "network_invoice_save", {
    p_id: id,
    p_doc: clean,
    p_number: number,
    p_issue_date: issue,
    p_due_date: due,
    p_totals: totals,
  });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  revalidatePath(`/rete/fatture/${id}`);
  if (emit) {
    const { data: linked } = await supabase.from("network_orders").select("id").eq("invoice_id", id);
    for (const o of (linked ?? []) as { id: string }[])
      await orderEvent(o.id, `${isCredit ? "Ha emesso la nota di credito" : "Ha emesso la fattura"} n. ${number}: ${eur(t.netto)} ${cur.currency}.`);
  }
  if (emit && isCredit)
    await notify(
      { invoice: id },
      (en) => ({ title: en ? "Credit note received" : "Nota di credito ricevuta", body: `${en ? "Credit note" : "Nota di credito"} ${number}: ${t.netto.toFixed(2)} ${cur.currency}`, url: `/dashboard/ordini/fatture/${id}` }),
      (en) =>
        en
          ? { subject: `Credit note ${number} received on Grand Route`, text: `One of your suppliers has issued credit note ${number} (${t.netto.toFixed(2)} ${cur.currency}). You'll find it on Grand Route, linked to the invoice.` }
          : { subject: `Nota di credito ${number} ricevuta su Grand Route`, text: `Un tuo fornitore ha emesso la nota di credito ${number} (${t.netto.toFixed(2)} ${cur.currency}). La trovi su Grand Route collegata alla fattura.` },
    );
  else if (emit)
    await notify(
      { invoice: id },
      (en) => ({ title: en ? "New invoice received" : "Nuova fattura ricevuta", body: en ? `Invoice ${number}: ${t.netto.toFixed(2)} to pay` : `Fattura ${number}: ${t.netto.toFixed(2)} da pagare`, url: `/dashboard/ordini/fatture/${id}` }),
      (en) =>
        en
          ? { subject: `Invoice ${number} received on Grand Route`, text: `One of your suppliers has issued invoice ${number} (to pay: ${t.netto.toFixed(2)} ${cur.currency}). You'll find it on Grand Route with the breakdown of services.` }
          : { subject: `Fattura ${number} ricevuta su Grand Route`, text: `Un tuo fornitore ha emesso la fattura ${number} (da pagare: ${t.netto.toFixed(2)} ${cur.currency}). La trovi su Grand Route con il dettaglio dei servizi.` },
    );
  return { ok: true };
}

export async function deleteInvoiceDraft(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_invoice_delete_draft", { p_id: id });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  return { ok: true };
}

export async function voidInvoice(id: string, note: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_invoice_void", { p_id: id, p_note: note });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  revalidatePath(`/rete/fatture/${id}`);
  await notify({ invoice: id }, (en) => ({ title: en ? "Invoice reversed" : "Fattura stornata", body: note || (en ? "The supplier has reversed an invoice." : "Il fornitore ha stornato una fattura."), url: "/dashboard/ordini?vista=fatture" }));
  return { ok: true };
}

export async function setInvoicePaid(id: string, paid: boolean, date: string | null): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_invoice_set_paid", { p_id: id, p_paid: paid, p_date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  refresh();
  revalidatePath(`/rete/fatture/${id}`);
  revalidatePath(`/dashboard/ordini/fatture/${id}`);
  if (paid) {
    await notify({ invoice: id }, (en) => ({ title: en ? "Invoice marked as paid" : "Fattura segnata come pagata", body: en ? "Check the payment has come in." : "Controlla l'incasso.", url: `/rete/fatture/${id}` }));
    const [{ data: inv }, { data: linked }] = await Promise.all([
      supabase.from("network_invoices").select("number").eq("id", id).maybeSingle(),
      supabase.from("network_orders").select("id").eq("invoice_id", id),
    ]);
    for (const o of (linked ?? []) as { id: string }[]) await orderEvent(o.id, `Ha segnato come pagata la fattura n. ${(inv as { number?: string } | null)?.number ?? ""}.`);
  }
  return { ok: true };
}

// ---------------- Note di credito ----------------
// Totale: copia tutte le righe della fattura (alla emissione la fattura è stornata e i servizi tornano da fatturare).
// Parziale: una riga di rettifica da compilare (es. una differenza di prezzo).
export async function createCreditNote(invoiceId: string, full: boolean): Promise<ActionResult<{ id: string }>> {
  if (!UUID.test(invoiceId)) return { ok: false, error: await serverErr("Fattura non trovata.") };
  const supabase = await createClient();
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const { data } = await supabase.from("network_invoices").select("doc, number, issue_date, currency").eq("id", invoiceId).eq("seller_id", user.id).maybeSingle();
  const inv = data as { doc: InvoiceDoc; number: string; issue_date: string; currency: string } | null;
  if (!inv) return { ok: false, error: await serverErr("Fattura non trovata.") };
  const { data: settings } = await supabase.from("network_billing_settings").select("next_number, number_pattern").eq("user_id", user.id).maybeSingle();
  const s = (settings as { next_number?: number; number_pattern?: string } | null) ?? {};
  const today = todayRome();
  const first = inv.doc.lines.find((l) => l.kind === "servizio") ?? inv.doc.lines[0];
  const ref = `Rettifica della fattura n. ${inv.number} del ${inv.issue_date.split("-").reverse().join("/")}`;
  const doc: InvoiceDoc = full
    ? { ...inv.doc, notes: [`Storno totale della fattura n. ${inv.number} del ${inv.issue_date.split("-").reverse().join("/")}.`, inv.doc.notes].filter(Boolean).join(" ") }
    : {
        ...inv.doc,
        bollo: false,
        lines: [
          {
            id: "r1",
            kind: "servizio",
            description: `${ref}: `,
            quantity: 1,
            unit: null,
            unit_price: 0,
            vat_rate: first?.vat_rate ?? 22,
            natura: first?.natura ?? null,
            ritenuta: !!first?.ritenuta,
          },
        ],
        notes: `${ref}.`,
      };
  const t = computeTotals(doc);
  const number = `${s.next_number ?? 1}/${today.slice(0, 4)}`;
  const { data: id, error } = await supabase.rpc("network_credit_note_create", {
    p_invoice: invoiceId,
    p_full: full,
    p_doc: doc,
    p_number: (s.number_pattern ?? "{n}/{anno}").replace("{n}", String(s.next_number ?? 1)).replace("{anno}", today.slice(0, 4)) || number,
    p_issue_date: today,
    p_totals: { imponibile: t.imponibile, iva: t.iva, ritenuta: t.ritenuta, bollo: t.bollo, totale: t.totale, netto: t.netto },
  });
  if (error || typeof id !== "string") return { ok: false, error: await serverErr(message(error?.message)) };
  refresh();
  return { ok: true, id };
}

// ---------------- Solleciti ----------------
export async function sendReminder(invoiceId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("network_invoice_remind", { p_id: invoiceId });
  if (error) return { ok: false, error: await serverErr(message(error.message)) };
  const { data: inv } = await supabase.from("network_invoices").select("number, issue_date, due_date, netto, currency").eq("id", invoiceId).maybeSingle();
  const i = inv as { number: string; issue_date: string; due_date: string | null; netto: number; currency: string } | null;
  if (i) {
    const { data: linked } = await supabase.from("network_orders").select("id").eq("invoice_id", invoiceId);
    for (const o of (linked ?? []) as { id: string }[]) await orderEvent(o.id, `Ha mandato un sollecito di pagamento per la fattura n. ${i.number}.`);
    const it = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
    await notify(
      { invoice: invoiceId },
      (en) =>
        en
          ? { title: "Payment reminder", body: `Invoice ${i.number}: ${Number(i.netto).toFixed(2)} ${i.currency}${i.due_date ? `, due on ${it(i.due_date)}` : ""}`, url: `/dashboard/ordini/fatture/${invoiceId}` }
          : { title: "Sollecito di pagamento", body: `Fattura ${i.number}: ${Number(i.netto).toFixed(2)} ${i.currency}${i.due_date ? `, scaduta il ${it(i.due_date)}` : ""}`, url: `/dashboard/ordini/fatture/${invoiceId}` },
      (en) =>
        en
          ? {
              subject: `Payment reminder – invoice no. ${i.number} of ${it(i.issue_date)}`,
              text: `Dear customer,\nthis is a reminder that invoice no. ${i.number} of ${it(i.issue_date)}${i.due_date ? `, due on ${it(i.due_date)},` : ""} is still unpaid (${Number(i.netto).toFixed(2)} ${i.currency}). If you have already paid, mark the invoice as paid on Grand Route. The breakdown of services is linked to the invoice.`,
            }
          : {
              subject: `Sollecito di pagamento – fattura n. ${i.number} del ${it(i.issue_date)}`,
              text: `Gentile cliente,\nti ricordiamo che la fattura n. ${i.number} del ${it(i.issue_date)}${i.due_date ? `, scaduta il ${it(i.due_date)},` : ""} risulta ancora da pagare (${Number(i.netto).toFixed(2)} ${i.currency}). Se hai già pagato, segnala la fattura come pagata su Grand Route. Il dettaglio dei servizi è collegato alla fattura.`,
            },
    );
  }
  refresh();
  revalidatePath(`/rete/fatture/${invoiceId}`);
  return { ok: true };
}

// ---------------- Strumenti del fornitore sul campo (migrazione 0082) ----------------
const NOT_READY_FIELD = "Serve l'aggiornamento del database (migrazione 0082, in Supabase → SQL Editor).";
const fieldMessage = (m?: string) => (m && !/function|relation|schema cache|does not exist|permission denied/i.test(m) ? m : NOT_READY_FIELD);

export type AlertKind = "arrivato" | "ritardo" | "non_si_trova" | "problema_mezzo" | "problema" | "maltempo" | "altro";
// Lo stesso testo dell'avviso (scritto dal database in italiano) per chi usa il gestionale in inglese
function alertTextEn(kind: AlertKind, minutes?: number | null, note?: string | null): string {
  const base: Record<AlertKind, string> = {
    arrivato: "Message from the supplier: I'm on site.",
    ritardo: `Message from the supplier: I'm running ${Math.round(Number(minutes) || 0)} minutes late.`,
    non_si_trova: "Message from the supplier: I can't find the client at the meeting point.",
    problema_mezzo: "Message from the supplier: I have a problem with the vehicle.",
    problema: "Message from the supplier: there's a problem with the service.",
    maltempo: "Message from the supplier: bad weather, I suggest postponing the service or changing the plan.",
    altro: "Message from the supplier.",
  };
  const n = (note ?? "").trim().slice(0, 300);
  return n ? `${base[kind]} “${n}”` : base[kind];
}
const ALERT_KINDS: AlertKind[] = ["arrivato", "ritardo", "non_si_trova", "problema_mezzo", "problema", "maltempo", "altro"];
// Gli avvisi che richiedono di muoversi subito arrivano anche per email
const ALERT_URGENT: AlertKind[] = ["non_si_trova", "problema_mezzo", "problema", "maltempo"];

// Il fornitore avvisa l'agenzia dal posto («sono in ritardo di 15 minuti», «non trovo il cliente»…):
// finisce nella conversazione del servizio e arriva una notifica sul telefono dell'agenzia
export async function sendServiceAlert(orderId: string, kind: AlertKind, minutes?: number, note?: string): Promise<ActionResult<{ text: string }>> {
  if (!UUID.test(orderId) || !ALERT_KINDS.includes(kind)) return { ok: false, error: await serverErr("Avviso non valido.") };
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  const supabase = await createClient();
  // la conversazione del servizio deve esistere perché l'avviso ci arrivi
  const th = await ensureOrderThread(orderId);
  const { data, error } = await supabase.rpc("network_order_alert", {
    p_order: orderId,
    p_kind: kind,
    p_minutes: kind === "ritardo" ? Math.round(Number(minutes) || 0) : null,
    p_note: (note ?? "").trim().slice(0, 300) || null,
  });
  if (error) return { ok: false, error: await serverErr(fieldMessage(error.message)) };
  const text = typeof data === "string" ? data : "Avviso inviato.";
  refresh();
  revalidatePath("/rete/agenda");
  revalidatePath("/rete/home");
  revalidatePath("/rete/giorno");
  const url = th.ok ? `/rete/posta/${th.threadId}` : "/rete/lavori";
  await notify(
    { order: orderId },
    (en) =>
      en
        ? { title: kind === "ritardo" ? "The supplier is running late" : kind === "arrivato" ? "The supplier is on site" : kind === "maltempo" ? "Bad weather: postpone the service?" : "Message from the supplier", body: alertTextEn(kind, minutes, note).replace(/^Message from the supplier:\s*/, ""), url }
        : { title: kind === "ritardo" ? "Il fornitore è in ritardo" : kind === "arrivato" ? "Il fornitore è sul posto" : kind === "maltempo" ? "Maltempo: servizio da rimandare?" : "Avviso dal fornitore", body: text.replace(/^Avviso dal fornitore:\s*/, ""), url },
    ALERT_URGENT.includes(kind) ? (en) => (en ? { subject: "Urgent message from the supplier", text: alertTextEn(kind, minutes, note) } : { subject: "Avviso urgente dal fornitore", text }) : undefined,
  );
  return { ok: true, text };
}

// «Servizio svolto» (o toglierlo): lo segna il fornitore, dal giorno del servizio
export async function setServiceDone(orderId: string, done: boolean): Promise<ActionResult> {
  if (!UUID.test(orderId)) return { ok: false, error: await serverErr("Servizio non trovato.") };
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  const supabase = await createClient();
  await ensureOrderThread(orderId);
  const { error } = await supabase.rpc("network_order_set_done", { p_id: orderId, p_done: done });
  if (error) return { ok: false, error: await serverErr(fieldMessage(error.message)) };
  refresh();
  revalidatePath("/rete/agenda");
  revalidatePath("/rete/home");
  revalidatePath("/rete/giorno");
  revalidatePath("/dashboard/trips", "layout");
  if (done) await notify({ order: orderId }, (en) => ({ title: en ? "Service completed" : "Servizio svolto", body: en ? "The supplier has marked the service as completed." : "Il fornitore ha segnato il servizio come svolto.", url: "/rete/lavori" }));
  return { ok: true };
}


// ---------------- Scheda charter delle barche (migrazione 0088) ----------------
const NOT_READY_CHARTER = "Serve l'aggiornamento del database (migrazione 0088, in Supabase → SQL Editor).";
const charterMessage = (m?: string) => (m && !/function|relation|schema cache|does not exist|permission denied|violates|check constraint/i.test(m) ? m : NOT_READY_CHARTER);

export async function getCharter(orderId: string): Promise<ActionResult<{ info: CharterInfo }>> {
  if (!UUID.test(orderId)) return { ok: false, error: await serverErr("Ordine non trovato.") };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_charter_get", { p_order: orderId });
  if (error) return { ok: false, error: await serverErr(charterMessage(error.message)) };
  if (!data) return { ok: false, error: await serverErr("Ordine non trovato.") };
  return { ok: true, info: data as CharterInfo };
}

// Compila o cambia la scheda: se l'ordine era confermato e le condizioni cambiano, l'altra parte deve riconfermare
export async function saveCharter(orderId: string, input: CharterInput): Promise<ActionResult<{ reconfirm: boolean }>> {
  if (!UUID.test(orderId)) return { ok: false, error: await serverErr("Ordine non trovato.") };
  const bad = checkCharter(input);
  if (bad) return { ok: false, error: await serverErr(bad) };
  const supabase = await createClient();
  await ensureOrderThread(orderId);
  const { data, error } = await supabase.rpc("network_charter_set", { p_order: orderId, p: charterPayload(input) });
  if (error) return { ok: false, error: await serverErr(charterMessage(error.message)) };
  const res = (data ?? {}) as { changed?: boolean; reconfirm?: boolean };
  refresh();
  revalidatePath("/rete/agenda");
  if (res.changed) {
    await orderEvent(orderId, res.reconfirm ? "Ha modificato la scheda charter: l'ordine va riconfermato." : "Ha compilato o aggiornato la scheda charter.");
    await notify({ order: orderId }, (en) =>
      en
        ? { title: res.reconfirm ? "Charter sheet changed: to be reconfirmed" : "Charter sheet updated", body: "Check ports, times, deposit and security deposit.", url: "/rete/lavori" }
        : { title: res.reconfirm ? "Scheda charter modificata: da riconfermare" : "Scheda charter aggiornata", body: "Controlla porti, orari, caparra e cauzione.", url: "/rete/lavori" });
  }
  return { ok: true, reconfirm: !!res.reconfirm };
}

// Il fornitore segna caparra e cauzione (promemoria: i soldi non passano da Grand Route)
export async function trackCharter(orderId: string, field: "deposit_received" | "caution_received" | "caution_returned", on: boolean): Promise<ActionResult> {
  if (!UUID.test(orderId) || !["deposit_received", "caution_received", "caution_returned"].includes(field)) return { ok: false, error: await serverErr("Dati non validi.") };
  const user = await getNetworkUser();
  if (!user) return { ok: false, error: await serverErr("Accedi di nuovo.") };
  const supabase = await createClient();
  await ensureOrderThread(orderId);
  const { error } = await supabase.rpc("network_charter_track", { p_order: orderId, p_field: field, p_on: on });
  if (error) return { ok: false, error: await serverErr(charterMessage(error.message)) };
  refresh();
  if (on) {
    await notify({ order: orderId }, (en) =>
      en
        ? { title: field === "deposit_received" ? "Deposit received" : field === "caution_received" ? "Security deposit received" : "Security deposit returned", body: "The supplier has recorded it on the charter sheet.", url: "/rete/lavori" }
        : { title: field === "deposit_received" ? "Caparra ricevuta" : field === "caution_received" ? "Cauzione ricevuta" : "Cauzione restituita", body: "Il fornitore l'ha segnato nella scheda charter.", url: "/rete/lavori" },
    );
  }
  return { ok: true };
}
