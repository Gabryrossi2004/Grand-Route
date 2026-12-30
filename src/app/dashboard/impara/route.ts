import { NextResponse } from "next/server";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { companyIdOf } from "@/lib/team";
import { habitOf, isMailStyle, isPhrase, unknownWords } from "@/lib/zefiroLearn";
import { agencyNames, learnedRows, loadLearned, sharePhrase } from "@/lib/zefiroLearnServer";

// Quello che Zefiro ha imparato da chi lo usa, e le cose nuove da ricordare. Un indirizzo e non una «server action»: le
// azioni si mettono in fila, e un appunto non deve far aspettare la risposta alla domanda dopo.
const NO_STORE = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  const user = await getCachedUser();
  if (!user) return NextResponse.json({ error: "Accedi di nuovo." }, { status: 401 });
  return NextResponse.json(await loadLearned(await createClient(), user.id), NO_STORE);
}

export async function POST(request: Request) {
  const user = await getCachedUser();
  if (!user) return NextResponse.json({ error: "Accedi di nuovo." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = (key: string) => (typeof body?.[key] === "string" ? (body[key] as string).trim().slice(0, 200) : "");
  const supabase = await createClient();
  const learn = async (kind: string, say: string, means: string) => {
    const mine = await learnedRows(supabase, user.id);
    if (!mine?.learn) return false;
    const { error } = await supabase.rpc("zefiro_learn", { p_kind: kind, p_say: say, p_means: means });
    if (error) console.error("[zefiro impara]", kind, error.code);
    return !error;
  };
  const answer = (saved: boolean, why?: string) => NextResponse.json({ saved, ...(why ? { why } : {}) }, NO_STORE);

  if (text("habit")) {
    const habit = habitOf(text("habit"));
    return answer(!!habit && (await learn("habit", habit.key, habit.say)));
  }
  if (text("when")) {
    const phrase = { when: text("when"), means: text("means") };
    if (!isPhrase(phrase)) return answer(false);
    const companyId = await companyIdOf(user.id);
    const names = await agencyNames(supabase, companyId);
    if (unknownWords(phrase.when).some((w) => names.has(w))) return answer(false, "name");
    const saved = await learn("phrase", phrase.when, phrase.means);
    if (saved) await sharePhrase(supabase, { userId: user.id, companyId }, phrase.when, phrase.means);
    return answer(saved);
  }
  const lang = text("lang");
  if (lang === "it" || lang === "en") {
    let saved = false;
    for (const part of ["hello", "bye"] as const) {
      const said = text(part);
      if (said && isMailStyle(part, said)) saved = (await learn("mail", `${lang}:${part}`, said)) || saved;
    }
    return answer(saved);
  }
  return answer(false);
}
