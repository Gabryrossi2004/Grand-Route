import Link from "next/link";
import { UserPlus } from "lucide-react";
import ExcelLink from "@/components/ExcelLink";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import SalesBoard from "@/components/sales/SalesBoard";
import { SALES_TEXTS } from "@/components/sales/sales.texts";
import TripsTabs from "@/components/sales/TripsTabs";
import { romeToday } from "@/lib/destinationInfo";
import { getProTexts } from "@/lib/i18n/server";
import { isPhase, salesTotals } from "@/lib/salesPhase";
import { loadQuotes } from "@/lib/salesData";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";

export async function generateMetadata() {
  const { t } = await getProTexts(SALES_TEXTS);
  return { title: t("title") };
}

// I preventivi per fase: da inviare, inviati, in trattativa, vinti, persi. Tutto dai dati dei viaggi, senza AI.
export default async function QuotesPage({ searchParams }: { searchParams: Promise<{ fase?: string; vista?: string }> }) {
  const [{ fase, vista }, { t }, supabase, team, people] = await Promise.all([searchParams, getProTexts(SALES_TEXTS), createClient(), getTeamContext(), getTeamPeople()]);
  const { t: to } = await getProTexts(OFFICE_TEXTS);
  const companyId = team?.companyId ?? "";
  const today = romeToday();
  const [{ quotes, withoutClient }, { count: requests }] = await Promise.all([
    loadQuotes(supabase, companyId, today),
    supabase.from("agency_leads").select("id", { count: "exact", head: true }).eq("owner_id", companyId).eq("status", "nuova"),
  ]);

  return (
    <div>
      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
          {quotes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <ExcelLink list="preventivi" label={to("downloadExcel")} />
              <ExcelLink list="pagamenti" label={to("paymentsExcel")} />
            </div>
          )}
        </div>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">{t("intro")}</p>
      </div>
      <TripsTabs current="quotes" />
      {Boolean(requests) && (
        <Link href="/dashboard/clients" className="mb-5 flex w-fit max-w-full items-center gap-2 rounded-xl border border-gr-accent bg-gr-cream px-4 py-2.5 text-sm font-medium text-gr-primary hover:bg-gr-sand">
          <UserPlus size={16} aria-hidden className="shrink-0" /> {t(requests === 1 ? "newRequests_one" : "newRequests_other", { n: requests ?? 0 })}
        </Link>
      )}
      <SalesBoard
        quotes={quotes}
        totals={salesTotals(quotes, today)}
        today={today}
        withoutClient={withoutClient}
        initialPhase={isPhase(fase) ? fase : undefined}
        initialStale={vista === "richiamare"}
        team={team && people.length > 0 ? { userId: team.userId, names: Object.fromEntries(people.map((p) => [p.id, p.name])) } : null}
      />
    </div>
  );
}
