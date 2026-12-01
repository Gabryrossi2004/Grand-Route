import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import DocumentsManager from "@/components/network/DocumentsManager";
import { todayRome } from "@/lib/orders/shared";
import { sortDocs, type DocRow } from "@/lib/network/documents";

export const metadata = { title: "Documenti e scadenze" };

// Documenti con scadenza (patente, assicurazione, licenza…): privati, con promemoria automatico prima della scadenza.
export default async function DocumentsPage() {
  const user = await getNetworkUser();
  if (!user) redirect("/professionisti?next=/rete/documenti");
  const supabase = await createClient();
  const { data, error } = await supabase.from("network_documents").select("id, kind, title, expires_on, note, path, size_bytes, mime").eq("user_id", user.id);
  return <DocumentsManager userId={user.id} today={todayRome()} docs={sortDocs((data ?? []) as DocRow[])} notReady={!!error} />;
}
