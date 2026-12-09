import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { MODULES, isModuleOn, type ModuleId } from "@/lib/modules";
import { getProTexts } from "@/lib/i18n/server";
import { MODULES_TEXTS } from "@/lib/modules.texts";

// Avviso in cima a una pagina di una funzione spenta (Impostazioni → Funzioni del gestionale).
// La pagina resta apribile dai link di email e notifiche: l'avviso spiega perché non è nel menu.
export default async function ModuleOffNotice({ id }: { id: ModuleId }) {
  const team = await getTeamContext();
  if (!team) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("ai_preferences").eq("id", team.companyId).maybeSingle();
  if (isModuleOn((data as { ai_preferences?: unknown } | null)?.ai_preferences, id)) return null;
  const { t } = await getProTexts(MODULES_TEXTS);
  const label = MODULES.some((m) => m.id === id) ? t(`mod_${id}` as const) : t("thisFeature");
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gr-line bg-gr-cream px-4 py-3 text-sm text-gr-muted-2">
      <span>
        <strong className="text-gr-primary">{label}</strong>
        {t("isOff")}
      </span>
      {team.isTitolare && (
        <Link href="/dashboard/settings#funzioni" className="font-medium text-gr-primary underline underline-offset-2">
          {t("turnOnAgain")}
        </Link>
      )}
    </div>
  );
}
