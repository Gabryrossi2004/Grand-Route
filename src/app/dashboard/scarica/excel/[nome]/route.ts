import { romeToday } from "@/lib/destinationInfo";
import { getProTexts } from "@/lib/i18n/server";
import { fetchLetterhead } from "@/lib/letterhead";
import { EXCEL, fileName, sendFile, sendProblem } from "@/lib/office/answer";
import { buildList, isList } from "@/lib/office/lists";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";

export const maxDuration = 60;

// Clienti, viaggi, preventivi e pagamenti dell'agenzia in Excel
export async function GET(_req: Request, { params }: { params: Promise<{ nome: string }> }) {
  const [{ nome }, team, people, { t, lang }] = await Promise.all([params, getTeamContext(), getTeamPeople(), getProTexts(OFFICE_TEXTS)]);
  if (!team || !isList(nome)) return sendProblem("missing");
  try {
    const supabase = await createClient();
    const today = romeToday();
    const { name: agency } = await fetchLetterhead(supabase, team.companyId);
    const file = await buildList(nome, { supabase, companyId: team.companyId, agency, people: new Map(people.map((p) => [p.id, p.name])), today, lang, t });
    return sendFile(file, EXCEL, fileName([t(`sheet_${nome}`), agency, today], "xlsx"));
  } catch (error) {
    console.error("[excel]", nome, error);
    return sendProblem("failed");
  }
}
