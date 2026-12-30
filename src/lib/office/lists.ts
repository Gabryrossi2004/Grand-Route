import type { SupabaseClient } from "@supabase/supabase-js";
import { SALES_TEXTS } from "@/components/sales/sales.texts";
import { fetchAll } from "@/lib/fetchAll";
import type { Lang } from "@/lib/i18n";
import { commission } from "@/lib/quickQuote";
import { loadQuotes } from "@/lib/salesData";
import type { Quote } from "@/lib/salesPhase";
import { budgetTotal, MONEY_COLUMNS, tripFigures, type MoneyRow } from "@/lib/tripMoney";
import type { Trip, TripPayment } from "@/lib/types";
import { excelFile, type Column } from "./excel";
import type { OFFICE_TEXTS } from "./office.texts";

// Gli elenchi dell'agenzia in Excel. Si leggono con i permessi di chi li chiede e solo della sua agenzia.
// Dei clienti escono nome, contatti e viaggi: documenti, codice fiscale, nascita e indirizzo sono cifrati nel database e
// restano sul sito, perché un file scaricato si può perdere o inoltrare.

export const LISTS = ["clienti", "viaggi", "preventivi", "pagamenti"] as const;
export type ListName = (typeof LISTS)[number];
export const isList = (v: unknown): v is ListName => typeof v === "string" && (LISTS as readonly string[]).includes(v);

type T = (key: keyof typeof OFFICE_TEXTS) => string;
export type ListInput = { supabase: SupabaseClient; companyId: string; agency: string; people: Map<string, string>; today: string; lang: Lang; t: T };

type ClientRow = { id: string; full_name: string; email: string | null; phone: string | null; created_at: string };
type TripRow = Trip & { trip_days?: { count: number }[] };

const clientsOf = (s: SupabaseClient, companyId: string) =>
  fetchAll<ClientRow>((from, to) => s.from("clients").select("id, full_name, email, phone, created_at").eq("owner_id", companyId).order("full_name").order("id").range(from, to));
const day = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" }) : null);

async function clients(i: ListInput): Promise<Buffer> {
  const { t } = i;
  const [rows, trips] = await Promise.all([
    clientsOf(i.supabase, i.companyId),
    fetchAll<{ client_id: string; start_date: string | null }>((from, to) => i.supabase.from("trips").select("client_id, start_date").eq("owner_id", i.companyId).not("client_id", "is", null).order("id").range(from, to)),
  ]);
  const starts = new Map<string, (string | null)[]>();
  for (const trip of trips) starts.set(trip.client_id, [...(starts.get(trip.client_id) ?? []), trip.start_date]);
  const dates = (id: string) => (starts.get(id) ?? []).filter((d): d is string => Boolean(d)).sort();
  const columns: Column<ClientRow>[] = [
    { title: t("name"), width: 30, value: (c) => c.full_name },
    { title: t("email"), width: 32, value: (c) => c.email },
    { title: t("phone"), width: 20, value: (c) => c.phone },
    { title: t("trips"), kind: "number", value: (c) => starts.get(c.id)?.length ?? 0 },
    { title: t("nextTrip"), kind: "date", value: (c) => dates(c.id).find((d) => d >= i.today) },
    { title: t("lastTrip"), kind: "date", value: (c) => dates(c.id).filter((d) => d < i.today).at(-1) },
    { title: t("since"), kind: "date", value: (c) => day(c.created_at) },
  ];
  return excelFile({ name: t("sheet_clienti"), agency: i.agency, columns, rows, totalLabel: t("total"), lang: i.lang });
}

async function trips(i: ListInput): Promise<Buffer> {
  const { t } = i;
  const [rows, people, moneyRows, income] = await Promise.all([
    fetchAll<TripRow>((from, to) => i.supabase.from("trips").select("*, trip_days(count)").eq("owner_id", i.companyId).order("start_date", { ascending: false, nullsFirst: true }).order("id").range(from, to)),
    clientsOf(i.supabase, i.companyId),
    fetchAll<MoneyRow>((from, to) => i.supabase.from("trip_money").select(MONEY_COLUMNS).eq("owner_id", i.companyId).order("trip_id").range(from, to)),
    fetchAll<{ trip_id: string; amount: number }>((from, to) =>
      i.supabase.from("trip_payments").select("trip_id, amount, trips!inner(owner_id)").eq("trips.owner_id", i.companyId).eq("direction", "incasso").not("paid_date", "is", null).order("id").range(from, to)),
  ]);
  const names = new Map(people.map((c) => [c.id, c.full_name]));
  const money = new Map(moneyRows.map((m) => [m.trip_id, m]));
  const received = new Map<string, number>();
  for (const p of income) received.set(p.trip_id, (received.get(p.trip_id) ?? 0) + Number(p.amount));
  const figures = new Map(rows.map((trip) => [trip.id, tripFigures(trip, money.get(trip.id))]));
  const columns: Column<TripRow>[] = [
    { title: t("trip"), width: 36, value: (r) => r.title },
    { title: t("code"), width: 12, value: (r) => r.code },
    { title: t("client"), value: (r) => (r.client_id ? names.get(r.client_id) : null) },
    { title: t("destination"), value: (r) => r.destination },
    { title: t("start"), kind: "date", value: (r) => r.start_date },
    { title: t("end"), kind: "date", value: (r) => r.end_date },
    { title: t("days"), kind: "number", value: (r) => r.trip_days?.[0]?.count },
    { title: t("stage"), width: 13, value: (r) => t(r.itinerary_stage === "finale" ? "stage_finale" : "stage_preliminare") },
    { title: t("published"), width: 12, value: (r) => t(r.is_published ? "yes" : "no") },
    ...(i.people.size ? [{ title: t("assigned"), width: 20, value: (r: TripRow) => (r.assigned_to ? i.people.get(r.assigned_to) : null) }] : []),
    { title: t("budget"), kind: "money", value: (r) => budgetTotal(money.get(r.id)) },
    { title: t("net"), kind: "money", sum: true, value: (r) => figures.get(r.id)!.net },
    { title: t("gross"), kind: "money", sum: true, value: (r) => figures.get(r.id)!.gross },
    { title: t("commission"), kind: "money", sum: true, value: (r) => commission(figures.get(r.id)!) },
    { title: t("received"), kind: "money", sum: true, value: (r) => received.get(r.id) },
  ];
  return excelFile({ name: t("sheet_viaggi"), agency: i.agency, columns, rows, totalLabel: t("total"), lang: i.lang });
}

