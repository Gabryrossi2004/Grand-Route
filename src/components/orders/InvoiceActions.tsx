"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BellRing, CheckCircle2, Download, FileMinus, FileSpreadsheet, Printer, RotateCcw } from "lucide-react";
import DateField from "@/components/DateField";
import { createCreditNote, sendReminder, setInvoicePaid, voidInvoice } from "@/lib/actions/orders";
import { todayRome } from "@/lib/orders/shared";
import { useTexts } from "@/components/I18nProvider";
import { INVOICES_TEXTS } from "./invoices.texts";

const btn = "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-50";

// Azioni su un documento emesso: XML, stampa, pagata, sollecito, nota di credito
export default function InvoiceActions({
  id,
  role,
  status,
  canXml,
  docType = "TD01",
  overdue = false,
  remindersSent = 0,
  hasFullCredit = false,
}: {
  id: string;
  role: "seller" | "buyer";
  status: string;
  canXml: boolean;
  docType?: string;
  overdue?: boolean;
  remindersSent?: number;
  hasFullCredit?: boolean;
}) {
  const t = useTexts(INVOICES_TEXTS);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [paidDate, setPaidDate] = useState(todayRome());
  const [crediting, setCrediting] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [note, setNote] = useState("");
  const invoice = docType === "TD01";
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) =>
    start(async () => {
      setError(null);
      setInfo(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? t("error"));
      else {
        setPaying(false);
        setVoiding(false);
        if (done) setInfo(done);
        router.refresh();
      }
    });
  const credit = (full: boolean) =>
    start(async () => {
      setError(null);
      const r = await createCreditNote(id, full);
      if (!r.ok) return setError(r.error);
      router.push(`/rete/fatture/${r.id}`);
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {canXml && (
          <a href={`/api/fatture/${id}/xml`} className={`${btn} bg-gr-primary text-white`}>
            <Download size={16} /> {t("downloadXml", { doc: invoice ? t("invoiceLower") : t("creditNoteLower") })}
          </a>
        )}
        <a href={`/stampa/fattura/${id}`} target="_blank" rel="noopener" className={`${btn} border border-gr-line text-gr-primary`}>
          <Printer size={16} /> {t("printPdf")}
        </a>
        {invoice && status === "emessa" && !paying && (
          <button type="button" onClick={() => setPaying(true)} className={`${btn} bg-emerald-600 text-white`}>
            <CheckCircle2 size={16} /> {role === "buyer" ? t("markPaid") : t("markCollected")}
          </button>
        )}
        {invoice && status === "pagata" && (
          <button type="button" disabled={pending} onClick={() => run(() => setInvoicePaid(id, false, null))} className={`${btn} border border-gr-line text-slate-700`}>
            {t("notPaidYet")}
          </button>
        )}
        {invoice && role === "seller" && status === "emessa" && (
          <button type="button" disabled={pending} onClick={() => run(() => sendReminder(id), t("reminderSent"))} className={`${btn} border ${overdue ? "border-[#c0392b] text-[#c0392b]" : "border-gr-line text-slate-700"}`}>
            <BellRing size={15} /> {t("sendReminder")}
          </button>
        )}
        {invoice && role === "seller" && (status === "emessa" || status === "pagata") && !hasFullCredit && !crediting && (
          <button type="button" onClick={() => setCrediting(true)} className={`${btn} border border-gr-line text-gr-primary`}>
            <FileMinus size={15} /> {t("creditNote")}
          </button>
        )}
        <a href={`/api/fatture/export?ruolo=${role}`} className={`${btn} text-slate-600 underline`}>
          <FileSpreadsheet size={15} /> {t("csvExport")}
        </a>
      </div>
      {invoice && role === "seller" && status === "emessa" && (
        <p className="text-xs text-slate-500">
          {remindersSent > 0 ? t("remindersSent", { n: remindersSent }) : ""}{t("autoReminders")}
        </p>
      )}
      {canXml && role === "seller" && status !== "stornata" && (
        <p className="text-xs text-slate-500">
          {t("xmlHint")}
        </p>
      )}
      {crediting && (
        <div className="space-y-3 rounded-xl border border-gr-line bg-white p-4 text-sm text-slate-700">
          <p className="font-semibold text-gr-primary">{t("whichCredit")}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" disabled={pending} onClick={() => credit(true)} className="rounded-xl border border-gr-line p-3 text-left hover:border-gr-accent-strong">
              <span className="block font-semibold text-slate-900">{t("total")}</span>
              <span className="block text-xs text-slate-600">{t("creditFullHint")}</span>
            </button>
            <button type="button" disabled={pending} onClick={() => credit(false)} className="rounded-xl border border-gr-line p-3 text-left hover:border-gr-accent-strong">
              <span className="block font-semibold text-slate-900">{t("creditPartial")}</span>
              <span className="block text-xs text-slate-600">{t("creditPartialHint")}</span>
            </button>
          </div>
          <button type="button" onClick={() => setCrediting(false)} className="text-sm text-slate-500 underline">{t("cancel")}</button>
          {!voiding && (
            <p className="text-xs text-slate-500">
              {t("creditOutside")}{" "}
              <button type="button" onClick={() => setVoiding(true)} className="underline">{t("voidHereOnly")}</button>
            </p>
          )}
        </div>
      )}
      {paying && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700" htmlFor="paid-date">{t("paidOnLabel")}</label>
            <DateField id="paid-date" name="paid" value={paidDate} onChange={setPaidDate} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
          </div>
          <button type="button" disabled={pending} onClick={() => run(() => setInvoicePaid(id, true, paidDate))} className={`${btn} bg-emerald-600 text-white`}>{t("confirm")}</button>
          <button type="button" onClick={() => setPaying(false)} className={`${btn} text-slate-600`}>{t("cancel")}</button>
        </div>
      )}
      {voiding && (
        <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          <p>{t("voidHint")}</p>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t("voidPh")} className="w-full max-w-md rounded-lg border border-red-200 bg-white px-3 py-2" />
          <div className="flex gap-2">
            <button type="button" disabled={pending} onClick={() => run(() => voidInvoice(id, note))} className={`${btn} bg-[#b0413e] text-white`}><RotateCcw size={15} /> {t("voidInvoice")}</button>
            <button type="button" onClick={() => setVoiding(false)} className={`${btn} text-slate-700`}>{t("cancel")}</button>
          </div>
        </div>
      )}
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {info && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{info}</p>}
    </div>
  );
}
