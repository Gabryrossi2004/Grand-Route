import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { countryNameIn } from "@/lib/geo/countryCodes";
import { KIND_FIELDS, isBusinessKind } from "@/lib/network/kinds";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { kx } from "@/lib/network/kinds.en";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";
import { setNetworkStatus } from "@/lib/actions/network";

type Row = {
  user_id: string; email: string; full_name: string | null; kind: string; business_name: string; legal_form: string | null; country: string;
  vat_number: string; tax_code: string | null; sdi_code: string | null; pec: string | null; address: string; postal_code: string | null;
  city: string; province: string | null; phone: string; website: string | null; description: string; countries_served: string[];
  languages: string[]; specialties: string[]; kind_data: Record<string, string | string[]>; status: string; status_note: string | null;
  listed: boolean; created_at: string;
};

const TABS = [
  { key: "in_verifica", label: "nTabPending" },
  { key: "verificato", label: "nTabVerified" },
  { key: "rifiutato", label: "nTabRejected" },
  { key: "sospeso", label: "nTabSuspended" },
] as const;

// Verifica dei profili della Rete (solo amministratori): si controllano partita IVA, licenze e assicurazioni, poi si approva.
export default async function AdminNetwork({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "in_verifica" } = await searchParams;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang } = await getProTexts(ADMIN_TEXTS);
  const country = (c: string) => countryNameIn(c, lang);
  const { data, error } = await supabase.rpc("network_admin_list", { p_status: s });
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <Link href="/dashboard/settings" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("backSettings")}
      </Link>
      <h1 className="mb-4 text-3xl font-medium text-gr-primary">{t("nTitle")}</h1>
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <Link key={tab.key} href={`/dashboard/admin/rete?s=${tab.key}`} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${s === tab.key ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}>
            {t(tab.label)}
          </Link>
        ))}
      </div>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("nNeedDb")}</p>}
      {!error && rows.length === 0 && <p className="text-slate-500">{t("nEmpty")}</p>}
      <div className="grid gap-4">
        {rows.map((r) => {
          const fields = isBusinessKind(r.kind) ? KIND_FIELDS[r.kind] : [];
          return (
            <details key={r.user_id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm" open={s === "in_verifica"}>
              <summary className="cursor-pointer text-base font-semibold text-gr-primary">
                {r.business_name} <span className="text-sm font-normal text-slate-500">· {kindLabelIn(r.kind, lang)} · {r.city}, {country(r.country)}</span>
              </summary>
              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <Item k={t("nContact")} v={`${r.full_name ?? ""} — ${r.email}`} />
                <Item k={t("nPhone")} v={r.phone} />
                <Item k={t("nLegal")} v={r.legal_form} />
                <Item k={t("nVat")} v={r.vat_number} />
                <Item k={t("nTax")} v={r.tax_code} />
                <Item k={t("nSdi")} v={[r.sdi_code, r.pec].filter(Boolean).join(" / ")} />
                <Item k={t("nAddress")} v={`${r.address}, ${r.postal_code ?? ""} ${r.city} ${r.province ?? ""}`} />
                <Item k={t("nSite")} v={r.website} />
                <Item k={t("nCountries")} v={r.countries_served.map(country).join(", ")} />
                <Item k={t("nLanguages")} v={r.languages.join(", ")} />
                {fields.filter((f) => r.kind_data[f.key] !== undefined).map((f) => {
                  const v = r.kind_data[f.key];
                  return <Item key={f.key} k={kx(f.label, lang)} v={Array.isArray(v) ? v.join(", ") : v} />;
                })}
              </dl>
              <p className="mt-3 whitespace-pre-line rounded-xl bg-gr-cream p-3 text-sm text-slate-700">{r.description}</p>
              <form action={setNetworkStatus} className="mt-4 flex flex-wrap items-end gap-2">
                <input type="hidden" name="user_id" value={r.user_id} />
                <label className="min-w-[220px] flex-1 text-xs font-medium text-slate-600">
                  {t("nNote")}
                  <input name="note" defaultValue={r.status_note ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                </label>
                <button name="status" value="verificato" className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">{t("nVerify")}</button>
                <button name="status" value="rifiutato" className="rounded-full bg-amber-600 px-4 py-2 text-sm font-semibold text-white">{t("nAskFix")}</button>
                <button name="status" value="sospeso" className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white">{t("nSuspend")}</button>
              </form>
            </details>
          );
        })}
      </div>
    </div>
  );
}

function Item({ k, v }: { k: string; v: string | null | undefined }) {
  if (!v || !v.trim()) return null;
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
      <dd className="text-slate-800">{v}</dd>
    </div>
  );
}
