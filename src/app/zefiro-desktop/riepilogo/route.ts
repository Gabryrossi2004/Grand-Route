import { NextResponse } from "next/server";
import { agencyTrips } from "@/lib/fetchAll";
import { loadBriefing } from "@/lib/homeBriefing";
import { getProLang } from "@/lib/i18n/server";
import { localeFor } from "@/lib/i18n/index";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import type { Trip } from "@/lib/types";

// Il riepilogo del giorno per Zefiro sul computer: lo stesso della Home, dal più urgente
export async function GET() {
  const user = await getCachedUser();
  const team = await getTeamContext();
  if (!user || !team) return NextResponse.json({ error: "Accedi di nuovo." }, { status: 401 });
  const supabase = await createClient();
  const [{ data: allTrips }, { data: profile }, lang] = await Promise.all([
    agencyTrips<Trip>(supabase, team.companyId, "*"),
    supabase.from("profiles").select("ai_preferences").eq("id", team.companyId).maybeSingle(),
    getProLang(),
  ]);
  const { items } = await loadBriefing({
    supabase,
    companyId: team.companyId,
    isMember: team.isMember,
    prefs: (profile as { ai_preferences?: unknown } | null)?.ai_preferences,
    allTrips,
    // come in Home: i colleghi vedono i viaggi che seguono, il titolare tutti
    focusTrips: team.isTitolare ? allTrips : allTrips.filter((trip) => trip.assigned_to === user.id),
    lang: lang === "en" ? "en" : "it",
    locale: localeFor(lang),
  });
  items.sort((a, b) => b.score - a.score);
  return NextResponse.json({ items: items.map(({ id, tone, text, href }) => ({ id, tone, text, href })) }, { headers: { "Cache-Control": "no-store" } });
}
