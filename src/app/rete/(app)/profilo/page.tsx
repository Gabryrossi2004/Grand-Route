import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Clock, XCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import { getBusinessKind } from "@/lib/network/server";
import { KIND_FIELDS, KIND_TYPE_KEY, isBusinessKind, isTradeKind, type BusinessKind } from "@/lib/network/kinds";
import ProfileForm from "@/components/network/ProfileForm";
import ShowcaseEditor, { type ShowcaseFile } from "@/components/network/ShowcaseEditor";
import type { Values } from "@/components/network/BusinessFields";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import Bold from "@/lib/i18n/Bold";

const STATUS_TONE = {
  bozza: "bg-slate-100 text-slate-700",
  in_verifica: "bg-amber-100 text-amber-800",
  verificato: "bg-emerald-100 text-emerald-800",
  rifiutato: "bg-red-100 text-red-800",
  sospeso: "bg-red-100 text-red-800",
} as const;
type StatusKey = keyof typeof STATUS_TONE;

export default async function NetworkProfilePageEdit() {
  const user = await getNetworkUser();
  const { t, lang } = await getProTexts(PARTNER_TEXTS);
  if (!user) redirect("/professionisti?next=/rete/profilo");
  const supabase = await createClient();
  const kindFromProfile = await getBusinessKind();
  const { data: row, error } = await supabase.from("network_profiles").select("*").eq("user_id", user.id).maybeSingle();

  if (error)
    return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0061")}</p>;

  const r = row as (Record<string, unknown> & { kind?: string; status?: string; status_note?: string | null; listed?: boolean; kind_data?: Record<string, string | string[]> }) | null;
  const kind: BusinessKind = (isBusinessKind(r?.kind) ? r.kind : kindFromProfile) ?? "agenzia";

  const values: Values = {};
  if (r) {
    for (const k of ["business_name", "legal_form", "country", "vat_number", "tax_code", "sdi_code", "pec", "address", "postal_code", "city", "province", "phone", "website", "description"]) {
      values[k] = (r[k] as string | null) ?? "";
    }
    for (const k of ["countries_served", "languages", "specialties"]) values[k] = (r[k] as string[]) ?? [];
    for (const f of KIND_FIELDS[kind]) {
      const v = r.kind_data?.[f.key];
      if (v !== undefined) values[`kd_${f.key}`] = v;
    }
    // «Che cosa fai» è anche la prima etichetta dell'elenco: nel modulo si sceglie una volta sola, qui si toglie dalle etichette
    const typeKey = KIND_TYPE_KEY[kind];
    const typeLabel = typeKey ? r.kind_data?.[typeKey] : undefined;
    if (typeof typeLabel === "string") values.specialties = ((values.specialties as string[]) ?? []).filter((x) => x !== typeLabel.slice(0, 60));
  }
  const stKey = r?.status && r.status in STATUS_TONE ? (r.status as StatusKey) : null;
  const st = stKey ? { label: t(`st_${stKey}`), tone: STATUS_TONE[stKey], text: t(`st_${stKey}_t`) } : null;
  const showcaseReady = !!r && "gallery" in r;
  let files: ShowcaseFile[] = [];
  if (showcaseReady) {
    const { data: fileRows } = await supabase.from("network_files").select("id, title, path, size_bytes, visibility").eq("user_id", user.id).order("created_at", { ascending: false });
    files = (fileRows ?? []) as ShowcaseFile[];
  }

  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("myProfileTitle")}</h1>
      <Link href="/sicurezza" className="mt-1 inline-block text-sm font-medium text-gr-muted underline decoration-gr-accent underline-offset-4 hover:text-gr-primary">
        {t("security2fa")}
      </Link>
      <p className="mt-2 max-w-xl text-base text-slate-600">
        {kindLabelIn(kind, lang)}. {t("privateData")}
      </p>
      {st ? (
        <div className={`mt-4 flex items-start gap-3 rounded-2xl p-4 ${st.tone}`}>
          {r?.status === "verificato" ? <BadgeCheck size={20} /> : r?.status === "in_verifica" || r?.status === "bozza" ? <Clock size={20} /> : <XCircle size={20} />}
          <div>
            <p className="font-semibold">{st.label}</p>
            <p className="text-sm">{st.text}</p>
            {r?.status_note && <p className="mt-1 text-sm italic">{t("teamNote", { note: r.status_note })}</p>}
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-gr-cream p-4 text-sm text-slate-700">{t("noProfileYet")}</p>
      )}
      {r && (
        <div className="mt-6">
          {showcaseReady ? (
            <ShowcaseEditor
              userId={user.id}
              data={{
                cover_path: (r.cover_path as string | null) ?? null,
                logo_path: (r.logo_path as string | null) ?? null,
                tagline: (r.tagline as string | null) ?? null,
                brand_color: (r.brand_color as string | null) ?? null,
                gallery: (r.gallery as string[] | null) ?? [],
              }}
              files={files}
            />
          ) : (
            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0064")}</p>
          )}
        </div>
      )}
      {!r && (
        <div className="mt-6 rounded-2xl border border-dashed border-gr-accent-strong bg-white p-5">
          <p className="text-base font-semibold text-gr-primary">{t("showcaseLocked")}</p>
          <p className="mt-1 text-sm text-slate-600">
            <Bold text={t("showcaseUnlock")} />
          </p>
        </div>
      )}
      <h2 className="mt-8 text-xl font-semibold text-gr-primary">{t("businessData")}</h2>
      <div className="mt-3">
        <ProfileForm kind={kind} kindLocked={!!kindFromProfile && !isTradeKind(kindFromProfile)} values={values} listed={r?.listed ?? true} />
      </div>
    </div>
  );
}

