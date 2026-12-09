import Link from "next/link";
import { FileSpreadsheet } from "lucide-react";
import { INVOICE_STATUS, fmtDate, fmtMoney, todayRome, type InvoiceListRow } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { INVOICES_TEXTS } from "./invoices.texts";
import { ORDERS_TEXTS } from "./orders.texts";

// Elenco delle fatture (emesse o ricevute), con i totali da pagare / incassare
export default async function InvoiceTable({ rows, role, base }: { rows: InvoiceListRow[]; role: "seller" | "buyer"; base: string }) {
  const { t, locale } = await getProTexts(INVOICES_TEXTS);
  const { t: tOrd } = await getProTexts(ORDERS_TEXTS);
  const today = todayRome();
  const isCredit = (r: InvoiceListRow) => r.doc_type === "TD04";
  const due = (r: InvoiceListRow) => Number(r.residuo ?? r.netto);
  const open = rows.filter((r) => r.status === "emessa" && !isCredit(r));
  const openEur = open.filter((r) => r.currency === "EUR").reduce((s, r) => s + due(r), 0);
  const overdue = open.filter((r) => r.due_date && r.due_date < today);
  const drafts = rows.filter((r) => r.status === "bozza");
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-xl border border-gr-line bg-white px-3 py-2">
          <p className="text-lg font-semibold text-gr-primary">{fmtMoney(openEur, undefined, locale)}</p>
          <p className="text-xs text-slate-500">{role === "seller" ? t("toCollect") : t("toPay")}</p>
        </div>
        <div className="rounded-xl border border-gr-line bg-white px-3 py-2">
          <p className={`text-lg font-semibold ${overdue.length ? "text-[#c0392b]" : "text-gr-primary"}`}>{overdue.length}</p>
          <p className="text-xs text-slate-500">{t("overdueN")}</p>
        </div>
        {role === "seller" && (
          <div className="rounded-xl border border-gr-line bg-white px-3 py-2">
            <p className="text-lg font-semibold text-gr-primary">{drafts.length}</p>
            <p className="text-xs text-slate-500">{t("drafts")}</p>
          </div>
        )}
        <a href={`/api/fatture/export?ruolo=${role}`} className="flex items-center gap-2 rounded-xl border border-gr-line bg-white px-3 py-2 text-sm font-medium text-gr-primary hover:border-gr-accent-strong">
          <FileSpreadsheet size={18} className="text-gr-accent-strong" /> {t("csvExport")}
        </a>
      </div>
      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center text-slate-600">
          {role === "seller" ? t("emptySeller") : t("emptyBuyer")}
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-gr-line bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-gr-line text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2 font-semibold">{t("number")}</th>
                <th className="px-3 py-2 font-semibold">{t("date")}</th>
                <th className="px-3 py-2 font-semibold">{role === "seller" ? t("client") : t("supplier")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("total")}</th>
                <th className="px-3 py-2 text-right font-semibold">{t("toPay")}</th>
                <th className="px-3 py-2 font-semibold">{t("due")}</th>
                <th className="px-3 py-2 font-semibold">{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const credit = isCredit(r);
                const late = !credit && r.status === "emessa" && r.due_date && r.due_date < today;
                const st = INVOICE_STATUS[r.status];
                return (
                  <tr key={r.id} className="border-b border-gr-sand last:border-0 hover:bg-gr-paper-2">
                    <td className="px-3 py-2.5 font-medium">
                      <Link href={`${base}/${r.id}`} className="text-gr-primary underline">{r.number ?? t("draft")}</Link>
                      {credit && <span className="block text-xs font-normal text-violet-700">{t("creditNoteLower")}{r.credit_of_number ? t("onInvoice", { n: r.credit_of_number }) : ""}</span>}
                    </td>
                    <td className="px-3 py-2.5">{fmtDate(r.issue_date, undefined, locale) || "—"}</td>
                    <td className="px-3 py-2.5">{r.counterpart_name}</td>
                    <td className="px-3 py-2.5 text-right">{fmtMoney(credit ? -Number(r.totale) : Number(r.totale), r.currency, locale)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold">
                      {credit ? fmtMoney(-Number(r.netto), r.currency, locale) : fmtMoney(due(r), r.currency, locale)}
                      {!credit && Number(r.credited ?? 0) > 0 && <span className="block text-xs font-normal text-slate-500">{t("afterCredits")}</span>}
                    </td>
                    <td className={`px-3 py-2.5 ${late ? "font-semibold text-[#c0392b]" : ""}`}>{credit ? "—" : fmtDate(r.due_date, undefined, locale) || "—"}</td>
                    <td className="px-3 py-2.5">
                      {credit ? (
                        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-semibold text-violet-800">{r.status === "bozza" ? t("draft") : t("issued")}</span>
                      ) : (
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${late ? "bg-red-100 text-red-800" : st.tone}`}>{late ? t("overdue") : tOrd(`inv_${r.status}` as const)}</span>
                      )}
                      {late && Number(r.reminders_sent ?? 0) > 0 && <span className="ml-1 text-xs text-slate-500">{t("remindersShort", { n: r.reminders_sent ?? 0 })}</span>}
                      {r.status === "pagata" && r.paid_at && <span className="ml-1 text-xs text-slate-500">{fmtDate(r.paid_at, { day: "numeric", month: "short" }, locale)}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
