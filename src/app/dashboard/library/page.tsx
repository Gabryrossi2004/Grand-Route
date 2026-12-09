import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import type { ActivityTemplate, PromptStyle } from "@/lib/types";
import LibraryTabs from "@/components/LibraryTabs";
import { seedDefaultPromptStylesIfEmpty } from "./actions";
import { listAgencyItineraries } from "@/lib/actions/agencyItineraries";
import { getProTexts } from "@/lib/i18n/server";
import { LIBRARY_TEXTS } from "@/components/library.texts";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { t } = await getProTexts(LIBRARY_TEXTS);
  await seedDefaultPromptStylesIfEmpty();
  const { tab } = await searchParams;

  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const [{ data: templates }, { data: styles }, itineraries, { data: trips }] = await Promise.all([
    supabase.from("activity_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("prompt_styles").select("*").order("created_at", { ascending: true }),
    listAgencyItineraries(),
    supabase
      .from("trips")
      .select("id, title, destination")
      .eq("owner_id", companyId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("library")}</h1>
      </div>
      <p className="mb-6 text-sm text-slate-500">
        {t("libraryHint")}
      </p>

      <LibraryTabs
        templates={(templates as ActivityTemplate[]) || []}
        styles={(styles as PromptStyle[]) || []}
        itineraries={itineraries.ok ? itineraries.items : []}
        itinerariesNotReady={itineraries.ok ? null : itineraries.error}
        trips={(trips ?? []) as { id: string; title: string; destination: string | null }[]}
        initialTab={tab === "itinerari" || tab === "stili" ? tab : "blocchi"}
      />
    </div>
  );
}
