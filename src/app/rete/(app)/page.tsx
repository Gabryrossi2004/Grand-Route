import { createClient } from "@/lib/supabase/server";
import { countryNameIn, countryOptionsIn } from "@/lib/geo/countryCodes";
import { BUSINESS_KINDS } from "@/lib/network/kinds";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";
import ProfileCard, { type NetworkRow } from "@/components/network/ProfileCard";
import PartnerSearchBar from "@/components/network/PartnerSearchBar";
import { matchesWords, parseSearch } from "@/lib/network/search";

// Elenco dei professionisti verificati: si cerca per paese, tipo di attività o parola.
// Email e telefono non si vedono: si scrive una richiesta e chi riceve risponde.
export default async function NetworkHome({ searchParams }: { searchParams: Promise<{ q?: string; paese?: string; tipo?: string }> }) {
  const { q = "", paese = "", tipo = "" } = await searchParams;
  const { t, lang } = await getProTexts(PARTNER_TEXTS);
  const supabase = await createClient();
  // Dalle parole capisce paese e tipo di attività; le altre parole devono comparire tutte nel profilo
  const parsed = parseSearch(q);
  const country = paese || parsed.country || null;
  const kind = tipo || parsed.kind || null;
  const longest = [...parsed.words].sort((a, b) => b.length - a.length)[0] ?? null;
  const search = (query: string | null) =>
    supabase.rpc("network_search", { p_query: query, p_country: country, p_kind: kind, p_limit: 60, p_offset: 0 });
  let { data, error } = await search(longest);
  // la parola può stare in un campo che il database non guarda (lingue, slogan, nome del paese): si filtra qui
  if (!error && longest && (data ?? []).length === 0) ({ data, error } = await search(null));
  const rows = ((data ?? []) as NetworkRow[]).filter((r) => matchesWords(r, parsed.words));
  const countries = countryOptionsIn(lang);
  const understood = [
    ...(!tipo && parsed.kind ? [kindLabelIn(parsed.kind, lang)] : []),
    ...(!paese && parsed.country ? [countryNameIn(parsed.country, lang)] : []),
  ];

  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary sm:text-4xl">{t("findTitle")}</h1>
      <p className="mt-2 max-w-xl text-base text-slate-600">
        {t("findIntro")}
      </p>

      <PartnerSearchBar
        q={q}
        paese={paese}
        tipo={tipo}
        countries={countries}
        kinds={BUSINESS_KINDS.map((k) => ({ value: k, label: kindLabelIn(k, lang) }))}
      >
        {understood.length > 0 && !error && (
          <p className="mt-3 text-sm text-slate-600">
            {t("searchingFor")} {understood.map((u) => <span key={u} className="mr-1.5 rounded-full bg-gr-primary/10 px-2 py-0.5 font-medium text-gr-primary">{u}</span>)}
            {parsed.words.length > 0 && <span className="text-slate-500">{t("withWords", { words: parsed.words.join(" ") })}</span>}
          </p>
        )}
        {error ? (
          <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {t("needs0061")}
          </p>
        ) : rows.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-gr-line bg-white/60 p-8 text-center text-slate-600">
            <p className="text-lg font-medium text-gr-primary">{t("noneFound")}</p>
            <p className="mt-1 text-sm">
              {q || paese || tipo ? t("fewerWords") : t("justStarted")}
            </p>
          </div>
        ) : (
          <>
            <p className="mt-5 text-sm text-slate-500">{rows.length === 1 ? t("pro1") : t("proN", { n: rows.length })}</p>
            <div className="mt-2 grid gap-3">
              {rows.map((r) => (
                <ProfileCard lang={lang} key={r.user_id} row={r} />
              ))}
            </div>
          </>
        )}
      </PartnerSearchBar>
    </div>
  );
}
