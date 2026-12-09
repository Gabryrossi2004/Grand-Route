import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import type { Client } from "@/lib/types";
import ClientsList from "@/components/ClientsList";
import LeadsPanel from "@/components/LeadsPanel";
import { getProTexts } from "@/lib/i18n/server";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

export default async function ClientsPage() {
  const { t } = await getProTexts(CLIENTS_TEXTS);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .eq("owner_id", companyId)
    .order("full_name", { ascending: true });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("clients")}</h1>
        <Link
          href="/dashboard/clients/new"
          className="rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark"
        >
          {t("newClientBtn")}
        </Link>
      </div>

      <LeadsPanel ownerId={companyId} />

      <ClientsList clients={(clients as Client[]) || []} />
    </div>
  );
}
