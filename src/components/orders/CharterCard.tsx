"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Anchor, Check, ChevronDown, Loader2, Pencil } from "lucide-react";
import DateField from "@/components/DateField";
import { getCharter, saveCharter, trackCharter } from "@/lib/actions/orders";
import { FUEL_LABELS, FUEL_OPTIONS, charterInput, depositAmount, type CharterInfo, type CharterInput } from "@/lib/charter";
import { fmtDate, fmtMoney, orderTotal, type OrderRow } from "@/lib/orders/shared";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { INVOICES_TEXTS } from "./invoices.texts";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const label = "mb-1 block text-sm font-medium text-slate-700";

// Scheda charter di un ordine di barche: le due parti la compilano insieme (porti e orari, imbarcazione, carburante,
// incluso/escluso, itinerario, caparra e cauzione). Il fornitore segna quando riceve e restituisce caparra e cauzione.
export default function CharterCard({ order, initialInfo }: { order: OrderRow; initialInfo?: CharterInfo }) {
  const t = useTexts(INVOICES_TEXTS);
  const { locale } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(!!initialInfo);
  const [info, setInfo] = useState<CharterInfo | null>(initialInfo ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editing, setEditing] = useState(!!initialInfo && !initialInfo.exists && initialInfo.can_edit);
  const [f, setF] = useState<CharterInput | null>(initialInfo && !initialInfo.exists ? charterInput(initialInfo) : null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const visible = order.seller_kind === "barche" && (order.status === "richiesto" || order.status === "confermato" || !!order.has_charter);

  useEffect(() => {
    if (!open || info || !visible) return;
    let alive = true;
    getCharter(order.id).then((r) => {
      if (!alive) return;
      if (!r.ok) return setLoadError(r.error);
      setInfo(r.info);
      // se non c'è ancora una scheda, si parte subito dal modulo (con le condizioni abituali del fornitore)
      if (!r.info.exists && r.info.can_edit) {
        setF(charterInput(r.info));
        setEditing(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [open, info, visible, order.id]);

  if (!visible) return null;
  const c = info?.charter ?? null;
  const total = orderTotal(order);
  const set = (k: keyof CharterInput) => (v: string) => setF((x) => (x ? { ...x, [k]: v } : x));
  const depPct = f?.deposit_pct ? Number(f.deposit_pct.replace(",", ".")) : null;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f) return;
    setError(null);
    start(async () => {
      const r = await saveCharter(order.id, f);
      if (!r.ok) return setError(r.error);
      const g = await getCharter(order.id);
      if (g.ok) setInfo(g.info);
      setEditing(false);
      setNote(r.reconfirm ? t("charterSavedReconfirm") : t("charterSaved"));
      router.refresh();
    });
  };

  const track = (field: "deposit_received" | "caution_received" | "caution_returned", on: boolean) =>
    start(async () => {
      setError(null);
      const r = await trackCharter(order.id, field, on);
      if (!r.ok) return setError(r.error);
      const g = await getCharter(order.id);
      if (g.ok) setInfo(g.info);
      router.refresh();
    });

  const row = (k: string, v: React.ReactNode) =>
    v ? (
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{k}</dt>
        <dd className="mt-0.5 whitespace-pre-line break-words text-slate-800">{v}</dd>
      </div>
    ) : null;
  const stamp = (v: string | null) => (v ? new Date(v).toLocaleDateString(locale, { day: "numeric", month: "short" }) : null);

  return (
    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/50">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2.5 p-3 text-left">
        <Anchor size={17} className="shrink-0 text-sky-800" aria-hidden />
        <span className="min-w-0 flex-1 text-sm font-semibold text-gr-primary">{t("charterSheet")}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${order.has_charter ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
          {order.has_charter ? t("filled") : t("toFill")}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div className="border-t border-sky-200 px-3 pb-3 pt-3 text-sm">
          {!info && !loadError && <p className="flex items-center gap-2 text-slate-500"><Loader2 size={15} className="animate-spin" aria-hidden /> {t("loadingSheet")}</p>}
          {loadError && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{loadError}</p>}
          {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-red-700" role="alert">{error}</p>}
          {note && !editing && <p className="mb-2 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800" role="status">{note}</p>}

          {info && editing && f ? (
            <form onSubmit={save} className="space-y-4">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("embarkDisembark")}</legend>
                <div><label className={label} htmlFor="ch-ep">{t("embarkPort")}</label><input id="ch-ep" value={f.embark_port} onChange={(e) => set("embark_port")(e.target.value)} maxLength={120} className={input} /></div>
                <div><label className={label} htmlFor="ch-et">{t("embarkTime")}</label><input id="ch-et" type="time" value={f.embark_time} onChange={(e) => set("embark_time")(e.target.value)} className={input} /></div>
                <div><label className={label} htmlFor="ch-dp">{t("disembarkPort")}</label><input id="ch-dp" value={f.disembark_port} onChange={(e) => set("disembark_port")(e.target.value)} maxLength={120} className={input} /></div>
                <div><label className={label} htmlFor="ch-dt">{t("disembarkTime")}</label><input id="ch-dt" type="time" value={f.disembark_time} onChange={(e) => set("disembark_time")(e.target.value)} className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("boatFuel")}</legend>
                <div><label className={label} htmlFor="ch-bn">{t("boat")}</label><input id="ch-bn" value={f.boat_name} onChange={(e) => set("boat_name")(e.target.value)} maxLength={80} placeholder={t("boatPh")} className={input} /></div>
                <div><label className={label} htmlFor="ch-cr">{t("crew")}</label><input id="ch-cr" value={f.crew} onChange={(e) => set("crew")(e.target.value)} maxLength={120} placeholder={t("crewPh")} className={input} /></div>
                <div>
                  <label className={label} htmlFor="ch-fp">{t("fuel")}</label>
                  <select id="ch-fp" value={f.fuel_policy} onChange={(e) => set("fuel_policy")(e.target.value)} className={input}>
                    <option value="">{t("tbd")}</option>
                    {FUEL_OPTIONS.map((o) => <option key={o} value={o}>{t(`fuel_${o as "incluso" | "a_consumo" | "pieno_pieno"}` as const)}</option>)}
                  </select>
                </div>
                <div><label className={label} htmlFor="ch-fn">{t("fuelNote")}</label><input id="ch-fn" value={f.fuel_note} onChange={(e) => set("fuel_note")(e.target.value)} maxLength={200} className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-rq">{t("requirementsLabel")}</label><input id="ch-rq" value={f.requirements} onChange={(e) => set("requirements")(e.target.value)} maxLength={300} placeholder={t("requirementsPh")} className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("whatsIncluded")}</legend>
                <div><label className={label} htmlFor="ch-in">{t("included")}</label><textarea id="ch-in" rows={3} value={f.included} onChange={(e) => set("included")(e.target.value)} maxLength={600} placeholder={t("includedPh")} className={input} /></div>
                <div><label className={label} htmlFor="ch-ex">{t("excluded")}</label><textarea id="ch-ex" rows={3} value={f.excluded} onChange={(e) => set("excluded")(e.target.value)} maxLength={600} placeholder={t("excludedPh")} className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-it">{t("itinerary")}</label><textarea id="ch-it" rows={4} value={f.itinerary} onChange={(e) => set("itinerary")(e.target.value)} maxLength={2000} placeholder={t("itineraryPh")} className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("depositBalance")}</legend>
                <div>
                  <label className={label} htmlFor="ch-dep">{t("depositPct")}</label>
                  <input id="ch-dep" inputMode="numeric" value={f.deposit_pct} onChange={(e) => set("deposit_pct")(e.target.value)} className={input} />
                  {depPct != null && Number.isFinite(depPct) && <p className="mt-1 text-xs text-slate-500"><Bold text={t("depositAbout", { a: fmtMoney(depositAmount(total, depPct) ?? 0, order.currency, locale), t: fmtMoney(total, order.currency, locale) })} /></p>}
                </div>
                <div><label className={label} htmlFor="ch-dd">{t("depositDue")}</label><DateField id="ch-dd" name="deposit_due" value={f.deposit_due} onChange={set("deposit_due")} className={input} /></div>
                <div><label className={label} htmlFor="ch-bd">{t("balanceDue")}</label><DateField id="ch-bd" name="balance_due" value={f.balance_due} onChange={set("balance_due")} className={input} /></div>
                <div><label className={label} htmlFor="ch-ca">{t("cautionAmount")}</label><input id="ch-ca" inputMode="decimal" value={f.caution_amount} onChange={(e) => set("caution_amount")(e.target.value)} className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-cn">{t("cautionHow")}</label><input id="ch-cn" value={f.caution_note} onChange={(e) => set("caution_note")(e.target.value)} maxLength={300} placeholder={t("cautionPh")} className={input} /></div>
              </fieldset>

              <p className="text-xs text-slate-500">
                {t("charterReconfirm")}
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gr-primary px-5 text-sm font-semibold text-white disabled:opacity-60">
                  {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} {t("saveSheet")}
                </button>
                {info.exists && <button type="button" onClick={() => { setEditing(false); setError(null); }} className="min-h-11 rounded-xl border border-gr-line bg-white px-4 text-sm font-semibold text-gr-primary">{t("cancel")}</button>}
              </div>
            </form>
          ) : info && c ? (
            <div className="space-y-4">
              <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {row(t("embark"), [c.embark_port, c.embark_time ? t("atTime", { time: c.embark_time.slice(0, 5) }) : null].filter(Boolean).join(" · "))}
                {row(t("disembark"), [c.disembark_port, c.disembark_time ? t("atTime", { time: c.disembark_time.slice(0, 5) }) : null].filter(Boolean).join(" · "))}
                {row(t("boat"), c.boat_name)}
                {row(t("crew"), c.crew)}
                {row(t("fuel"), [c.fuel_policy && c.fuel_policy in FUEL_LABELS ? t(`fuel_${c.fuel_policy as "incluso" | "a_consumo" | "pieno_pieno"}` as const) : null, c.fuel_note].filter(Boolean).join(" — "))}
                {row(t("requirements"), c.requirements)}
                {row(t("included"), c.included)}
                {row(t("excluded"), c.excluded)}
                {row(t("itinerary"), c.itinerary)}
              </dl>
              <div className="rounded-lg bg-white p-3">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("payments")}</p>
                <ul className="space-y-2">
                  <li>
                    <span className="block">
                      <strong>{t("deposit")}</strong>{" "}
                      {c.deposit_pct != null ? `${c.deposit_pct}% (${fmtMoney(depositAmount(total, c.deposit_pct) ?? 0, order.currency, locale)})` : t("tbdLower")}
                      {c.deposit_due ? t("byDate", { date: fmtDate(c.deposit_due, undefined, locale) }) : ""}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {c.deposit_received_at ? <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{t("receivedOn", { date: stamp(c.deposit_received_at) ?? "" })}</span> : <span className="text-xs text-slate-500">{t("notReceived")}</span>}
                    {info.is_seller && order.status === "confermato" && (
                      <button type="button" disabled={pending} onClick={() => track("deposit_received", !c.deposit_received_at)} className="text-xs font-medium text-gr-primary underline">{c.deposit_received_at ? t("undo") : t("markReceived")}</button>
                    )}
                    </span>
                  </li>
                  {c.balance_due && <li><strong>{t("balance")}</strong> {t("byDateShort", { date: fmtDate(c.balance_due, undefined, locale) })}</li>}
                  <li>
                    <span className="block">
                      <strong>{t("caution")}</strong> {c.caution_amount != null ? fmtMoney(c.caution_amount, order.currency, locale) : t("tbdLower")}
                      {c.caution_note ? ` — ${c.caution_note}` : ""}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {c.caution_returned_at ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{t("returnedOn", { date: stamp(c.caution_returned_at) ?? "" })}</span>
                    ) : c.caution_received_at ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">{t("receivedOn", { date: stamp(c.caution_received_at) ?? "" })}</span>
                    ) : (
                      <span className="text-xs text-slate-500">{t("notReceived")}</span>
                    )}
                    {info.is_seller && order.status === "confermato" && !c.caution_returned_at && (
                      <button type="button" disabled={pending} onClick={() => track("caution_received", !c.caution_received_at)} className="text-xs font-medium text-gr-primary underline">{c.caution_received_at ? t("undo") : t("markReceived")}</button>
                    )}
                    {info.is_seller && order.status === "confermato" && c.caution_received_at && (
                      <button type="button" disabled={pending} onClick={() => track("caution_returned", !c.caution_returned_at)} className="text-xs font-medium text-gr-primary underline">{c.caution_returned_at ? t("undoReturned") : t("markReturned")}</button>
                    )}
                    </span>
                  </li>
                </ul>
                <p className="mt-2 text-xs text-slate-500">{t("remindersOnly")}</p>
              </div>
              {info.can_edit && (
                <button type="button" onClick={() => { setF(charterInput(info)); setEditing(true); setNote(null); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary hover:bg-gr-cream">
                  <Pencil size={14} aria-hidden /> {t("editSheet")}
                </button>
              )}
              {!info.can_edit && <p className="text-xs text-slate-500">{t("sheetLocked")}</p>}
            </div>
          ) : info && !info.exists && !info.can_edit ? (
            <p className="text-slate-600">{t("noSheet")}</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
