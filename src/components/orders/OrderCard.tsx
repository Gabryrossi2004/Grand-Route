"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CalendarClock, Check, ChevronDown, Clock, CloudRain, FileText, MapPin, Paperclip, Pencil, Plus, Trash2, Users, Utensils, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import Modal from "@/components/Modal";
import OrderForm from "@/components/orders/OrderForm";
import CharterCard from "@/components/orders/CharterCard";
import {
  addExtra,
  cancelOrder,
  confirmOrder,
  declineOrder,
  decideExtra,
  deleteExtra,
  receiptUrl,
  setPenalty,
  syncServiceCost,
  updateExtra,
} from "@/lib/actions/orders";
import {
  PHASES,
  baseAmount,
  billableBlock,
  extraDeadline,
  fmtDate,
  fmtDay,
  fmtMoney,
  orderTotal,
  todayRome,
  waitingForMe,
  type OrderExtra,
  type OrderRow,
} from "@/lib/orders/shared";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { useI18n } from "@/components/I18nProvider";
import { unitLabel } from "@/lib/orders/shared";
import { dietaryLabel as dietaryText } from "@/lib/orders/context";
import { ensureOrderThread } from "@/lib/actions/mail";
import { MessagesSquare } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { ORDERS_TEXTS } from "./orders.texts";

const btn = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50";
const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";
const MAX_RECEIPT = 10 * 1024 * 1024;
const RECEIPT_TYPES: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

type Result = { ok: true } | { ok: false; error: string };

