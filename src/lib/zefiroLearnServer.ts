import "server-only";
import commonWords from "@/data/commonWords.json";
import { agencyClients } from "./fetchAll";
import type { createClient } from "./supabase/server";
import { norm } from "./zefiroCommand";
import { anonymous, HABIT_MIN, HABITS_SHOWN, NOTHING_LEARNED, type Learned, type MailLang, type MailStyle, type MailStyles, type Phrase } from "./zefiroLearn";

// Zefiro impara, lato dati (migrazione 0118). Regole: docs/ZEFIRO-IMPARA.md
type Supa = Awaited<ReturnType<typeof createClient>>;
export type LearnedRow = { id: string; kind: "phrase" | "habit" | "mail"; say: string; means: string; uses: number };

const COMMON: ReadonlySet<string> = new Set(commonWords.split(" "));

// La condivisione è accesa di base, ma «new» = avviso non ancora mostrato: finché non lo si è visto non parte niente.
export function learnPrefs(prefs: unknown): { learn: boolean; share: Learned["share"] } {
  const p = (prefs ?? {}) as Record<string, unknown>;
  return { learn: p.zefiro_learn !== "off", share: p.zefiro_share === "on" || p.zefiro_share === "off" ? p.zefiro_share : "new" };
}

/** Le scelte sono della persona, non dell'agenzia: stanno nel suo profilo. Null se manca ancora la tabella. */
export async function learnedRows(supabase: Supa, userId: string) {
  const [{ data: rows, error }, { data: own }] = await Promise.all([
    supabase.from("zefiro_learned").select("id, kind, say, means, uses").eq("user_id", userId).order("uses", { ascending: false }).order("used_at", { ascending: false }).limit(200),
    supabase.from("profiles").select("ai_preferences").eq("id", userId).maybeSingle(),
  ]);
  if (error) return null;
  return { rows: rows as LearnedRow[], ...learnPrefs((own as { ai_preferences?: unknown } | null)?.ai_preferences) };
}

export function mailStyles(rows: LearnedRow[]): MailStyles {
  const styles: MailStyles = {};
  for (const row of rows) {
    if (row.kind !== "mail") continue;
    const [lang, part] = row.say.split(":") as [MailLang, keyof MailStyle];
    styles[lang] = { ...styles[lang], [part]: row.means };
  }
  return styles;
}

export async function loadLearned(supabase: Supa, userId: string): Promise<Learned> {
  const [mine, { data: everyone }] = await Promise.all([
    learnedRows(supabase, userId),
    supabase.from("zefiro_phrases").select("say, means").eq("status", "taught").order("times", { ascending: false }).limit(500),
  ]);
  if (!mine) return NOTHING_LEARNED;
  const rows = mine.learn ? mine.rows : [];
  const phrases: Phrase[] = rows.filter((r) => r.kind === "phrase").map((r) => ({ when: r.say, means: r.means }));
  // quelle approvate per tutti sono parte di Zefiro: valgono anche per chi ha spento l'apprendimento
  for (const p of (everyone as { say: string; means: string | null }[] | null) ?? []) if (p.means) phrases.push({ when: p.say, means: p.means });
  return {
    on: mine.learn,
    share: mine.share,
    phrases,
    habits: rows.filter((r) => r.kind === "habit" && r.uses >= HABIT_MIN).slice(0, HABITS_SHOWN).map((r) => r.means),
  };
}

/** Le parole dei nomi di clienti e fornitori dell'agenzia: non devono mai finire in una frase imparata. */
export async function agencyNames(supabase: Supa, companyId: string): Promise<Set<string>> {
  const [clients, suppliers] = await Promise.all([
    agencyClients(supabase, companyId, "id, full_name"),
    supabase.from("suppliers").select("full_name").eq("owner_id", companyId).limit(3000),
  ]);
  const people = [...((clients.data as { full_name: string }[] | null) ?? []), ...((suppliers.data as { full_name: string }[] | null) ?? [])];
  return new Set(people.flatMap((p) => norm(p.full_name ?? "").split(" ")).filter((w) => w.length > 2));
}

/** Manda la frase senza chi l'ha scritta, e solo se la persona ha visto l'avviso e non l'ha spenta (lo ricontrolla il database). */
export async function sharePhrase(supabase: Supa, who: { userId: string; companyId: string }, text: string, means: string | null = null): Promise<void> {
  const { data: own } = await supabase.from("profiles").select("ai_preferences").eq("id", who.userId).maybeSingle();
  if (learnPrefs((own as { ai_preferences?: unknown } | null)?.ai_preferences).share !== "on") return;
  const say = anonymous(text, COMMON, await agencyNames(supabase, who.companyId));
  if (say) await supabase.rpc("zefiro_share_phrase", { p_say: say, p_means: means });
}
