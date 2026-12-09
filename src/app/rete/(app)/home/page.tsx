import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getNetworkUser } from "@/lib/team";
import SupplierHomeView from "@/components/network/SupplierHomeView";
import { addDays, todayRome } from "@/lib/orders/shared";
import type { AgendaRow } from "@/lib/network/agenda";
import type { OnboardingStatus } from "@/lib/onboarding";
import { getProTexts } from "@/lib/i18n/server";
import { PARTNER_TEXTS } from "@/components/network/partner.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(PARTNER_TEXTS);
  return { title: t("t_home") };
}

// Home del fornitore: qui si caricano i dati, la pagina è in SupplierHomeView
export default async function SupplierHome({ searchParams }: { searchParams: Promise<{ iniziare?: string }> }) {
  const user = await getNetworkUser();
  if (!user) redirect("/professionisti?next=/rete/home");
  const { lang, locale } = await getProTexts(PARTNER_TEXTS);
  const supabase = await createClient();
  const today = todayRome();
  // «Per iniziare» riaperta dal link sotto il titolo
  const reopenStart = Boolean((await searchParams).iniziare);

  const [agendaRes, { data: acc }, { data: profile }, { count: filesCount }, { data: unread }, { data: collab }, { data: mail }, { data: drafts }, { data: onboarding }, { data: docs }] = await Promise.all([
    // dagli ultimi 3 giorni (da segnare come svolti) a 58 giorni avanti (richieste da confermare anche più avanti)
    supabase.rpc("network_agenda", { p_from: addDays(today, -3), p_to: addDays(today, 58) }),
    supabase.rpc("network_accounting_briefing"),
    supabase.from("network_profiles").select("business_name, status, cover_path, logo_path, tagline, gallery, listed").eq("user_id", user.id).maybeSingle(),
    supabase.from("network_files").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.rpc("network_unread_count"),
    supabase.rpc("network_collab_pending_count"),
    supabase.rpc("mail_unread_count"),
    supabase.rpc("network_reminder_drafts"),
    supabase.rpc("onboarding_status"),
    supabase.rpc("network_documents_summary"),
  ]);
  const hour = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Rome" }));

  return (
    <SupplierHomeView
      me={user.id}
      today={today}
      hour={hour}
      agendaError={!!agendaRes.error}
      agenda={(agendaRes.data ?? []) as AgendaRow[]}
      acc={acc}
      profile={profile}
      filesCount={filesCount}
      unread={unread}
      collab={collab}
      mail={mail}
      docs={(docs as { expired?: number; soon?: number; total?: number } | null) ?? null}
      onboarding={(onboarding as OnboardingStatus | null) ?? null}
      reopenStart={reopenStart}
      lang={lang}
      locale={locale}
      pendingAgencies={((drafts ?? []) as { sent_at: string | null }[]).filter((d) => !d.sent_at).length}
    />
  );
}
