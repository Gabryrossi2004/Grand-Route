"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Anchor, Check, ChevronDown, Loader2, Pencil } from "lucide-react";
import DateField from "@/components/DateField";
import { getCharter, saveCharter, trackCharter } from "@/lib/actions/orders";
import { FUEL_LABELS, FUEL_OPTIONS, charterInput, depositAmount, type CharterInfo, type CharterInput } from "@/lib/charter";
import { fmtDate, fmtMoney, orderTotal, type OrderRow } from "@/lib/orders/shared";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const label = "mb-1 block text-sm font-medium text-slate-700";

// Scheda charter di un ordine di barche: le due parti la compilano insieme (porti e orari, imbarcazione, carburante,
// incluso/escluso, itinerario, caparra e cauzione). Il fornitore segna quando riceve e restituisce caparra e cauzione.
export default function CharterCard({ order, initialInfo }: { order: OrderRow; initialInfo?: CharterInfo }) {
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
      setNote(r.reconfirm ? "Scheda salvata. L'ordine era confermato: l'altra parte deve riconfermarlo." : "Scheda salvata.");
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
  const stamp = (v: string | null) => (v ? new Date(v).toLocaleDateString("it-IT", { day: "numeric", month: "short" }) : null);

  return (
    <div className="mt-3 rounded-xl border border-sky-200 bg-sky-50/50">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2.5 p-3 text-left">
        <Anchor size={17} className="shrink-0 text-sky-800" aria-hidden />
        <span className="min-w-0 flex-1 text-sm font-semibold text-gr-primary">Scheda charter</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${order.has_charter ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
          {order.has_charter ? "Compilata" : "Da compilare"}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open && (
        <div className="border-t border-sky-200 px-3 pb-3 pt-3 text-sm">
          {!info && !loadError && <p className="flex items-center gap-2 text-slate-500"><Loader2 size={15} className="animate-spin" aria-hidden /> Carico la scheda…</p>}
          {loadError && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{loadError}</p>}
          {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-red-700" role="alert">{error}</p>}
          {note && !editing && <p className="mb-2 rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800" role="status">{note}</p>}

          {info && editing && f ? (
            <form onSubmit={save} className="space-y-4">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Imbarco e sbarco</legend>
                <div><label className={label} htmlFor="ch-ep">Porto di imbarco</label><input id="ch-ep" value={f.embark_port} onChange={(e) => set("embark_port")(e.target.value)} maxLength={120} className={input} /></div>
                <div><label className={label} htmlFor="ch-et">Orario di imbarco</label><input id="ch-et" type="time" value={f.embark_time} onChange={(e) => set("embark_time")(e.target.value)} className={input} /></div>
                <div><label className={label} htmlFor="ch-dp">Porto di sbarco</label><input id="ch-dp" value={f.disembark_port} onChange={(e) => set("disembark_port")(e.target.value)} maxLength={120} className={input} /></div>
                <div><label className={label} htmlFor="ch-dt">Orario di sbarco</label><input id="ch-dt" type="time" value={f.disembark_time} onChange={(e) => set("disembark_time")(e.target.value)} className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Imbarcazione e carburante</legend>
                <div><label className={label} htmlFor="ch-bn">Imbarcazione</label><input id="ch-bn" value={f.boat_name} onChange={(e) => set("boat_name")(e.target.value)} maxLength={80} placeholder="Nome e modello" className={input} /></div>
                <div><label className={label} htmlFor="ch-cr">Equipaggio</label><input id="ch-cr" value={f.crew} onChange={(e) => set("crew")(e.target.value)} maxLength={120} placeholder="Es. skipper e marinaio" className={input} /></div>
                <div>
                  <label className={label} htmlFor="ch-fp">Carburante</label>
                  <select id="ch-fp" value={f.fuel_policy} onChange={(e) => set("fuel_policy")(e.target.value)} className={input}>
                    <option value="">Da definire</option>
                    {FUEL_OPTIONS.map((o) => <option key={o} value={o}>{FUEL_LABELS[o]}</option>)}
                  </select>
                </div>
                <div><label className={label} htmlFor="ch-fn">Nota sul carburante</label><input id="ch-fn" value={f.fuel_note} onChange={(e) => set("fuel_note")(e.target.value)} maxLength={200} className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-rq">Requisiti (patente, esperienza…)</label><input id="ch-rq" value={f.requirements} onChange={(e) => set("requirements")(e.target.value)} maxLength={300} placeholder="Es. patente nautica richiesta senza skipper" className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Cosa è compreso</legend>
                <div><label className={label} htmlFor="ch-in">Incluso</label><textarea id="ch-in" rows={3} value={f.included} onChange={(e) => set("included")(e.target.value)} maxLength={600} placeholder="Es. biancheria, pulizie finali, tender" className={input} /></div>
                <div><label className={label} htmlFor="ch-ex">Escluso</label><textarea id="ch-ex" rows={3} value={f.excluded} onChange={(e) => set("excluded")(e.target.value)} maxLength={600} placeholder="Es. porti e ormeggi, provviste" className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-it">Itinerario</label><textarea id="ch-it" rows={4} value={f.itinerary} onChange={(e) => set("itinerary")(e.target.value)} maxLength={2000} placeholder={"Giorno 1: Olbia – La Maddalena\nGiorno 2: …"} className={input} /></div>
              </fieldset>

              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Caparra, saldo e cauzione</legend>
                <div>
                  <label className={label} htmlFor="ch-dep">Caparra (% del totale)</label>
                  <input id="ch-dep" inputMode="numeric" value={f.deposit_pct} onChange={(e) => set("deposit_pct")(e.target.value)} className={input} />
                  {depPct != null && Number.isFinite(depPct) && <p className="mt-1 text-xs text-slate-500">Sono circa <strong>{fmtMoney(depositAmount(total, depPct) ?? 0, order.currency)}</strong> sul totale di {fmtMoney(total, order.currency)}.</p>}
                </div>
                <div><label className={label} htmlFor="ch-dd">Caparra da versare entro</label><DateField id="ch-dd" name="deposit_due" value={f.deposit_due} onChange={set("deposit_due")} className={input} /></div>
                <div><label className={label} htmlFor="ch-bd">Saldo da versare entro</label><DateField id="ch-bd" name="balance_due" value={f.balance_due} onChange={set("balance_due")} className={input} /></div>
                <div><label className={label} htmlFor="ch-ca">Cauzione (importo)</label><input id="ch-ca" inputMode="decimal" value={f.caution_amount} onChange={(e) => set("caution_amount")(e.target.value)} className={input} /></div>
                <div className="sm:col-span-2"><label className={label} htmlFor="ch-cn">Come si versa e si restituisce la cauzione</label><input id="ch-cn" value={f.caution_note} onChange={(e) => set("caution_note")(e.target.value)} maxLength={300} placeholder="Es. restituita entro 7 giorni dallo sbarco" className={input} /></div>
              </fieldset>

              <p className="text-xs text-slate-500">
                Se l&apos;ordine è già confermato e cambi porti, orari, caparra, cauzione o altre condizioni, l&apos;altra parte deve riconfermare. Grand Route registra gli accordi ma non incassa e non custodisce caparre né cauzioni: i pagamenti avvengono tra le parti.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="submit" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gr-primary px-5 text-sm font-semibold text-white disabled:opacity-60">
                  {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} Salva la scheda
                </button>
                {info.exists && <button type="button" onClick={() => { setEditing(false); setError(null); }} className="min-h-11 rounded-xl border border-gr-line bg-white px-4 text-sm font-semibold text-gr-primary">Annulla</button>}
              </div>
            </form>
          ) : info && c ? (
            <div className="space-y-4">
              <dl className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
                {row("Imbarco", [c.embark_port, c.embark_time ? `ore ${c.embark_time.slice(0, 5)}` : null].filter(Boolean).join(" · "))}
                {row("Sbarco", [c.disembark_port, c.disembark_time ? `ore ${c.disembark_time.slice(0, 5)}` : null].filter(Boolean).join(" · "))}
                {row("Imbarcazione", c.boat_name)}
                {row("Equipaggio", c.crew)}
                {row("Carburante", [c.fuel_policy ? FUEL_LABELS[c.fuel_policy] : null, c.fuel_note].filter(Boolean).join(" — "))}
                {row("Requisiti", c.requirements)}
                {row("Incluso", c.included)}
                {row("Escluso", c.excluded)}
                {row("Itinerario", c.itinerary)}
              </dl>
              <div className="rounded-lg bg-white p-3">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Pagamenti</p>
                <ul className="space-y-2">
                  <li>
                    <span className="block">
                      <strong>Caparra</strong>{" "}
                      {c.deposit_pct != null ? `${c.deposit_pct}% (${fmtMoney(depositAmount(total, c.deposit_pct) ?? 0, order.currency)})` : "da definire"}
                      {c.deposit_due ? `, entro il ${fmtDate(c.deposit_due)}` : ""}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {c.deposit_received_at ? <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Ricevuta il {stamp(c.deposit_received_at)}</span> : <span className="text-xs text-slate-500">non ancora ricevuta</span>}
                    {info.is_seller && order.status === "confermato" && (
                      <button type="button" disabled={pending} onClick={() => track("deposit_received", !c.deposit_received_at)} className="text-xs font-medium text-gr-primary underline">{c.deposit_received_at ? "Togli" : "Segna ricevuta"}</button>
                    )}
                    </span>
                  </li>
                  {c.balance_due && <li><strong>Saldo</strong> entro il {fmtDate(c.balance_due)}</li>}
                  <li>
                    <span className="block">
                      <strong>Cauzione</strong> {c.caution_amount != null ? fmtMoney(c.caution_amount, order.currency) : "da definire"}
                      {c.caution_note ? ` — ${c.caution_note}` : ""}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    {c.caution_returned_at ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">Restituita il {stamp(c.caution_returned_at)}</span>
                    ) : c.caution_received_at ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Ricevuta il {stamp(c.caution_received_at)}</span>
                    ) : (
                      <span className="text-xs text-slate-500">non ancora ricevuta</span>
                    )}
                    {info.is_seller && order.status === "confermato" && !c.caution_returned_at && (
                      <button type="button" disabled={pending} onClick={() => track("caution_received", !c.caution_received_at)} className="text-xs font-medium text-gr-primary underline">{c.caution_received_at ? "Togli" : "Segna ricevuta"}</button>
                    )}
                    {info.is_seller && order.status === "confermato" && c.caution_received_at && (
                      <button type="button" disabled={pending} onClick={() => track("caution_returned", !c.caution_returned_at)} className="text-xs font-medium text-gr-primary underline">{c.caution_returned_at ? "Togli «restituita»" : "Segna restituita"}</button>
                    )}
                    </span>
                  </li>
                </ul>
                <p className="mt-2 text-xs text-slate-500">Sono promemoria: i pagamenti avvengono tra le parti, Grand Route non incassa né custodisce denaro.</p>
              </div>
              {info.can_edit && (
                <button type="button" onClick={() => { setF(charterInput(info)); setEditing(true); setNote(null); }} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary hover:bg-gr-cream">
                  <Pencil size={14} aria-hidden /> Modifica la scheda
                </button>
              )}
              {!info.can_edit && <p className="text-xs text-slate-500">La scheda non si cambia più: l&apos;ordine è chiuso o il servizio è iniziato.</p>}
            </div>
          ) : info && !info.exists && !info.can_edit ? (
            <p className="text-slate-600">Nessuna scheda charter per questo ordine.</p>
          ) : null}
        </div>
      )}
    </div>
  );
}