function ExtraForm({ order, extra, onDone }: { order: OrderRow; extra?: OrderExtra; onDone: () => void }) {
  const t = useTexts(ORDERS_TEXTS);
  const { locale } = useI18n();
  const router = useRouter();
  const [kind, setKind] = useState<"servizio" | "spesa">(extra?.kind ?? "servizio");
  const [desc, setDesc] = useState(extra?.description ?? "");
  const [qty, setQty] = useState(String(extra?.quantity ?? 1));
  const [price, setPrice] = useState(extra ? String(extra.unit_price) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const q = Number(qty.replace(",", "."));
  const p = Number(price.replace(",", "."));
  const total = q > 0 && Number.isFinite(p) ? Math.round(q * p * 100) / 100 : null;
  const iAmBuyer = order.role === "buyer";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    start(async () => {
      let path: string | null = null;
      const f = file.current?.files?.[0];
      if (f && !extra) {
        const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
        if (!RECEIPT_TYPES[ext]) return setError(t("receiptType"));
        if (f.size > MAX_RECEIPT) return setError(t("receiptTooBig"));
        path = `${order.id}/${crypto.randomUUID()}.${ext}`;
        const up = await createClient().storage.from("network-orders").upload(path, f, { contentType: RECEIPT_TYPES[ext], upsert: false });
        if (up.error) return setError(t("receiptFail"));
      }
      const r = extra ? await updateExtra(extra.id, kind, desc, q, p) : await addExtra(order.id, kind, desc, q, p, path);
      if (!r.ok) return setError(r.error);
      router.refresh();
      onDone();
    });
  };

  return (
    <form onSubmit={submit} className="mt-3 rounded-xl border border-gr-line bg-white p-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["servizio", t("extraService"), t("extraServiceTip")],
            ["spesa", t("extraExpense"), t("extraExpenseTip")],
          ] as const
        ).map(([k, l, h]) => (
          <button key={k} type="button" onClick={() => setKind(k)} title={h} aria-pressed={kind === k} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${kind === k ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line text-gr-primary"}`}>
            {l}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-slate-500">{kind === "servizio" ? t("extraServiceHint") : t("extraExpenseHint")}</p>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-[1fr_5rem_8rem]">
        <input value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={300} required placeholder={t("description")} className={input} aria-label={t("description")} />
        <input value={qty} onChange={(e) => setQty(e.target.value)} inputMode="decimal" className={input} aria-label={t("quantity")} />
        <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" required placeholder={t("amount")} className={input} aria-label={t("amountPerUnit")} />
      </div>
      {!extra && (
        <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
          <Paperclip size={14} /> {t("receiptOptional")}
          <input ref={file} type="file" accept=".pdf,image/*" className="text-xs" />
        </label>
      )}
      <p className="mt-2 text-sm text-slate-700">
        {t("extraTotal")} <strong>{total != null ? fmtMoney(total, order.currency, locale) : "—"}</strong>
        {!iAmBuyer && total != null && total > 0 && <span className="text-slate-500">{t("clientHas3Days")}</span>}
      </p>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button disabled={pending} className={`${btn} bg-gr-primary text-white`}>{pending ? t("saving") : extra ? t("save") : t("addExtraBtn")}</button>
        <button type="button" onClick={onDone} className={`${btn} text-slate-600`}>{t("cancel")}</button>
      </div>
    </form>
  );
}

function ExtraRow({ order, e, me, run, pending }: { order: OrderRow; e: OrderExtra; me: string; run: (fn: () => Promise<Result>) => void; pending: boolean }) {
  const t = useTexts(ORDERS_TEXTS);
  const { locale } = useI18n();
  const [editing, setEditing] = useState(false);
  const [contesting, setContesting] = useState(false);
  const [note, setNote] = useState("");
  const mine = e.created_by === me;
  const total = Math.round(e.quantity * e.unit_price * 100) / 100;
  const deadline = extraDeadline(e);
  const canDecide = order.role === "buyer" && !mine && e.state === "proposta" && !order.invoice_id;
  const canEdit = mine && !order.invoice_id && (e.state !== "accettata" || order.role === "buyer");
  if (editing) return <ExtraForm order={order} extra={e} onDone={() => setEditing(false)} />;
  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm text-slate-800">
            {e.description}{" "}
            <span className="text-xs text-slate-500">
              · {e.kind === "spesa" ? t("expenseShort") : total < 0 ? t("discount") : t("extra")} · {e.quantity} × {fmtMoney(e.unit_price, order.currency, locale)}
            </span>
          </p>
          <p className="mt-0.5 text-xs">
            {e.state === "accettata" && <span className="font-medium text-emerald-700">{t("accepted")}</span>}
            {e.state === "proposta" && (
              <span className="font-medium text-amber-700">
                {t("pendingUntil", { who: order.role === "buyer" ? t("youCanDispute") : t("clientCanDispute"), date: deadline.toLocaleDateString(locale, { day: "numeric", month: "short" }) })}
              </span>
            )}
            {e.state === "contestata" && (
              <span className="font-medium text-red-700">{t("disputed")}{e.contest_note ? `: «${e.contest_note}»` : ""}{order.role === "seller" ? t("editOrRemove") : ""}</span>
            )}
            {e.receipt_path && (
              <button type="button" onClick={async () => { const r = await receiptUrl(e.receipt_path!); if (r.ok) window.open(r.url, "_blank", "noopener"); }} className="ml-2 inline-flex items-center gap-1 text-gr-primary underline">
                <Paperclip size={12} /> {t("receipt")}
              </button>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <span className={`text-sm font-semibold ${total < 0 ? "text-emerald-700" : "text-slate-800"}`}>{fmtMoney(total, order.currency, locale)}</span>
          {canEdit && (
            <>
              <button type="button" onClick={() => setEditing(true)} className="rounded-md p-1.5 text-slate-400 hover:text-gr-primary" aria-label={t("editExtra")}><Pencil size={14} /></button>
              <button type="button" disabled={pending} onClick={() => run(() => deleteExtra(e.id))} className="rounded-md p-1.5 text-slate-400 hover:text-red-600" aria-label={t("removeExtra")}><Trash2 size={14} /></button>
            </>
          )}
        </div>
      </div>
      {canDecide && !contesting && (
        <div className="mt-2 flex gap-2">
          <button type="button" disabled={pending} onClick={() => run(() => decideExtra(e.id, order.id, true, ""))} className={`${btn} bg-emerald-600 py-1.5 text-white`}><Check size={14} /> {t("accept")}</button>
          <button type="button" disabled={pending} onClick={() => setContesting(true)} className={`${btn} border border-gr-line py-1.5 text-slate-700`}>{t("dispute")}</button>
        </div>
      )}
      {contesting && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={300} placeholder={t("whyDispute")} className={`${input} max-w-sm`} />
          <button type="button" disabled={pending} onClick={() => run(() => decideExtra(e.id, order.id, false, note))} className={`${btn} bg-[#b0413e] py-1.5 text-white`}>{t("sendDispute")}</button>
          <button type="button" onClick={() => setContesting(false)} className={`${btn} py-1.5 text-slate-600`}>{t("cancel")}</button>
        </div>
      )}
    </li>
  );
}

export default function OrderCard({ order, me, invoiceBase, defaultOpen = false, inThread = false }: { order: OrderRow; me: string; invoiceBase: string; defaultOpen?: boolean; inThread?: boolean }) {
  const t = useTexts(ORDERS_TEXTS);
  const { lang, locale } = useI18n();
  const mailBase = invoiceBase.startsWith("/dashboard") ? "/dashboard/posta" : "/rete/posta";
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [addingExtra, setAddingExtra] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelAsk, setCancelAsk] = useState(false);
  const [penaltyEdit, setPenaltyEdit] = useState<string | null>(null);

  const run = (fn: () => Promise<Result>, done?: string) =>
    start(async () => {
      setError(null);
      setInfo(null);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else {
        if (done) setInfo(done);
        router.refresh();
      }
    });

  const o = order;
  const today = todayRome();
  const phase = PHASES[o.phase];
  const total = orderTotal(o);
  const pendingExtras = o.extras.filter((e) => e.state === "proposta").reduce((s, e) => s + e.quantity * e.unit_price, 0);
  const waiting = waitingForMe(o, me);
  const waitingOther = o.status === "richiesto" && o.phase === "da_confermare" && o.last_edit_by === me;
  const open_ = o.status === "richiesto" || o.status === "confermato";
  const beforeService = today <= o.service_date;
  const canEdit = open_ && !o.invoice_id && beforeService;
  const canCancel = open_ && !o.invoice_id && beforeService;
  const willPay = o.role === "buyer" && o.status === "confermato" && today > o.free_until;
  const penaltyPreview = Math.round(baseAmount(o) * o.penalty_pct) / 100;
  const block = o.role === "seller" ? billableBlock(o, lang, locale) : null;
  const neverConfirmed = o.phase === "svolto" && !o.confirmed_at;

  return (
    <article className={`rounded-2xl border bg-white shadow-sm ${waiting ? "border-gr-accent-strong" : "border-gr-line"}`}>
      <button type="button" onClick={() => setOpen((v) => !v)} className={`flex w-full items-start gap-3 p-4 text-left ${open ? "rounded-t-2xl" : "rounded-2xl"}`} aria-expanded={open}>
        <div className="w-14 shrink-0 rounded-xl bg-gr-cream py-1.5 text-center">
          <p className="text-[11px] font-semibold uppercase text-gr-muted-3">{new Date(`${o.service_date}T12:00:00Z`).toLocaleDateString(locale, { month: "short", timeZone: "UTC" })}</p>
          <p className="text-xl font-semibold leading-none text-gr-primary">{Number(o.service_date.slice(8, 10))}</p>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${phase.tone}`}>{waiting ? t("yourTurn") : t(`ph_${o.phase}` as const)}</span>
            {o.invoice_number && <span className="text-xs text-slate-500">{t("invoiceN", { n: o.invoice_number })}</span>}
            {neverConfirmed && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{t("neverConfirmed")}</span>}
          </div>
          <p className="mt-1 line-clamp-2 text-base font-semibold text-slate-900">{o.title}</p>
          <p className="truncate text-sm text-slate-500">
            {o.role === "seller" ? t("forWho") : t("fromWho")}
            {o.counterpart_name} · {kindLabelIn(o.counterpart_kind, lang)}
            {o.start_time ? t("atTime", { time: o.start_time.slice(0, 5) }) : ""}
            {o.end_date && o.end_date !== o.service_date ? t("untilDate", { date: fmtDate(o.end_date, { day: "numeric", month: "short" }, locale) }) : ""}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-base font-semibold text-gr-primary">{fmtMoney(total, o.currency, locale)}</p>
          {pendingExtras !== 0 && <p className="text-xs text-amber-700">{t("pendingAmount", { amount: fmtMoney(pendingExtras, o.currency, locale) })}</p>}
          <ChevronDown size={16} className={`ml-auto mt-1 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
        </div>
      </button>

      {open && (
        <div className="border-t border-gr-sand px-4 pb-4 pt-3">
          <div className="grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <p className="flex items-center gap-2"><CalendarClock size={15} className="text-gr-accent-strong" /> {fmtDay(o.service_date, locale)}{o.end_date && o.end_date !== o.service_date ? ` → ${fmtDay(o.end_date, locale)}` : ""}{o.start_time ? t("atTimeComma", { time: o.start_time.slice(0, 5) }) : ""}</p>
            {o.place && <p className="flex items-center gap-2"><MapPin size={15} className="text-gr-accent-strong" /> {o.place}</p>}
            {o.pax && <p className="flex items-center gap-2"><Users size={15} className="text-gr-accent-strong" /> {t("peopleN", { n: o.pax })}{o.lead_name ? t("leadRef", { name: o.lead_name }) : ""}</p>}
            {o.reference && <p className="flex items-center gap-2"><FileText size={15} className="text-gr-accent-strong" /> {o.reference}</p>}
            <p className="flex items-center gap-2"><Clock size={15} className="text-gr-accent-strong" /> {o.quantity} {unitLabel(o.unit, lang)} × {fmtMoney(o.unit_price, o.currency, locale)} = {fmtMoney(baseAmount(o), o.currency, locale)} <span className="text-slate-400">{t("plusVat")}</span></p>
            {open_ && beforeService && (
              <p className="text-xs text-slate-500 sm:col-span-2">
                {t("freeCancelUntil", { date: fmtDate(o.free_until, undefined, locale), pct: o.penalty_pct, amount: fmtMoney(penaltyPreview, o.currency, locale) })}
              </p>
            )}
            {o.trip_id && (
              <p className="text-sm sm:col-span-2">
                {t("tripLabel")} <Link href={`/dashboard/trips/${o.trip_id}`} className="font-medium text-gr-primary underline">{o.trip_title}</Link>
                {o.service_net_cost != null && <span className="text-slate-500">{t("costInTrip", { amount: fmtMoney(o.service_net_cost, undefined, locale) })}</span>}
              </p>
            )}
          </div>
          {o.dietary && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-gr-accent-strong bg-[#fff8ea] p-3 text-sm text-slate-800">
              <Utensils size={16} className="mt-0.5 shrink-0 text-[#9a6412]" aria-hidden />
              <span><strong>{t("dietaryLabel")}</strong> {dietaryText(o.dietary, lang)}</span>
            </p>
          )}
          {o.weather_policy && (
            <p className="mt-2 flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-sm text-slate-800">
              <CloudRain size={16} className="mt-0.5 shrink-0 text-sky-700" aria-hidden />
              <span><strong>{t("weatherLabel")}</strong> {o.weather_policy}</span>
            </p>
          )}
          {o.details && <p className="mt-3 whitespace-pre-line rounded-xl bg-gr-cream p-3 text-sm text-slate-700">{o.details}</p>}
          <CharterCard order={o} />
          {o.status === "rifiutato" && <p className="mt-3 text-sm text-slate-600">{t("declined")}{o.decline_reason ? `: «${o.decline_reason}»` : "."}</p>}
          {o.phase === "penale" && (
            <div className="mt-3 rounded-xl bg-orange-50 p-3 text-sm text-orange-900">
              {t("cancelledLate", { date: fmtDate(o.cancelled_at, undefined, locale) })} <strong>{fmtMoney(o.penalty_amount ?? 0, o.currency, locale)}</strong>.
              {o.role === "seller" && !o.invoice_id && (
                penaltyEdit === null ? (
                  <button type="button" onClick={() => setPenaltyEdit(String(o.penalty_amount ?? 0))} className="ml-2 font-medium underline">{t("reducePenalty")}</button>
                ) : (
                  <span className="mt-2 flex flex-wrap items-center gap-2">
                    <input value={penaltyEdit} onChange={(e) => setPenaltyEdit(e.target.value)} inputMode="decimal" className="w-28 rounded-lg border border-orange-200 px-2 py-1" aria-label={t("newPenalty")} />
                    <button type="button" disabled={pending} onClick={() => run(() => setPenalty(o.id, Number(penaltyEdit.replace(",", "."))), t("penaltyUpdated"))} className={`${btn} bg-orange-600 py-1.5 text-white`}>{t("save")}</button>
                    <button type="button" onClick={() => setPenaltyEdit(null)} className="text-sm underline">{t("cancel")}</button>
                  </span>
                )
              )}
            </div>
          )}
          {o.phase === "annullato" && <p className="mt-3 text-sm text-slate-600">{t("cancelledFree", { date: fmtDate(o.cancelled_at, undefined, locale) })}</p>}
          {neverConfirmed && (
            <p className="mt-3 flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {t("neverConfirmedLong", { who: o.last_edit_by === me ? o.counterpart_name : t("you") })}
            </p>
          )}

          {/* Variazioni */}
          {(o.extras.length > 0 || (open_ && !o.invoice_id)) && (
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t("priceVariations")}</p>
              {o.extras.length > 0 && (
                <ul className="divide-y divide-gr-sand">
                  {o.extras.map((e) => (
                    <ExtraRow key={e.id} order={o} e={e} me={me} run={run} pending={pending} />
                  ))}
                </ul>
              )}
              {open_ && !o.invoice_id && (addingExtra ? (
                <ExtraForm order={o} onDone={() => setAddingExtra(false)} />
              ) : (
                <button type="button" onClick={() => setAddingExtra(true)} className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-gr-primary underline">
                  <Plus size={14} /> {t("addVariation")}
                </button>
              ))}
            </div>
          )}

          {block && o.phase === "svolto" && <p className="mt-3 text-xs text-slate-500">{t("notBillableYet", { why: block })}</p>}

          {/* Azioni */}
          <div className="mt-4 flex flex-wrap gap-2">
            {waiting && !declining && (
              <>
                <button type="button" disabled={pending} onClick={() => run(() => confirmOrder(o.id), t("confirmed"))} className={`${btn} bg-emerald-600 text-white`}><Check size={16} /> {t("confirm")}</button>
                <button type="button" disabled={pending} onClick={() => setDeclining(true)} className={`${btn} border border-gr-line text-slate-700`}><X size={16} /> {t("decline")}</button>
              </>
            )}
            {canEdit && !editing && (
              <button type="button" onClick={() => setEditing(true)} className={`${btn} border border-gr-line text-gr-primary`}><Pencil size={15} /> {waiting ? t("proposeChange") : t("edit")}</button>
            )}
            {canCancel && !cancelAsk && (
              <button type="button" onClick={() => setCancelAsk(true)} className={`${btn} text-[#b0413e]`}>{waitingOther ? t("withdraw") : t("cancelService")}</button>
            )}
            {!inThread && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    setError(null);
                    const r = await ensureOrderThread(o.id);
                    if (!r.ok) setError(r.error);
                    else router.push(`${mailBase}/${r.threadId}`);
                  })
                }
                className={`${btn} border border-gr-line text-gr-primary`}
              >
                <MessagesSquare size={15} /> {t("conversation")}
              </button>
            )}
            {o.invoice_id && (
              <Link href={`${invoiceBase}/${o.invoice_id}`} className={`${btn} border border-gr-line text-gr-primary`}><FileText size={15} /> {t("openInvoice")}</Link>
            )}
            {o.role === "buyer" && o.invoice_id && o.buyer_service_id && o.invoice_status !== "bozza" && (
              <button type="button" disabled={pending} onClick={() => run(() => syncServiceCost(o.id), t("costSynced"))} className={`${btn} border border-gr-line text-slate-700`}>
                {t("copyInvoiced")}
              </button>
            )}
          </div>
          {waitingOther && <p className="mt-2 text-xs text-slate-500">{t("waitingConfirmOf", { name: o.counterpart_name })}</p>}

          {declining && (
            <div className="mt-3 flex flex-wrap gap-2">
              <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder={t("declineReason")} className={`${input} max-w-md`} />
              <button type="button" disabled={pending} onClick={() => run(() => declineOrder(o.id, reason), t("declinedDone"))} className={`${btn} bg-[#b0413e] text-white`}>{t("decline")}</button>
              <button type="button" onClick={() => setDeclining(false)} className={`${btn} text-slate-600`}>{t("back")}</button>
            </div>
          )}
          {cancelAsk && (
            <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              {willPay ? (
                <p>{t("freeCancelOver", { date: fmtDate(o.free_until, undefined, locale) })} <strong>{fmtMoney(penaltyPreview, o.currency, locale)}</strong> ({o.penalty_pct}%).</p>
              ) : o.role === "buyer" ? (
                <p>{t("cancelInTime")}</p>
              ) : (
                <p>{t("sellerCancels")}</p>
              )}
              <div className="mt-2 flex gap-2">
                <button type="button" disabled={pending} onClick={() => run(async () => { const r = await cancelOrder(o.id); setCancelAsk(false); return r.ok ? { ok: true } : r; }, t("cancelledDone"))} className={`${btn} bg-[#b0413e] text-white`}>{t("yesCancel")}</button>
                <button type="button" onClick={() => setCancelAsk(false)} className={`${btn} text-slate-700`}>{t("no")}</button>
              </div>
            </div>
          )}
          {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {info && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{info}</p>}
        </div>
      )}

      {editing && (
        <Modal title={t("editOrder")} onClose={() => setEditing(false)} wide>
          <OrderForm
            mode="edit"
            role={o.role}
            orderId={o.id}
            fixedCounterpart={{ id: o.counterpart, name: o.counterpart_name, kind: o.counterpart_kind }}
            initial={{
              title: o.title,
              details: o.details ?? "",
              service_date: o.service_date,
              end_date: o.end_date ?? "",
              start_time: o.start_time ?? "",
              place: o.place ?? "",
              pax: o.pax ? String(o.pax) : "",
              reference: o.reference ?? "",
              lead_name: o.lead_name ?? "",
              quantity: String(o.quantity),
              unit: o.unit,
              unit_price: String(o.unit_price),
              currency: o.currency,
              free_cancel_days: String(o.free_cancel_days),
              penalty_pct: String(o.penalty_pct),
              dietary: o.dietary ?? "",
              weather_policy: o.weather_policy ?? "",
            }}
            onDone={() => setEditing(false)}
          />
        </Modal>
      )}
    </article>
  );
}