async function quotes(i: ListInput): Promise<Buffer> {
  const { t } = i;
  // le letture comuni, se il database non risponde, danno un elenco vuoto: qui sembrerebbe un file giusto senza preventivi
  const { error } = await i.supabase.from("trips").select("id", { count: "exact", head: true }).eq("owner_id", i.companyId);
  if (error) throw new Error(error.message);
  const { quotes: rows } = await loadQuotes(i.supabase, i.companyId, i.today);
  const order = ["da_inviare", "inviato", "trattativa", "vinto", "perso"];
  rows.sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase) || a.since.localeCompare(b.since));
  const columns: Column<Quote>[] = [
    { title: t("trip"), width: 36, value: (q) => q.title },
    { title: t("client"), value: (q) => q.client },
    { title: t("destination"), value: (q) => q.destination },
    { title: t("phase"), width: 17, value: (q) => t(`phase_${q.phase}`) },
    { title: t("phaseSince"), kind: "date", value: (q) => day(q.since) },
    { title: t("callOn"), kind: "date", value: (q) => q.callOn },
    { title: t("start"), kind: "date", value: (q) => q.start },
    { title: t("end"), kind: "date", value: (q) => q.end },
    ...(i.people.size ? [{ title: t("assigned"), width: 20, value: (q: Quote) => (q.assignedTo ? i.people.get(q.assignedTo) : null) }] : []),
    { title: t("budget"), kind: "money", value: (q) => q.budget },
    { title: t("gross"), kind: "money", sum: true, value: (q) => q.price },
    { title: t("reason"), width: 30, value: (q) => (q.phase === "perso" && q.lostReason ? SALES_TEXTS[`reason_${q.lostReason}`][i.lang] : null) },
    { title: t("note"), width: 36, value: (q) => q.note },
  ];
  return excelFile({ name: t("sheet_preventivi"), agency: i.agency, columns, rows, totalLabel: t("total"), lang: i.lang });
}

type PaymentRow = TripPayment & { trips: { title: string; client_id: string | null } };

async function payments(i: ListInput): Promise<Buffer> {
  const { t } = i;
  const [rows, people] = await Promise.all([
    fetchAll<PaymentRow>((from, to) => i.supabase.from("trip_payments").select("*, trips!inner(title, client_id, owner_id)").eq("trips.owner_id", i.companyId).order("due_date", { ascending: true, nullsFirst: false }).order("id").range(from, to)),
    clientsOf(i.supabase, i.companyId),
  ]);
  const names = new Map(people.map((c) => [c.id, c.full_name]));
  const incoming = (p: PaymentRow) => p.direction === "incasso";
  // entrate e uscite in due colonne: in una sola, la somma mescolerebbe i soldi dei clienti con quelli dei fornitori
  const columns: Column<PaymentRow>[] = [
    { title: t("trip"), width: 36, value: (p) => p.trips.title },
    { title: t("client"), value: (p) => (p.trips.client_id ? names.get(p.trips.client_id) : null) },
    { title: t("description"), width: 30, value: (p) => p.notes },
    { title: t("due"), kind: "date", value: (p) => p.due_date },
    { title: t("paid"), kind: "date", value: (p) => p.paid_date },
    { title: t("state"), width: 13, value: (p) => t(p.paid_date ? "state_paid" : p.due_date && p.due_date < i.today ? "state_late" : "state_open") },
    { title: t("kind_incasso"), kind: "money", sum: true, value: (p) => (incoming(p) ? p.amount : null) },
    { title: t("kind_pagamento"), kind: "money", sum: true, value: (p) => (incoming(p) ? null : p.amount) },
  ];
  return excelFile({ name: t("sheet_pagamenti"), agency: i.agency, columns, rows, totalLabel: t("total"), lang: i.lang });
}

export const buildList = (name: ListName, input: ListInput): Promise<Buffer> => ({ clienti: clients, viaggi: trips, preventivi: quotes, pagamenti: payments })[name](input);
