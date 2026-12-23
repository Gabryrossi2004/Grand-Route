import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { fetchAll } from "@/lib/fetchAll";
import type { Client, PromptStyle } from "@/lib/types";
import NewTripForm from "./NewTripForm";
import { defaultItineraryMode } from "@/lib/modules";
import { getProTexts } from "@/lib/i18n/server";
import { NEW_TRIP_TEXTS } from "@/components/newTrip.texts";

// La generazione con Zefiro può richiedere qualche decina di secondi (tre proposte in parallelo)
export const maxDuration = 120; // la ricerca delle strutture (Zefiro + web) può durare più di un minuto

export default async function NewTripPage() {
  const { t } = await getProTexts(NEW_TRIP_TEXTS);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const [clients, { data: promptStyles }, { data: company }] = await Promise.all([
    fetchAll<Pick<Client, "id" | "full_name" | "email">>((from, to) =>
      supabase.from("clients").select("id, full_name, email").eq("owner_id", companyId).order("full_name", { ascending: true }).order("id").range(from, to),
    ),
    supabase.from("prompt_styles").select("*").eq("owner_id", companyId).order("created_at", { ascending: true }),
    supabase.from("profiles").select("ai_preferences").eq("id", companyId).maybeSingle(),
  ]);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-3xl font-medium tracking-tight text-gr-primary">{t("pageTitle")}</h1>
      <NewTripForm
        clients={clients}
        promptStyles={(promptStyles as PromptStyle[]) || []}
        defaultMode={defaultItineraryMode((company as { ai_preferences?: unknown } | null)?.ai_preferences)}
      />
    </div>
  );
}
