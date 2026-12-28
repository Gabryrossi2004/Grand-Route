import { notFound, redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import InvoiceView from "@/components/orders/InvoiceView";
import PrintLetterhead from "@/components/print/PrintLetterhead";
import { proNames } from "@/lib/clientTrips";
import { getProLang } from "@/lib/i18n/server";
import { fetchLogoShape } from "@/lib/logoShape";
import PrintButton from "@/components/orders/PrintButton";
import type { InvoiceDoc } from "@/lib/invoicing/engine";

export const metadata = { title: "Fattura" };

// Pagina pulita da stampare o salvare in PDF (dal browser: Stampa → Salva come PDF)
export default async function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const user = await getCachedUser();
  if (!user) redirect("/professionisti");
  const supabase = await createClient();
  const { data } = await supabase.from("network_invoices").select("number, issue_date, due_date, currency, status, doc, seller_id").eq("id", id).maybeSingle();
  const inv = data as { number: string | null; issue_date: string | null; due_date: string | null; currency: string; status: string; doc: InvoiceDoc; seller_id: string } | null;
  if (!inv) notFound();
  // intestata a chi emette; indirizzo e partita IVA sono già nella fattura, sotto «Fornitore»
  const [[seller], logoShape, lang] = await Promise.all([proNames(supabase, [inv.seller_id]), fetchLogoShape(supabase, inv.seller_id), getProLang()]);
  return (
    <main className="mx-auto w-full max-w-3xl bg-white px-4 py-6 print:max-w-none print:p-0">
      <div className="mb-4 flex justify-end print:hidden">
        <PrintButton />
      </div>
      <PrintLetterhead mode="both" lang={lang} head={{ name: inv.doc.seller?.name ?? "", logoUrl: seller?.logo_url ?? null, logoShape, contacts: "" }} />
      <InvoiceView titleTag="h1" doc={inv.doc} number={inv.number} issueDate={inv.issue_date} dueDate={inv.due_date} currency={inv.currency} status={inv.status} />
    </main>
  );
}
