import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";
import ConfirmButton from "@/components/ConfirmButton";
import { closeAccount } from "@/lib/actions/admin";

type Req = {
  user_id: string; email: string; label: string | null; reason: string | null; requested_at: string; status: string; handled_at: string | null;
  kind: string; orders: number; invoices: number; trips: number; clients: number; team: number;
};

// Richieste di eliminazione degli account dei professionisti (i clienti si eliminano da soli, subito)
export default async function AdminDeletions() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang, locale } = await getProTexts(ADMIN_TEXTS);
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "");
  const STATUS: Record<string, string> = { in_attesa: t("dStWaiting"), annullata: t("dStCancelled"), completata: t("dStDone") };
  const { data, error } = await supabase.rpc("admin_deletion_requests");
  const rows = (data ?? []) as Req[];

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("dTitle")}</h1>
      <p className="mb-2 text-base text-slate-600">
        {t("dIntroA")}<strong>{t("dIntroB")}</strong>.
      </p>
      <ol className="mb-5 list-decimal space-y-1 pl-5 text-sm text-slate-600">
        <li>{t("d1")}</li>
        <li>{t("d2")}</li>
        <li>{t("d3")}</li>
      </ol>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0092" })}</p>}
      <div className="grid gap-3">
        {rows.map((r) => (
          <article key={r.user_id} className={`rounded-2xl border bg-white p-4 shadow-sm ${r.status === "in_attesa" ? "border-gr-accent-strong" : "border-gr-line"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-gr-primary">{r.label || r.email}</p>
                <p className="truncate text-sm text-slate-600">{r.email} · {kindLabelIn(r.kind, lang)}</p>
                <p className="mt-0.5 break-all text-xs text-slate-400">id: {r.user_id}</p>
              </div>
              <p className="text-right text-xs text-slate-500">
                <span className={`rounded-full px-2 py-0.5 font-semibold ${r.status === "in_attesa" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`}>{STATUS[r.status] ?? r.status}</span>
                <br />
                {t("dRequested", { date: fmt(r.requested_at) })}
                {r.handled_at ? ` · ${fmt(r.handled_at)}` : ""}
              </p>
            </div>
            {r.reason && <p className="mt-2 rounded-lg bg-gr-paper px-3 py-2 text-sm text-slate-700">«{r.reason}»</p>}
            <p className="mt-2 text-xs text-slate-500">
              {t("dCounts", { o: r.orders, i: r.invoices, t: r.trips, c: r.clients, m: r.team })}
            </p>
            {r.status === "in_attesa" && (
              <form action={closeAccount} className="mt-3">
                <input type="hidden" name="user_id" value={r.user_id} />
                <ConfirmButton
                  message={t("dConfirm", { name: r.label || r.email })}
                  className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white"
                >
                  {t("dClose")}
                </ConfirmButton>
              </form>
            )}
          </article>
        ))}
        {!error && rows.length === 0 && <p className="text-slate-500">{t("dNone")}</p>}
      </div>
    </div>
  );
}
