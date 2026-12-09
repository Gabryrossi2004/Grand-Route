import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import DaySheet from "@/components/network/DaySheet";
import { todayRome } from "@/lib/orders/shared";
import { isIsoDate, type AgendaRow } from "@/lib/network/agenda";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_day") };
}

// Foglio del giorno: qui si caricano i dati, la pagina è in DaySheet
export default async function DaySheetPage({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  const user = await getNetworkUser();
  if (!user) redirect("/professionisti?next=/rete/giorno");
  const { data } = await searchParams;
  const today = todayRome();
  const day = isIsoDate(data) ? data : today;
  const supabase = await createClient();
  const [{ data: rows, error }, { data: np }, { data: pf }] = await Promise.all([
    supabase.rpc("network_agenda", { p_from: day, p_to: day }),
    supabase.from("network_profiles").select("business_name").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("agency_name, full_name").eq("id", user.id).maybeSingle(),
  ]);
  const name = (np as { business_name?: string } | null)?.business_name || (pf as { agency_name?: string; full_name?: string } | null)?.agency_name || (pf as { full_name?: string } | null)?.full_name || "";
  return <DaySheet rows={(rows ?? []) as AgendaRow[]} error={!!error} day={day} today={today} me={user.id} name={name} />;
}
