import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";

type Row = { id: number; admin_label: string; action: string; target_id: string | null; target_label: string | null; detail: string | null; created_at: string };

const ACTIONS = ["sospendi", "riattiva", "reset_2fa", "invito_crea", "invito_revoca", "solo_invito", "demo_crea", "demo_rimuovi", "chiudi_account", "mfa_pro_on", "mfa_pro_off"] as const;

// Registro delle azioni degli amministratori: chi ha fatto cosa e quando
export default async function AdminLog() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, locale } = await getProTexts(ADMIN_TEXTS);
  const actionLabel = (a: string) => ((ACTIONS as readonly string[]).includes(a) ? t(`la_${a}` as "la_sospendi") : a);
  const { data, error } = await supabase.rpc("admin_log_list", { p_limit: 200 });
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("lTitle")}</h1>
      <p className="mb-5 text-base text-slate-600">{t("lIntro")}</p>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0089" })}</p>}
      <ul className="grid gap-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-xl border border-gr-line bg-white px-4 py-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-semibold text-gr-primary">{actionLabel(r.action)}{r.target_label ? ` · ${r.target_label}` : ""}</span>
              <span className="text-xs text-slate-500">
                {new Date(r.created_at).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {r.admin_label || t("lAdmin")}
              </span>
            </p>
            {r.detail && <p className="mt-0.5 text-sm text-slate-600">{r.detail}</p>}
          </li>
        ))}
        {!error && rows.length === 0 && <li className="text-slate-500">{t("lNone")}</li>}
      </ul>
    </div>
  );
}
