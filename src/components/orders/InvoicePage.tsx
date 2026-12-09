import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, FileMinus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import InvoiceEditor from "@/components/orders/InvoiceEditor";
import InvoiceView from "@/components/orders/InvoiceView";
import InvoiceActions from "@/components/orders/InvoiceActions";
import { computeTotals, type InvoiceDoc } from "@/lib/invoicing/engine";
import { INVOICE_STATUS, fmtDate, fmtMoney, todayRome } from "@/lib/orders/shared";
import { getProTexts } from "@/lib/i18n/server";
import { INVOICES_TEXTS } from "./invoices.texts";
import { ORDERS_TEXTS } from "./orders.texts";

type Row = {
  id: string; seller_id: string; buyer_id: string; status: "bozza" | "emessa" | "pagata" | "stornata"; number: string | null;
  issue_date: string | null; due_date: string | null; currency: string; doc: InvoiceDoc; paid_at: string | null; void_note: string | null;
  doc_type?: string; credit_of?: string | null; credit_full?: boolean; reminders_sent?: number;
};

// Una fattura (o nota di credito): il fornitore la prepara e la emette; il cliente la vede da emessa in poi.
export default async function InvoicePage({ id, backHref, backLabel }: { id: string; backHref: string; backLabel: string }) {
  const { t, locale } = await getProTexts(INVOICES_TEXTS);
  const { t: tOrd } = await getProTexts(ORDERS_TEXTS);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getNetworkUser();
  if (!user) redirect("/professionisti");
  const supabase = await createClient();
  const { data } = await supabase.from("network_invoices").select("*").eq("id", id).maybeSingle();
  const inv = data as Row | null;
  if (!inv) notFound();
  const role = inv.seller_id === user.id ? "seller" : "buyer";
  const credit = inv.doc_type === "TD04";
  const base = backHref.startsWith("/dashboard") ? "/dashboard/ordini/fatture" : "/rete/fatture";

  // Fattura collegata (per la nota di credito) e note di credito della fattura
  const [{ data: linkedRow }, { data: creditRows }] = await Promise.all([
    credit && inv.credit_of ? supabase.from("network_invoices").select("id, number, issue_date").eq("id", inv.credit_of).maybeSingle() : Promise.resolve({ data: null }),
    !credit ? supabase.from("network_invoices").select("id, number, issue_date, netto, status, credit_full").eq("credit_of", inv.id).neq("status", "bozza") : Promise.resolve({ data: null }),
  ]);
  const linked = linkedRow as { id: string; number: string | null; issue_date: string | null } | null;
  const credits = (creditRows ?? []) as { id: string; number: string; issue_date: string; netto: number; status: string; credit_full: boolean }[];
  let draftCredits: { id: string }[] = [];
  if (!credit && role === "seller") {
    const { data: d } = await supabase.from("network_invoices").select("id").eq("credit_of", inv.id).eq("status", "bozza");
    draftCredits = (d ?? []) as { id: string }[];
  }

  const st = INVOICE_STATUS[inv.status];
  const tot = computeTotals(inv.doc);
  const partialCredits = credits.filter((c) => c.status === "emessa" && !c.credit_full).reduce((s, c) => s + Number(c.netto), 0);
  const residuo = Math.max(0, Math.round((tot.netto - partialCredits) * 100) / 100);
  let bolloCharge = true;
  if (role === "seller" && inv.status === "bozza") {
    const { data: s } = await supabase.from("network_billing_settings").select("bollo_charge").eq("user_id", user.id).maybeSingle();
    bolloCharge = (s as { bollo_charge?: boolean } | null)?.bollo_charge ?? true;
  }
  const overdue = !credit && inv.status === "emessa" && !!inv.due_date && inv.due_date < todayRome();
  return (
    <div>
      <Link href={backHref} className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {backLabel}
      </Link>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">{role === "seller" ? `${credit ? t("creditNote") : t("invoice")} a ${inv.doc.buyer?.name ?? t("clientLower")}` : `${credit ? t("creditNote") : t("invoice")} da ${inv.doc.seller?.name ?? t("supplierLower")}`}</p>
          <h1 className="mt-1 text-3xl text-gr-primary">{inv.status === "bozza" ? (credit ? t("draftOfCredit") : t("draftOfInvoice")) : `${credit ? t("creditNote") : t("invoice")} ${inv.number}`}</h1>
          {credit && linked && (
            <p className="mt-1 text-sm text-slate-600">
              {inv.credit_full ? t("fullCredit") : t("partialCredit")} {t("ofInvoice")}{" "}
              <Link href={`${base}/${linked.id}`} className="font-medium text-gr-primary underline">{t("nOf", { n: linked.number ?? "" })}</Link> {t("ofDate", { date: fmtDate(linked.issue_date, undefined, locale) })}
            </p>
          )}
        </div>
        <div className="text-right">
          {credit ? (
            <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-semibold text-violet-800">{inv.status === "bozza" ? t("draft") : t("creditIssued")}</span>
          ) : (
            <span className={`rounded-full px-3 py-1 text-sm font-semibold ${overdue ? "bg-red-100 text-red-800" : st.tone}`}>{overdue ? t("overdue") : tOrd(`inv_${inv.status}` as const)}</span>
          )}
          <p className="mt-1 text-sm text-slate-600">
            {credit ? t("inCredit") : t("toPay")} <strong>{fmtMoney(credit ? tot.netto : residuo, inv.currency, locale)}</strong>
            {!credit && partialCredits > 0 ? <span className="text-slate-400">{t("breakdown", { inv: fmtMoney(tot.netto, inv.currency, locale), cred: fmtMoney(partialCredits, inv.currency, locale) })}</span> : null}
            {!credit && inv.status === "pagata" && inv.paid_at ? t("paidOn", { date: fmtDate(inv.paid_at, undefined, locale) }) : !credit && inv.due_date ? t("dueBy", { date: fmtDate(inv.due_date, undefined, locale) }) : ""}
          </p>
        </div>
      </div>
      {inv.status === "stornata" && inv.void_note && <p className="mb-4 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">Stornata: {inv.void_note}</p>}
      {credits.length > 0 && (
        <div className="mb-4 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900">
          <p className="flex items-center gap-2 font-semibold"><FileMinus size={15} /> {t("linkedCredits")}</p>
          <ul className="mt-1 space-y-0.5">
            {credits.map((c) => (
              <li key={c.id}>
                <Link href={`${base}/${c.id}`} className="underline">{t("nOf", { n: c.number })}</Link> {t("ofDate", { date: fmtDate(c.issue_date, undefined, locale) })} · {fmtMoney(Number(c.netto), inv.currency, locale)} {c.credit_full ? t("fullParen") : t("partialParen")}
              </li>
            ))}
          </ul>
        </div>
      )}
      {draftCredits.length > 0 && (
        <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("draftCreditExists")} <Link href={`/rete/fatture/${draftCredits[0].id}`} className="font-semibold underline">{t("openIt")}</Link>.
        </p>
      )}

      {role === "seller" && inv.status === "bozza" ? (
        <>
          {credit && (
            <p className="mb-4 rounded-xl bg-gr-cream px-4 py-3 text-sm text-slate-700">
              {inv.credit_full
                ? t("fullCreditHint")
                : t("partialCreditHint")}
            </p>
          )}
          <InvoiceEditor
            id={inv.id}
            initialDoc={inv.doc}
            initialNumber={inv.number ?? ""}
            initialIssue={inv.issue_date ?? todayRome()}
            initialDue={credit ? null : inv.due_date}
            currency={inv.currency}
            bolloCharge={bolloCharge}
            credit={credit}
          />
        </>
      ) : (
        <div className="space-y-5">
          <InvoiceActions
            id={inv.id}
            role={role}
            status={inv.status}
            canXml={inv.doc.seller?.country === "IT" && inv.currency === "EUR"}
            docType={inv.doc_type ?? "TD01"}
            overdue={overdue}
            remindersSent={inv.reminders_sent ?? 0}
            hasFullCredit={credits.some((c) => c.credit_full) || draftCredits.length > 0}
          />
          <InvoiceView
            doc={inv.doc}
            number={inv.number}
            issueDate={inv.issue_date}
            dueDate={inv.due_date}
            currency={inv.currency}
            status={inv.status}
            docType={inv.doc_type ?? "TD01"}
            linked={linked ? { number: linked.number, date: linked.issue_date } : null}
          />
        </div>
      )}
    </div>
  );
}
