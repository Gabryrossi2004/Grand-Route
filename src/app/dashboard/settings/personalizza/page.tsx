import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import type { Profile } from "@/lib/types";
import PaletteCard from "../PaletteCard";
import PersonalLayoutCard from "../PersonalLayoutCard";
import GmailCard from "./GmailCard";
import ZefiroLearnCard from "./ZefiroLearnCard";
import { gmailOffered, linkedAddress } from "@/lib/gmailLink";
import { learnedRows } from "@/lib/zefiroLearnServer";
import { parsePersonalLayout } from "@/lib/personalLayout";
import { parsePaletteChoice } from "@/lib/palettes";
import { getProLang, getProTexts } from "@/lib/i18n/server";
import { LOOK_TEXTS } from "./personalizza.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(LOOK_TEXTS);
  return { title: t("title") };
}

// Colori dell'agenzia (li sceglie un titolare, valgono per tutti) e scelte personali (vista, menu, pagina di partenza, lingua)
export default async function LookAndFeelPage({ searchParams }: { searchParams: Promise<{ gmail?: string | string[] }> }) {
  const { t } = await getProTexts(LOOK_TEXTS);
  const supabase = await createClient();
  const team = await getTeamContext();
  const titolare = team?.isTitolare ?? true;
  const lang = await getProLang();
  const how = (await searchParams).gmail;
  const [{ data: company }, { data: own }, learned, gmailOffer, gmailAddress] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", team?.companyId ?? "").single(),
    team?.isMember ? supabase.from("profiles").select("*").eq("id", team.userId).single() : Promise.resolve({ data: null }),
    team ? learnedRows(supabase, team.userId) : null,
    gmailOffered(supabase),
    team ? linkedAddress(supabase, team.userId) : null,
  ]);
  const agency = company as Profile | null;
  // scelte personali: dal proprio profilo (per chi ha creato l'agenzia è lo stesso dell'agenzia)
  const mine = parsePersonalLayout(((own ?? company) as Profile | null)?.ai_preferences);
  const palette = parsePaletteChoice(agency?.ai_preferences);

  return (
    <div className="mx-auto max-w-lg">
      <Link href="/dashboard/settings" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={15} aria-hidden /> {t("settings")}
      </Link>
      <h1 className="mb-2 mt-3 text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      <p className="mb-6 text-sm text-slate-600">{t("intro")}</p>

      <PaletteCard initialPalette={palette.palette} initialBackground={palette.background} brandColor={agency?.brand_color ?? null} canEdit={titolare} />
      <PersonalLayoutCard initialDensity={mine.density} initialMenu={mine.menu} initialStart={mine.start} initialLang={lang} />
      {(gmailOffer || gmailAddress) && <GmailCard key={gmailAddress ?? ""} address={gmailAddress} how={typeof how === "string" ? how : null} />}
      {learned && <ZefiroLearnCard rows={learned.rows} learn={learned.learn} share={learned.share === "on" || (learned.share === "new" && learned.learn)} />}
    </div>
  );
}
