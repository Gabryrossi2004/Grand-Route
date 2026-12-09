import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { MODULES, isModuleOn, type ModuleId } from "@/lib/modules";

// Avviso in cima a una pagina di una funzione spenta (Impostazioni → Funzioni del gestionale).
// La pagina resta apribile dai link di email e notifiche: l'avviso spiega perché non è nel menu.
export default async function ModuleOffNotice({ id }: { id: ModuleId }) {
  const team = await getTeamContext();
  if (!team) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("ai_preferences").eq("id", team.companyId).maybeSingle();
  if (isModuleOn((data as { ai_preferences?: unknown } | null)?.ai_preferences, id)) return null;
  const label = MODULES.find((m) => m.id === id)?.label ?? "Questa funzione";
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6d7bb] bg-[#faf3e6] px-4 py-3 text-sm text-[#6b5f4a]">
      <span>
        <strong className="text-[#233c5e]">{label}</strong> è spenta per la tua agenzia: non compare nel menu, ma i dati sono tutti qui.
      </span>
      {team.isTitolare && (
        <Link href="/dashboard/settings#funzioni" className="font-medium text-[#233c5e] underline underline-offset-2">
          Riaccendila nelle Impostazioni
        </Link>
      )}
    </div>
  );
}
