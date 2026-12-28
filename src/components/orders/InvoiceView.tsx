import { NATURE, computeTotals, type InvoiceDoc, type Party } from "@/lib/invoicing/engine";
import { fmtDate, fmtMoney } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { INVOICES_TEXTS } from "./invoices.texts";
import type { TFn } from "@/lib/i18n/texts";

function PartyBlock({ title, p, t }: { title: string; p: Party; t: TFn<typeof INVOICES_TEXTS> }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
      <p className="mt-1 font-semibold text-slate-900">{p.name}</p>
      <p className="text-sm text-slate-700">{p.address}</p>
      <p className="text-sm text-slate-700">
        {[p.postal_code, p.city, p.province ? `(${p.province})` : null].filter(Boolean).join(" ")}
        {p.country !== "IT" ? ` – ${p.country}` : ""}
      </p>
      {p.vat && <p className="text-sm text-slate-700">{t("vatNo", { n: p.vat })}</p>}
      {p.tax_code && p.tax_code !== p.vat && <p className="text-sm text-slate-700">{t("taxCode", { n: p.tax_code })}</p>}
      {p.sdi_code && <p className="text-sm text-slate-700">{t("sdiCode", { n: p.sdi_code })}</p>}
      {p.pec && <p className="text-sm text-slate-700">PEC {p.pec}</p>}
    </div>
  );
}

