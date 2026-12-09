"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Plus, Printer, Trash2 } from "lucide-react";
import DateField from "@/components/DateField";
import { deleteInvoiceDraft, saveInvoice } from "@/lib/actions/orders";
import {
  NATURE,
  natureLabel,
  VAT_RATES,
  bolloRequired,
  checkInvoice,
  computeTotals,
  defaultTax,
  withBolloLine,
  type InvoiceDoc,
  type InvoiceLine,
  type Natura,
} from "@/lib/invoicing/engine";
import { fmtMoney } from "@/lib/orders/shared";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { INVOICES_TEXTS } from "./invoices.texts";

const input = "w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-gr-accent";

// Bozza della fattura: tutto già compilato, si può ritoccare. I conti si rifanno da soli ad ogni modifica.
export default function InvoiceEditor({
  id,
  initialDoc,
  initialNumber,
  initialIssue,
  initialDue,
  currency,
  bolloCharge,
  credit = false,
}: {
  id: string;
  initialDoc: InvoiceDoc;
  initialNumber: string;
  initialIssue: string;
  initialDue: string | null;
  currency: string;
  bolloCharge: boolean;
  credit?: boolean;
}) {
  const t = useTexts(INVOICES_TEXTS);
  const { lang, locale } = useI18n();
  const router = useRouter();
  const [doc, setDoc] = useState<InvoiceDoc>(initialDoc);
  const [number, setNumber] = useState(initialNumber);
  const [issue, setIssue] = useState(initialIssue);
  const [due, setDue] = useState(initialDue ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmEmit, setConfirmEmit] = useState(false);
  const [pending, start] = useTransition();

  const totals = useMemo(() => computeTotals(doc), [doc]);
  const problems = useMemo(() => checkInvoice(doc, { number, issueDate: issue, currency }, lang), [doc, number, issue, currency, lang]);
  const errors = problems.filter((p) => p.level === "errore");
  const warnings = problems.filter((p) => p.level === "avviso");
  const contentLines = doc.lines.filter((l) => l.kind !== "bollo");
  const needBollo = bolloRequired(contentLines);

  const setLines = (lines: InvoiceLine[], bollo = doc.bollo) => setDoc((d) => ({ ...d, lines: withBolloLine(lines, bollo, bolloCharge), bollo }));
  const setLine = (lineId: string, patch: Partial<InvoiceLine>) => setLines(contentLines.map((l) => (l.id === lineId ? { ...l, ...patch } : l)));
  const addLine = () => {
    const tax = defaultTax(doc.regime, "servizio", 22, null);
    setLines([...contentLines, { id: `n${crypto.randomUUID().slice(0, 8)}`, kind: "servizio", description: "", quantity: 1, unit: null, unit_price: 0, ...tax, ritenuta: doc.ritenuta.enabled }]);
  };
  const setTax = (l: InvoiceLine, value: string) => {
    if (value.startsWith("N")) setLine(l.id, { vat_rate: 0, natura: value as Natura });
    else setLine(l.id, { vat_rate: Number(value), natura: Number(value) === 0 ? "N2.1" : null });
  };

  const persist = (emit: boolean) =>
    start(async () => {
      setError(null);
      setSaved(null);
      const r = await saveInvoice(id, doc, { number, issueDate: issue, dueDate: due || null }, emit);
      if (!r.ok) return setError(r.error);
      setConfirmEmit(false);
      if (emit) router.refresh();
      else setSaved(t("draftSaved"));
    });

  return (
    <div className="space-y-5">
      <div className="grid gap-3 rounded-2xl border border-gr-line bg-white p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="inv-number">{t("number")}</label>
          <input id="inv-number" value={number} onChange={(e) => setNumber(e.target.value)} maxLength={20} className={input} />
          <p className="mt-1 text-xs text-slate-500">{t("numberHint")}</p>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="inv-date">{t("date")}</label>
          <DateField id="inv-date" name="issue" value={issue} onChange={setIssue} className={input} />
        </div>
        <div>
          {!credit && (
            <>
              <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="inv-due">{t("paymentDue")}</label>
              <DateField id="inv-due" name="due" value={due} onChange={setDue} className={input} />
            </>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-gr-line bg-white p-4">
        <p className="text-sm font-semibold text-gr-primary">{credit ? t("linesOfCredit") : t("linesOfInvoice")}</p>
        <div className="mt-3 space-y-3">
          {contentLines.map((l) => (
            <div key={l.id} className="rounded-xl border border-gr-sand p-3">
              <div className="flex gap-2">
                <textarea value={l.description} onChange={(e) => setLine(l.id, { description: e.target.value })} rows={2} maxLength={1000} className={input} aria-label={t("description")} />
                <button type="button" onClick={() => setLines(contentLines.filter((x) => x.id !== l.id))} className="self-start rounded-md p-2 text-slate-400 hover:text-red-600" aria-label={t("removeLine")}><Trash2 size={16} /></button>
              </div>
              <div className="mt-2 grid grid-cols-2 items-end gap-2 sm:grid-cols-[5rem_7rem_1fr_auto_7rem]">
                <label className="text-[11px] font-medium text-slate-500">
                  {t("quantity")}
                  <input value={l.quantity} onChange={(e) => setLine(l.id, { quantity: Number(e.target.value.replace(",", ".")) || 0 })} inputMode="decimal" className={input} />
                </label>
                <label className="text-[11px] font-medium text-slate-500">
                  {t("priceNoVat")}
                  <input value={l.unit_price} onChange={(e) => setLine(l.id, { unit_price: Number(e.target.value.replace(",", ".")) || 0 })} inputMode="decimal" className={input} />
                </label>
                <label className="col-span-2 text-[11px] font-medium text-slate-500 sm:col-span-1">
                  {t("vat")}
                  <select value={l.vat_rate > 0 ? String(l.vat_rate) : (l.natura ?? "N1")} onChange={(e) => setTax(l, e.target.value)} className={input}>
                    {VAT_RATES.filter((r) => r > 0).map((r) => <option key={r} value={r}>{t("vatN", { n: r })}</option>)}
                    {(Object.keys(NATURE) as Natura[]).map((n) => <option key={n} value={n}>{t("noVat", { label: natureLabel(n, lang) })}</option>)}
                  </select>
                </label>
                {doc.ritenuta.enabled && l.kind === "servizio" ? (
                  <label className="flex items-center gap-1.5 pb-2 text-xs text-slate-600">
                    <input type="checkbox" checked={l.ritenuta} onChange={(e) => setLine(l.id, { ritenuta: e.target.checked })} /> {t("withholdingShort")}
                  </label>
                ) : <span />}
                <p className="pb-2 text-right text-sm font-semibold">{fmtMoney(totals.lineTotals[l.id] ?? 0, currency, locale)}</p>
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={addLine} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-gr-primary underline"><Plus size={14} /> {t("addLine")}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_18rem]">
        <div className="space-y-3 rounded-2xl border border-gr-line bg-white p-4">
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={doc.bollo} onChange={(e) => setLines(contentLines, e.target.checked)} className="mt-0.5" />
            <span>
              {t("stamp")}{bolloCharge ? t("stampCharged") : ""}
              <span className="block text-xs text-slate-500">{needBollo ? t("stampNeeded") : t("stampNotNeeded")}</span>
            </span>
          </label>
          {doc.regime === "RF01" && (
            <label className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={doc.ritenuta.enabled} onChange={(e) => setDoc((d) => ({ ...d, ritenuta: { ...d.ritenuta, enabled: e.target.checked } }))} />
              {t("withholdingOf")}
              <input value={doc.ritenuta.rate} onChange={(e) => setDoc((d) => ({ ...d, ritenuta: { ...d.ritenuta, rate: Number(e.target.value) || 0 } }))} className="w-16 rounded-lg border border-slate-300 px-2 py-1" aria-label={t("withholdingPct")} />%
            </label>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="inv-sdi">{t("clientSdi")}</label>
              <input id="inv-sdi" value={doc.buyer.sdi_code ?? ""} onChange={(e) => setDoc((d) => ({ ...d, buyer: { ...d.buyer, sdi_code: e.target.value.toUpperCase() } }))} maxLength={7} className={input} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="inv-pec">{t("clientPec")}</label>
              <input id="inv-pec" value={doc.buyer.pec ?? ""} onChange={(e) => setDoc((d) => ({ ...d, buyer: { ...d.buyer, pec: e.target.value } }))} className={input} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="inv-iban">{t("ibanForPayment")}</label>
            <input id="inv-iban" value={doc.payment.iban ?? ""} onChange={(e) => setDoc((d) => ({ ...d, payment: { ...d.payment, iban: e.target.value } }))} className={input} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="inv-notes">{t("invoiceNotes")}</label>
            <textarea id="inv-notes" value={doc.notes ?? ""} onChange={(e) => setDoc((d) => ({ ...d, notes: e.target.value }))} rows={3} maxLength={1200} className={input} />
          </div>
        </div>
        <div className="h-fit rounded-2xl bg-gr-cream p-4 text-sm">
          <p className="flex justify-between"><span>{t("taxable")}</span><span>{fmtMoney(totals.imponibile, currency, locale)}</span></p>
          <p className="flex justify-between"><span>{t("vat")}</span><span>{fmtMoney(totals.iva, currency, locale)}</span></p>
          <p className="mt-1 flex justify-between border-t border-gr-line pt-1 font-semibold"><span>{t("total")}</span><span>{fmtMoney(totals.totale, currency, locale)}</span></p>
          {totals.ritenuta > 0 && <p className="flex justify-between text-slate-600"><span>{t("withholding")}</span><span>− {fmtMoney(totals.ritenuta, currency, locale)}</span></p>}
          <p className="mt-1 flex justify-between border-t border-gr-line pt-1 text-base font-semibold text-gr-primary"><span>{t("toPay")}</span><span>{fmtMoney(totals.netto, currency, locale)}</span></p>
        </div>
      </div>

      {(errors.length > 0 || warnings.length > 0) && (
        <div className="space-y-1 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
          {errors.map((p) => <p key={p.text} className="flex gap-2 text-red-700"><AlertTriangle size={15} className="mt-0.5 shrink-0" /> {p.text}</p>)}
          {warnings.map((p) => <p key={p.text} className="flex gap-2 text-amber-800"><AlertTriangle size={15} className="mt-0.5 shrink-0" /> {p.text}</p>)}
          {errors.some((p) => p.where === "profile") && <Link href="/rete/profilo" className="inline-block font-medium text-gr-primary underline">{t("openProfile")}</Link>}
          {errors.some((p) => p.where === "settings") && <Link href="/rete/fatture/impostazioni" className="ml-3 inline-block font-medium text-gr-primary underline">{t("openBilling")}</Link>}
        </div>
      )}
      {errors.length === 0 && <p className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 size={16} /> {credit ? t("readyCredit") : t("readyInvoice")}</p>}

      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {saved && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{saved}</p>}

      {confirmEmit ? (
        <div className="rounded-2xl border border-gr-primary bg-white p-4 text-sm text-slate-700">
          <p className="font-semibold text-gr-primary">{credit ? t("issueCreditQ", { n: number }) : t("issueInvoiceQ", { n: number })}</p>
          <p className="mt-1">
            <Bold text={t("issueHint")} />
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={pending} onClick={() => persist(true)} className="rounded-full bg-gr-primary px-5 py-2 font-semibold text-white disabled:opacity-50">{pending ? t("issuing") : t("yesIssue")}</button>
            <button type="button" onClick={() => setConfirmEmit(false)} className="rounded-full px-4 py-2 font-medium text-slate-600">{t("back")}</button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={pending || errors.length > 0} onClick={() => setConfirmEmit(true)} className="rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">{credit ? t("issueCredit") : t("issueInvoice")}</button>
          <button type="button" disabled={pending} onClick={() => persist(false)} className="rounded-full border border-gr-primary px-5 py-2.5 text-sm font-semibold text-gr-primary disabled:opacity-50">{t("saveDraft")}</button>
          <a href={`/stampa/fattura/${id}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium text-slate-600 underline"><Printer size={15} /> {t("printPreview")}</a>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await deleteInvoiceDraft(id);
                if (!r.ok) return setError(r.error);
                router.push("/rete/lavori");
              })
            }
            className="rounded-full px-4 py-2.5 text-sm font-medium text-[#b0413e]"
          >
            {credit ? t("deleteDraft") : t("deleteDraftServices")}
          </button>
        </div>
      )}
    </div>
  );
}
