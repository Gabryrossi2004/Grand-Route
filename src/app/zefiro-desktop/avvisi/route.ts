import { NextResponse } from "next/server";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { desktopAlerts, siteVersion } from "@/lib/zefiroDesktop";

// Avvisi per Zefiro sul computer, chiesti ogni pochi minuti dalla sua pagina
export async function GET() {
  const user = await getCachedUser();
  const team = await getTeamContext();
  if (!user || !team) return NextResponse.json({ error: "Accedi di nuovo." }, { status: 401 });
  const alerts = await desktopAlerts(await createClient(), team.companyId, user.id);
  return NextResponse.json({ alerts, version: siteVersion() }, { headers: { "Cache-Control": "no-store" } });
}
