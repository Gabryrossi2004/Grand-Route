import Link from "next/link";
import { Archive, BookOpen, ChevronRight, Gift, Palette, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import AccountModeCard from "@/components/team/AccountModeCard";
import type { Profile } from "@/lib/types";
import SettingsForm from "./SettingsForm";
import LogoUploader from "./LogoUploader";
import PrintContactsCard from "./PrintContactsCard";
import { cleanContacts, NETWORK_CONTACT_COLUMNS, networkContacts, type NetworkContacts } from "@/lib/letterhead";
import AiRulesCard from "./AiRulesCard";
import { ASSISTANT_NAME } from "@/lib/assistant";
import ZefiroCard from "./ZefiroCard";
import DesktopZefiroCard from "./DesktopZefiroCard";
import ZefiroUsageCard from "./ZefiroUsageCard";
import ClientZefiroCard from "./ClientZefiroCard";
import OpsSettingsCard from "./OpsSettingsCard";
import ModulesCard from "./ModulesCard";
import { defaultItineraryMode, isModuleOn, modulesOff } from "@/lib/modules";
import AutoMessagesCard from "./AutoMessagesCard";
import ClientUploadsCard from "./ClientUploadsCard";
import { parseAiPlan } from "@/lib/aiPricing";
import { getAiUsageSummary } from "@/lib/aiQuota";
import { parseLogoShape } from "@/lib/logoShape";
import { getAvatarStyle, isAvatarVisible, isDesktopOn } from "@/lib/assistant";
import { getProTexts } from "@/lib/i18n/server";
import { SETTINGS_TEXTS } from "./settings.texts";

export default async function SettingsPage() {
  const { t } = await getProTexts(SETTINGS_TEXTS);
  const supabase = await createClient();
  const team = await getTeamContext();
  const titolare = team?.isTitolare ?? true;

  // Profilo dell'agenzia (per un collaboratore: quello dell'agenzia in cui lavora) e il proprio, per le preferenze personali
  const [{ data: company }, { data: own }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", team?.companyId ?? "").single(),
    team?.isMember ? supabase.from("profiles").select("*").eq("id", team.userId).single() : Promise.resolve({ data: null }),
  ]);
  const profile = (own
    ? {
        ...(company as Profile),
        ui_font_size: (own as Profile).ui_font_size,
        ui_font_family: (own as Profile).ui_font_family,
        notify_trips: (own as Profile).notify_trips,
        notify_community: (own as Profile).notify_community,
        notify_emergencies: (own as Profile).notify_emergencies,
      }
    : company) as Profile | null;

  const kind = (company as { business_kind?: string | null } | null)?.business_kind ?? null;

  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  const usage = await getAiUsageSummary();
  // contatti della carta intestata: finché non ci sono si propongono quelli del profilo nella Rete
  const contacts = cleanContacts((profile as Profile | null)?.ai_preferences?.print_contacts);
  const { data: network } = titolare && !contacts
    ? await supabase.from("network_profiles").select(NETWORK_CONTACT_COLUMNS).eq("user_id", team?.companyId ?? "").maybeSingle()
    : { data: null };

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>

      <Link
        href="/dashboard/settings/guida"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-gradient-to-r from-gr-cream to-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
            <BookOpen size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("guideTitle")}</span>
            <span className="block text-xs text-slate-500">
              {t("guideHint")}
            </span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-500" />
      </Link>

      <Link
        href="/dashboard/settings/vantaggi"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
            <Gift size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("perksTitle")}</span>
            <span className="block text-xs text-slate-500">{t("perksHint")}</span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-500" />
      </Link>

      <Link
        href="/dashboard/settings/personalizza"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
            <Palette size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("colorsAndWorkspaceTitle")}</span>
            <span className="block text-xs text-slate-500">{t("colorsAndWorkspaceHint")}</span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-500" />
      </Link>

      {titolare && team && <AccountModeCard mode={team.accountMode} />}

      <ModulesCard
        initialOff={modulesOff((profile as Profile | null)?.ai_preferences)}
        initialItinerary={defaultItineraryMode((profile as Profile | null)?.ai_preferences)}
        canEdit={titolare}
        suggested={kind === "agenzia" ? "agenzia" : kind === "tour_operator" || kind === "dmc" ? "tour_operator" : null}
      />

      {titolare && (
      <Link
        href="/dashboard/settings/viaggiatori"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
            <Users size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("showcaseTitle")}</span>
            <span className="block text-xs text-slate-500">{t("showcaseHint")}</span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-500" />
      </Link>
      )}

      <Link
        href="/dashboard/settings/zefiro"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-accent-strong text-white">
            <Archive size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("archiveTitle", { name: ASSISTANT_NAME })}</span>
            <span className="block text-xs text-slate-500">
              {t("archiveHint")}
            </span>
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-slate-500" />
      </Link>

      {titolare && (
        <div id="logo" className="scroll-mt-24">
          <LogoUploader logoUrl={(profile as Profile).logo_url} initialShape={parseLogoShape((profile as Profile).logo_shape)} />
        </div>
      )}
      {titolare && (
        <PrintContactsCard
          head={{ name: (profile as Profile).agency_name || (profile as Profile).full_name || "", logoUrl: (profile as Profile).logo_url, logoShape: parseLogoShape((profile as Profile).logo_shape), contacts }}
          proposal={networkContacts(network as NetworkContacts | null, t("vatShort"))}
        />
      )}

      <SettingsForm profile={profile as Profile} canEditAgency={titolare} />

      {/* Zefiro, messaggi automatici e piano: impostazioni dell'agenzia, le cambia il titolare */}
      {titolare && (
      <div className="mt-6">
        <AutoMessagesCard initiallyOn={(profile as Profile).ai_preferences?.auto_messages === "on"} />
        <ClientUploadsCard initiallyOn={Boolean((profile as Profile).allow_client_uploads)} />
        {/* le impostazioni dell'Operativo servono solo se la funzione è accesa */}
        {isModuleOn((profile as Profile).ai_preferences, "operativo") && (
          <OpsSettingsCard
            initiallyOn={(profile as Profile).ai_preferences?.ops_import === "on"}
            initiallyAuto={(profile as Profile).ai_preferences?.ops_auto !== "off"}
          />
        )}
        <AiRulesCard profile={profile as Profile} />
        {usage && <ZefiroUsageCard summary={usage} />}
        <ClientZefiroCard
          initiallyOn={((profile as Profile).ai_preferences?.client_zefiro ?? "on") !== "off"}
          preferences={(profile as Profile).ai_preferences}
          plan={parseAiPlan((profile as Profile).ai_plan)}
          initialGuide={(profile as Profile).ai_preferences?.client_guide ?? ""}
        />
        <ZefiroCard
          initiallyVisible={isAvatarVisible((profile as Profile).ai_preferences)}
          initialStyle={getAvatarStyle((profile as Profile).ai_preferences)}
        />
        {/* finché il programma non è pubblicato lo vede solo chi amministra il sito */}
        {isAdmin === true && <DesktopZefiroCard initiallyOn={isDesktopOn((profile as Profile).ai_preferences)} />}
      </div>
      )}

      {isAdmin === true && (
        <Link
          href="/dashboard/admin"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-primary/30 bg-white px-5 py-4 transition hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-semibold text-slate-900">{t("adminTitle")}</span>
            <span className="block text-xs text-slate-500">{t("adminHint", { name: ASSISTANT_NAME })}</span>
          </span>
          <ChevronRight size={16} className="shrink-0 text-slate-500" />
        </Link>
      )}
    </div>
  );
}
