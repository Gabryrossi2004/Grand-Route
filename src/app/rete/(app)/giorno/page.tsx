import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import DaySheet from "@/components/network/DaySheet";
import { cleanContacts, fetchLetterhead, NETWORK_CONTACT_COLUMNS, networkContacts, type NetworkContacts } from "@/lib/letterhead";
import { mediaUrl } from "@/lib/network/media";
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
  const [{ data: rows, error }, { data: np }, own, { t }] = await Promise.all([
    supabase.rpc("network_agenda", { p_from: day, p_to: day }),
    supabase.from("network_profiles").select(`business_name, logo_path, ${NETWORK_CONTACT_COLUMNS}`).eq("user_id", user.id).maybeSingle(),
    fetchLetterhead(supabase, user.id),
    getProTexts(PARTNER_TEXTS),
  ]);
  const net = np as unknown as (NetworkContacts & { business_name: string | null; logo_path: string | null }) | null;
  // guide, autisti e strutture non hanno le Impostazioni del gestionale: la carta intestata si fa con il profilo della Rete
  const head = {
    ...own,
    name: net?.business_name || own.name,
    logoUrl: mediaUrl(net?.logo_path, 330) ?? own.logoUrl,
    contacts: cleanContacts(own.contacts) || networkContacts(net, t("vatShort")),
  };
  return <DaySheet rows={(rows ?? []) as AgendaRow[]} error={!!error} day={day} today={today} me={user.id} head={head} />;
}
