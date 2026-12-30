"use server";

import { revalidatePath } from "next/cache";
import { serverErr } from "@/lib/i18n/serverErrors";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { parseCommand } from "@/lib/zefiroCommand";
import { isPhrase } from "@/lib/zefiroLearn";

type Result = { ok: true } | { error: string };
const PAGE = "/dashboard/settings/personalizza";
const SAVE_FAILED = "Non è stato possibile salvare. Riprova tra poco.";

/** Le due scelte della persona: imparare da lei, condividere le frasi non capite. Spegnere non cancella: per quello c'è «Dimentica». */
export async function setZefiroLearning(what: "learn" | "share", on: boolean): Promise<Result> {
  const user = await getCachedUser();
  if (!user) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  if (what !== "learn" && what !== "share") return { error: await serverErr("Scelta non valida.") };
  const supabase = await createClient();
  const { data, error: readError } = await supabase.from("profiles").select("ai_preferences").eq("id", user.id).maybeSingle();
  const merged = { ...((data?.ai_preferences as Record<string, string> | null) ?? {}), [`zefiro_${what}`]: on === true ? "on" : "off" };
  const { error } = readError ? { error: readError } : await supabase.from("profiles").update({ ai_preferences: merged }).eq("id", user.id);
  if (error) return { error: await serverErr(SAVE_FAILED) };
  revalidatePath(PAGE);
  return { ok: true };
}

/** Una voce, oppure tutto (null). */
export async function forgetLearned(id: string | null): Promise<Result> {
  const user = await getCachedUser();
  if (!user) return { error: await serverErr("Sessione scaduta: accedi di nuovo.") };
  const supabase = await createClient();
  const all = supabase.from("zefiro_learned").delete().eq("user_id", user.id);
  const { error } = await (id === null ? all : all.eq("id", String(id)));
  if (error) return { error: await serverErr(SAVE_FAILED) };
  revalidatePath(PAGE);
  return { ok: true };
}

/** Il team decide cosa vuol dire una frase non capita: da quel momento vale per tutti. Il database accetta solo gli amministratori. */
export async function adminTeachPhrase(form: FormData): Promise<void> {
  const say = String(form.get("say") ?? "");
  const means = String(form.get("means") ?? "").replace(/\.{3}/g, "…").replace(/\s+/g, " ").trim();
  const what = String(form.get("what") ?? "");
  const understood = !["empty", "ai", "help"].includes(parseCommand(means.replace("…", "Kowalski")).kind);
  if (what === "taught" && !(isPhrase({ when: say, means }) && understood)) return void (await done("no"));
  const supabase = await createClient();
  await supabase.from("zefiro_phrases").update(what === "taught" ? { status: "taught", means } : { status: what === "new" ? "new" : "ignored" }).eq("say", say);
  await done();
}
async function done(problem?: string) {
  const { redirect } = await import("next/navigation");
  revalidatePath("/dashboard/admin/domande");
  redirect(`/dashboard/admin/domande?s=frasi${problem ? `&frase=${problem}` : ""}`);
}
