import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { romeToday } from "@/lib/destinationInfo";
import { getProTexts } from "@/lib/i18n/server";
import { fetchLetterhead } from "@/lib/letterhead";
import { fileName, isId, sendFile, sendProblem, WORD } from "@/lib/office/answer";
import { OFFICE_TEXTS } from "@/lib/office/office.texts";
import { wordHead } from "@/lib/office/pictures";
import { quoteWord } from "@/lib/office/quoteWord";
import { readLines } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

// Il preventivo rapido in Word. Senza altre indicazioni esce la versione per il cliente (niente netto, commissione e note):
// quella interna si chiede con ?interno=1, così un collegamento sbagliato non mostra i margini.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, team, { t, lang }, { t: to }] = await Promise.all([params, getTeamContext(), getProTexts(QUICK_TEXTS), getProTexts(OFFICE_TEXTS)]);
  if (!team || !isId(id)) return sendProblem("missing");
  const query = new URL(req.url).searchParams;
  const forClient = query.get("interno") !== "1";
  try {
    const supabase = await createClient();
    const [{ data, error }, head] = await Promise.all([
      supabase.from("quick_quotes").select("title, client_name, notes, lines").eq("id", id).eq("owner_id", team.companyId).maybeSingle(),
      fetchLetterhead(supabase, team.companyId),
    ]);
    if (error) throw error;
    if (!data) return sendProblem("missing");
    const q = data as { title: string; client_name: string; notes: string; lines: unknown };
    const file = await quoteWord({ quote: { ...q, lines: readLines(q.lines) }, head: await wordHead(head), lang, t, forClient, withNotes: query.get("note") === "1", today: romeToday() });
    return sendFile(file, WORD, fileName([to("fileQuote"), q.title, forClient ? null : to("fileInternal")], "docx"));
  } catch (error) {
    console.error("[word] preventivo", error);
    return sendProblem("failed");
  }
}