// Fattura leggibile (per lo schermo e per la stampa / PDF). La fattura valida è quella elettronica inviata allo SDI.
export default async function InvoiceView({
  doc,
  number,
  issueDate,
  dueDate,
  currency,
  status,
  docType = "TD01",
  linked = null,
  titleTag: Title = "p",
}: {
  doc: InvoiceDoc;
  number: string | null;
  issueDate: string | null;
  dueDate: string | null;
  currency: string;
  status: string;
  docType?: string;
  linked?: { number: string | null; date: string | null } | null;
  titleTag?: "p" | "h1"; // h1 dove la fattura è tutta la pagina
}) {
  const { t, locale } = await getProTexts(INVOICES_TEXTS);
  const credit = docType === "TD04";
  const tot = computeTotals(doc);
  return (
    <div className="relative rounded-2xl border border-gr-line bg-white p-5 text-slate-800 sm:p-8 print:border-0 print:p-0">
      {status === "bozza" && (
        <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-amber-800">{credit ? t("draftInvalidCredit") : t("draftInvalidInvoice")}</p>
      )}
      {status === "stornata" && (
        <p className="mb-4 rounded-lg bg-slate-100 px-3 py-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-600">{t("invoiceVoided")}</p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Title className="text-2xl font-semibold text-gr-primary">{credit ? t("creditNote") : t("invoice")} {number ?? "—"}</Title>
          <p className="text-sm text-slate-600">{t("ofDate", { date: fmtDate(issueDate, undefined, locale) || "—" })}{!credit && dueDate ? t("dueOn", { date: fmtDate(dueDate, undefined, locale) }) : ""}</p>
          {credit && linked && <p className="text-sm font-medium text-slate-700">{t("adjustsInvoice", { n: linked.number ?? "", date: fmtDate(linked.date, undefined, locale) })}</p>}
        </div>
        <p className="text-xs text-slate-500">{t("taxRegime", { r: t(`rf_${doc.regime}` as const) })}</p>
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <PartyBlock title={t("supplier")} p={doc.seller} t={t} />
        <PartyBlock title={t("client")} p={doc.buyer} t={t} />
      </div>

      {/* Telefono: righe una sotto l'altra */}
      <ul className="mt-6 divide-y divide-gr-sand border-y border-gr-line sm:hidden print:hidden">
        {doc.lines.map((l) => (
          <li key={l.id} className="py-2.5 text-sm">
            <p className="text-slate-800">{l.description}</p>
            <p className="mt-1 flex justify-between gap-2 text-slate-600">
              <span>
                {l.quantity}{l.unit ? ` ${l.unit}` : ""} × {fmtMoney(l.unit_price, currency, locale)} · {l.vat_rate > 0 ? t("vatN", { n: l.vat_rate }) : l.natura}
              </span>
              <span className="font-semibold text-slate-900">{fmtMoney(tot.lineTotals[l.id] ?? 0, currency, locale)}</span>
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-6 hidden overflow-x-auto sm:block print:block">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-gr-line text-left text-xs uppercase tracking-wider text-slate-500">
              <th className="py-2 pr-2 font-semibold">{t("description")}</th>
              <th className="py-2 pr-2 text-right font-semibold">{t("qty")}</th>
              <th className="py-2 pr-2 text-right font-semibold">{t("price")}</th>
              <th className="py-2 pr-2 text-right font-semibold">{t("vat")}</th>
              <th className="py-2 text-right font-semibold">{t("amount")}</th>
            </tr>
          </thead>
          <tbody>
            {doc.lines.map((l) => (
              <tr key={l.id} className="border-b border-gr-sand align-top">
                <td className="py-2 pr-2">{l.description}</td>
                <td className="py-2 pr-2 text-right">{l.quantity}{l.unit ? ` ${l.unit}` : ""}</td>
                <td className="py-2 pr-2 text-right">{fmtMoney(l.unit_price, currency, locale)}</td>
                <td className="py-2 pr-2 text-right">{l.vat_rate > 0 ? `${l.vat_rate}%` : l.natura ?? "—"}</td>
                <td className="py-2 text-right">{fmtMoney(tot.lineTotals[l.id] ?? 0, currency, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_18rem]">
        <div className="space-y-2 text-xs text-slate-600">
          {tot.riepilogo.map((r) => (
            <p key={`${r.vat_rate}${r.natura}`}>
              {r.vat_rate > 0 ? t("vatN", { n: r.vat_rate }) : `${r.natura} – ${r.natura ? NATURE[r.natura].norma : ""}`}{t("taxableOf", { a: fmtMoney(r.imponibile, currency, locale) })}
              {r.vat_rate > 0 ? t("taxOf", { a: fmtMoney(r.imposta, currency, locale) }) : ""}
            </p>
          ))}
          {doc.bollo && <p>{t("stampPaid")}</p>}
          {doc.notes && <p className="whitespace-pre-line text-slate-700">{doc.notes}</p>}
          {!credit && doc.payment.iban && (
            <p className="text-slate-700">
              {t("payByTransfer")} <strong>{doc.payment.iban}</strong>{doc.payment.bank ? ` (${doc.payment.bank})` : ""}
            </p>
          )}
        </div>
        <div className="rounded-xl bg-gr-cream p-4 text-sm">
          <p className="flex justify-between"><span>{t("taxable")}</span><span>{fmtMoney(tot.imponibile, currency, locale)}</span></p>
          <p className="flex justify-between"><span>{t("vat")}</span><span>{fmtMoney(tot.iva, currency, locale)}</span></p>
          <p className="mt-1 flex justify-between border-t border-gr-line pt-1 font-semibold"><span>{credit ? t("totalNote") : t("totalInvoice")}</span><span>{fmtMoney(tot.totale, currency, locale)}</span></p>
          {tot.ritenuta > 0 && (
            <p className="flex justify-between gap-3 text-slate-600"><span>{t("withholdingTaxN", { n: doc.ritenuta.rate })}</span><span>− {fmtMoney(tot.ritenuta, currency, locale)}</span></p>
          )}
          <p className="mt-1 flex justify-between border-t border-gr-line pt-1 text-base font-semibold text-gr-primary"><span>{credit ? t("creditToClient") : t("toPay")}</span><span>{fmtMoney(tot.netto, currency, locale)}</span></p>
        </div>
      </div>
      <p className="mt-6 text-[11px] text-slate-400 print:mt-10">
        {t("courtesyCopy")}
      </p>
    </div>
  );
}
