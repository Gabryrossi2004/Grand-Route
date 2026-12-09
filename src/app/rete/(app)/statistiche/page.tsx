import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import StatsView from "@/components/network/StatsView";
import { todayRome } from "@/lib/orders/shared";
import { isPeriod, periodRange, type StatsData } from "@/lib/network/stats";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_stats") };
}

// Statistiche del fornitore: servizi svolti, fatturato, incassi, clienti, andamento e visite alla vetrina
export default async function StatsPage({ searchParams }: { searchParams: Promise<{ periodo?: string }> }) {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/rete/statistiche");
  const { periodo: p } = await searchParams;
  const periodo = isPeriod(p) ? p : "3mesi";
  const { from, to } = periodRange(periodo, todayRome());
  const { t, lang, locale } = await getProTexts(PARTNER_TEXTS);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("network_stats", { p_from: from, p_to: to });
  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("t_stats")}</h1>
      <p className="mt-2 max-w-2xl text-base text-slate-600">{t("statsIntro")}</p>
      <div className="mt-5">
        {error || !data ? (
          <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0070")}</p>
        ) : (
          <StatsView data={data as StatsData} periodo={periodo} lang={lang} locale={locale} />
        )}
      </div>
    </div>
  );
}
