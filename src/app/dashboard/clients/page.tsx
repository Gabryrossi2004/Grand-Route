import Link from "next/link";
import { FileUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { fetchAll } from "@/lib/fetchAll";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import ClientsList, { type ClientListItem } from "@/components/ClientsList";
import ExcelLink from "@/components/ExcelLink";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import LeadsPanel from "@/components/LeadsPanel";
import { getProTexts } from "@/lib/i18n/server";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

export default async function ClientsPage() {
  const { t } = await getProTexts(CLIENTS_TEXTS);
  const { t: ti } = await getProTexts(IMPORT_TEXTS);
  const { t: to } = await getProTexts(OFFICE_TEXTS);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";

  // all'elenco servono solo nome e contatti: i dati anagrafici cifrati restano nella scheda
  const clients = await fetchAll<ClientListItem>((from, to) =>
    supabase.from("clients").select("id, full_name, email, phone").eq("owner_id", companyId).order("full_name", { ascending: true }).order("id").range(from, to),
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("clients")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/importa" className="inline-flex items-center gap-1.5 rounded-md border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
            <FileUp size={15} aria-hidden /> {ti("importBtn")}
          </Link>
          {clients.length > 0 && <ExcelLink list="clienti" label={to("downloadExcel")} />}
          <Link
            href="/dashboard/clients/new"
            className="rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark"
          >
            {t("newClientBtn")}
          </Link>
        </div>
      </div>

      <LeadsPanel ownerId={companyId} />

      <ClientsList clients={clients} />
    </div>
  );
}
