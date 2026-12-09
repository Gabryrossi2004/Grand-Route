import Link from "next/link";
import { Archive, BookOpen, ChevronRight, Gift, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import AccountModeCard from "@/components/team/AccountModeCard";
import type { Profile } from "@/lib/types";
import SettingsForm from "./SettingsForm";
import LogoUploader from "./LogoUploader";
import AiRulesCard from "./AiRulesCard";
import { ASSISTANT_NAME } from "@/lib/assistant";
import ZefiroCard from "./ZefiroCard";
import ZefiroUsageCard from "./ZefiroUsageCard";
import ClientZefiroCard from "./ClientZefiroCard";
import OpsSettingsCard from "./OpsSettingsCard";
import ModulesCard from "./ModulesCard";
import PaletteCard from "./PaletteCard";
import PersonalLayoutCard from "./PersonalLayoutCard";
import { parsePersonalLayout } from "@/lib/personalLayout";
import { getProLang } from "@/lib/i18n/server";
import { parsePaletteChoice } from "@/lib/palettes";
import { defaultItineraryMode, isModuleOn, modulesOff } from "@/lib/modules";
import AutoMessagesCard from "./AutoMessagesCard";
import ClientUploadsCard from "./ClientUploadsCard";
import { parseAiPlan } from "@/lib/aiPricing";
import { getAiUsageSummary } from "@/lib/aiQuota";
import { parseLogoShape } from "@/lib/logoShape";
import { getAvatarStyle, isAvatarVisible } from "@/lib/assistant";

export default async function SettingsPage() {
  const supabase = await createClient();
  const team = await getTeamContext();
  const titolare = team?.isTitolare ?? true;
  const lang = await getProLang();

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

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-3xl font-medium tracking-tight text-gr-primary">Impostazioni</h1>

      <Link
        href="/dashboard/settings/guida"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-line bg-gradient-to-r from-gr-cream to-white px-5 py-4 transition hover:shadow-sm"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">
            <BookOpen size={16} />
          </span>
          <span>
            <span className="block text-sm font-semibold text-slate-900">Guida all&apos;uso del gestionale</span>
            <span className="block text-xs text-slate-500">
              Spiegazione passo per passo con schermate, pensata per chi parte da zero.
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
            <span className="block text-sm font-semibold text-slate-900">Vantaggi per i clienti</span>
            <span className="block text-xs text-slate-500">Programma fedeltà a punti, livelli e offerte riservate a chi viaggia con te.</span>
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

      <PaletteCard
        initialPalette={parsePaletteChoice((profile as Profile | null)?.ai_preferences).palette}
        initialBackground={parsePaletteChoice((profile as Profile | null)?.ai_preferences).background}
        brandColor={(profile as Profile | null)?.brand_color ?? null}
        canEdit={titolare}
      />

      {(() => {
        // scelte personali: dal proprio profilo (per chi ha creato l'agenzia è lo stesso dell'agenzia)
        const mine = parsePersonalLayout(((own ?? company) as Profile | null)?.ai_preferences);
        return <PersonalLayoutCard initialDensity={mine.density} initialMenu={mine.menu} initialStart={mine.start} initialLang={lang} />;
      })()}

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
            <span className="block text-sm font-semibold text-slate-900">Vetrina per i viaggiatori</span>
            <span className="block text-xs text-slate-500">Compari nell&apos;elenco di chi organizza da solo e riceve richieste con l&apos;itinerario già pronto.</span>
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
            <span className="block text-sm font-semibold text-slate-900">Archivio di {ASSISTANT_NAME}</span>
            <span className="block text-xs text-slate-500">
              Domande frequenti, risposte salvate e quante risposte sono state date gratis senza AI.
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
      </div>
      )}

      {isAdmin === true && (
        <Link
          href="/dashboard/admin"
          className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-gr-primary/30 bg-white px-5 py-4 transition hover:shadow-sm"
        >
          <span>
            <span className="block text-sm font-semibold text-slate-900">Amministrazione</span>
            <span className="block text-xs text-slate-500">Verifica dei profili della Rete, utenti e sospensioni, segnalazioni e regole di {ASSISTANT_NAME}.</span>
          </span>
          <ChevronRight size={16} className="shrink-0 text-slate-500" />
        </Link>
      )}
    </div>
  );
}
