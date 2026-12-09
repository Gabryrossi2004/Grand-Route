import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { kindLabel } from "@/lib/network/kinds";
import ConfirmButton from "@/components/ConfirmButton";
import { closeAccount } from "@/lib/actions/admin";

type Req = {
  user_id: string; email: string; label: string | null; reason: string | null; requested_at: string; status: string; handled_at: string | null;
  kind: string; orders: number; invoices: number; trips: number; clients: number; team: number;
};
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }) : "");
const STATUS: Record<string, string> = { in_attesa: "In attesa", annullata: "Annullata dall'utente", completata: "Chiusa" };

// Richieste di eliminazione degli account dei professionisti (i clienti si eliminano da soli, subito)
export default async function AdminDeletions() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { data, error } = await supabase.rpc("admin_deletion_requests");
  const rows = (data ?? []) as Req[];

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Amministrazione
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">Eliminazione degli account</h1>
      <p className="mb-2 text-base text-slate-600">
        I professionisti chiedono di eliminare l&apos;account da «Sicurezza e accesso». Va chiuso <strong>entro 30 giorni</strong>.
      </p>
      <ol className="mb-5 list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li>Scrivi all&apos;utente (email qui sotto) che stai chiudendo l&apos;account: dopo, l&apos;email non sarà più visibile.</li>
        <li>Premi «Chiudi l&apos;account»: si cancellano clienti, viaggi, fornitori, documenti e dati personali; ordini, fatture e messaggi con i partner restano, con il nome «Account eliminato»; l&apos;accesso viene bloccato.</li>
        <li>Togli i suoi file dal pannello Supabase: Storage → in ogni cartella, la cartella che ha per nome l&apos;id dell&apos;account (scritto sotto).</li>
      </ol>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Serve l&apos;aggiornamento del database 0092 (Supabase → SQL Editor).</p>}
      <div className="grid gap-3">
        {rows.map((r) => (
          <article key={r.user_id} className={`rounded-2xl border bg-white p-4 shadow-sm ${r.status === "in_attesa" ? "border-gr-accent-strong" : "border-gr-line"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-gr-primary">{r.label || r.email}</p>
                <p className="truncate text-sm text-slate-600">{r.email} · {kindLabel(r.kind)}</p>
                <p className="mt-0.5 break-all text-xs text-slate-400">id: {r.user_id}</p>
              </div>
              <p className="text-right text-xs text-slate-500">
                <span className={`rounded-full px-2 py-0.5 font-semibold ${r.status === "in_attesa" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`}>{STATUS[r.status] ?? r.status}</span>
                <br />
                Richiesta il {fmt(r.requested_at)}
                {r.handled_at ? ` · ${fmt(r.handled_at)}` : ""}
              </p>
            </div>
            {r.reason && <p className="mt-2 rounded-lg bg-gr-paper px-3 py-2 text-sm text-slate-700">«{r.reason}»</p>}
            <p className="mt-2 text-xs text-slate-500">
              Ordini {r.orders} · fatture {r.invoices} (restano) · viaggi {r.trips} · clienti {r.clients} (si cancellano) · colleghi nel team {r.team}
            </p>
            {r.status === "in_attesa" && (
              <form action={closeAccount} className="mt-3">
                <input type="hidden" name="user_id" value={r.user_id} />
                <ConfirmButton
                  message={`Chiudere l'account di ${r.label || r.email}? Non si può annullare.`}
                  className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white"
                >
                  Chiudi l&apos;account
                </ConfirmButton>
              </form>
            )}
          </article>
        ))}
        {!error && rows.length === 0 && <p className="text-slate-500">Nessuna richiesta.</p>}
      </div>
    </div>
  );
}
