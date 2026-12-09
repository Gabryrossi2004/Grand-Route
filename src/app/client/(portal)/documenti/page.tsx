import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { decryptField } from "@/lib/encryption";
import type { Client } from "@/lib/types";
import ClientDetailsFields from "@/components/ClientDetailsFields";
import SubmitButton from "@/components/SubmitButton";
import { updateClientTravelDocuments } from "../actions";
import ClientFiles from "@/components/ClientFiles";
import { listClientUploads } from "@/lib/actions/clientUploads";
import { getT } from "@/lib/i18n/server";

export default async function ClientDocumentsPage() {
  const { t } = await getT();
  const supabase = await createClient();
  const user = await getCachedUser();

  const { data: rows } = await supabase.from("clients").select("*").eq("user_id", user?.id ?? "");
  const clients = ((rows as Client[]) || []).map((client) => ({
    ...client,
    date_of_birth: decryptField(client.date_of_birth),
    place_of_birth: decryptField(client.place_of_birth),
    nationality: decryptField(client.nationality),
    fiscal_code: decryptField(client.fiscal_code),
    residence_address: decryptField(client.residence_address),
    id_card_number: decryptField(client.id_card_number),
    id_card_expiry: decryptField(client.id_card_expiry),
    passport_number: decryptField(client.passport_number),
    passport_expiry: decryptField(client.passport_expiry),
  }));

  // Per ogni scheda: se l'agenzia permette di caricare i documenti e quali file ci sono già (senza la migrazione 0090 non compare nulla)
  const uploads = await Promise.all(
    clients.map(async (c) => {
      const { data: st } = await supabase.rpc("client_upload_state", { p_client: c.id });
      const state = (st ?? null) as { allowed?: boolean; agency?: string } | null;
      return { allowed: Boolean(state?.allowed), agency: state?.agency ?? "", rows: state ? await listClientUploads(c.id) : [] };
    }),
  );

  return (
    <div>
      <Link href="/client" className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900">
        <ArrowLeft size={14} /> {t("portal.backToTrips")}
      </Link>
      <h1 className="mb-2 text-3xl font-medium tracking-tight text-gr-primary">
        {t("details.title")}
      </h1>
      <p className="mb-6 pl-3 text-sm text-slate-500">
        {t("details.intro")}
      </p>

      {clients.length === 0 && (
        <p className="text-sm text-slate-500">{t("details.noClient")}</p>
      )}

      {clients.map((client, index) => (
        <div key={client.id} className="mb-6">
        <form action={updateClientTravelDocuments.bind(null, client.id)}>
          {clients.length > 1 && (
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t("details.recordOf", { n: index + 1, total: clients.length })}
            </p>
          )}
          <ClientDetailsFields client={client} defaultOpen summaryLabel={t("details.summary")} />
          <div className="mt-3 flex justify-end">
            <SubmitButton
              pendingLabel={t("common.saving")}
              className="rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
            >
              {t("common.save")}
            </SubmitButton>
          </div>
        </form>
        <ClientFiles clientId={client.id} userId={user?.id} rows={uploads[index].rows} mode="client" allowed={uploads[index].allowed} agency={uploads[index].agency} />
        </div>
      ))}
    </div>
  );
}
