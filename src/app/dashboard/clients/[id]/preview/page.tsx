import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import ClientTripsGrid, { type TripWithAgency } from "@/components/ClientTripsGrid";
import { getProTexts } from "@/lib/i18n/server";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

export default async function ClientPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { t } = await getProTexts(CLIENTS_TEXTS);
  const { id } = await params;
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .eq("owner_id", companyId)
    .single();
  if (!client) notFound();

  const { data: trips } = await supabase
    .from("trips")
    .select("*, profiles(agency_name, logo_url, brand_color)")
    .eq("client_id", id)
    .order("start_date", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={`/dashboard/clients/${id}`}
        className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> {t("backToClient")}
      </Link>

      <div className="mb-6 flex items-center gap-2 rounded-xl border border-gr-sand bg-gr-cream px-4 py-3">
        <Eye size={16} className="shrink-0 text-gr-primary" />
        <p className="text-sm text-[#11161b]">
          {t("previewA")}<strong>{client.full_name}</strong>{t("previewB")}
        </p>
      </div>

      <h1 className="mb-6 text-3xl font-medium tracking-tight text-gr-primary">{t("myTrips")}</h1>
      <ClientTripsGrid
        trips={(trips as TripWithAgency[]) || []}
        tripHref={(tripId) => `/dashboard/clients/${id}/preview/trips/${tripId}`}
        emptyMessage={t("noTripsForClient")}
      />
    </div>
  );
}
