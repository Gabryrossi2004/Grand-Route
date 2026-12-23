import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BUSINESS_KINDS } from "@/lib/network/kinds";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";
import ConfirmButton from "@/components/ConfirmButton";
import { resetUserMfa, setUserSuspended } from "@/lib/actions/admin";

type U = {
  id: string; email: string; full_name: string | null; agency_name: string | null; kind: string; created_at: string;
  last_sign_in_at: string | null; suspended_at: string | null; suspended_reason: string | null; is_admin: boolean; mfa_on?: boolean;
};

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; tipo?: string }> }) {
  const { q = "", tipo = "" } = await searchParams;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang, locale } = await getProTexts(ADMIN_TEXTS);
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : t("never"));
  const { data, error } = await supabase.rpc("admin_users", { p_query: q.trim() || null, p_kind: tipo || null, p_limit: 100, p_offset: 0 });
  const rows = (data ?? []) as U[];
  const label = (k: string) => (k === "cliente" ? t("uClient") : k === "viaggiatore" ? t("uTraveller") : kindLabelIn(k, lang));

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-4 text-3xl font-medium text-gr-primary">{t("uTitle")}</h1>
      <form className="mb-5 grid gap-2 sm:grid-cols-[1.5fr_1fr_auto]">
        <input name="q" defaultValue={q} placeholder={t("uSearchPh")} className={input} />
        <select name="tipo" defaultValue={tipo} className={input} aria-label={t("uType")}>
          <option value="">{t("uAll")}</option>
          {BUSINESS_KINDS.map((k) => (
            <option key={k} value={k}>{kindLabelIn(k, lang)}</option>
          ))}
          <option value="cliente">{t("uClients")}</option>
          <option value="viaggiatore">{t("uTravellers")}</option>
        </select>
        <button className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-semibold text-white">{t("uSearch")}</button>
      </form>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0062" })}</p>}
      <div className="grid gap-3">
        {rows.map((u) => (
          <article key={u.id} className={`rounded-2xl border bg-white p-4 shadow-sm ${u.suspended_at ? "border-[#b0413e]/50" : "border-gr-line"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words text-base font-semibold text-gr-primary">
                  {u.agency_name || u.full_name || u.email}
                  {u.is_admin && <span className="ml-2 rounded-full bg-gr-primary px-2 py-0.5 text-xs font-medium text-white">{t("uAdmin")}</span>}
                  {u.email.endsWith("@demo.grandroute.invalid") && <span className="ml-2 rounded-full bg-gr-accent-strong px-2 py-0.5 text-xs font-medium text-white">{t("uTest")}</span>}
                  {u.suspended_at && <span className="ml-2 rounded-full bg-[#b0413e] px-2 py-0.5 text-xs font-medium text-white">{t("aSuspended")}</span>}
                  {u.mfa_on && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">{t("aTwoStep")}</span>}
                </p>
                <p className="break-all text-sm text-slate-600">{u.email}</p>
              </div>
              <p className="text-right text-xs text-slate-500">
                {label(u.kind)}
                <br />
                {t("uJoinedLast", { date: fmt(u.created_at), last: fmt(u.last_sign_in_at) })}
              </p>
            </div>
            {!u.is_admin && (
              <form action={setUserSuspended} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="user_id" value={u.id} />
                {u.suspended_at ? (
                  <>
                    <p className="flex-1 text-sm text-slate-600">{t("uReason", { r: u.suspended_reason ?? "—" })}</p>
                    <input type="hidden" name="reason" value="" />
                    <button className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">{t("uReactivate")}</button>
                  </>
                ) : (
                  <>
                    <input name="reason" placeholder={t("uReasonPh")} required maxLength={300} className={`${input} min-w-[220px] flex-1`} />
                    <button className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white">{t("nSuspend")}</button>
                  </>
                )}
              </form>
            )}
            {!u.is_admin && u.mfa_on && (
              <form action={resetUserMfa} className="mt-2 flex flex-wrap items-center gap-2">
                <input type="hidden" name="user_id" value={u.id} />
                <ConfirmButton message={t("uResetConfirm")} className="rounded-full border border-gr-accent px-4 py-1.5 text-sm font-semibold text-gr-primary hover:bg-gr-cream">
                  {t("uReset")}
                </ConfirmButton>
              </form>
            )}
          </article>
        ))}
        {!error && rows.length === 0 && <p className="text-slate-500">{t("uNone")}</p>}
      </div>
    </div>
  );
}
