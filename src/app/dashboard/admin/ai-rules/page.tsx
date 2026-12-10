import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_PLATFORM_RULES, mergePlatformRules, type PlatformRule } from "@/lib/aiRules";
import RuleEditor, { type EditableRule } from "./RuleEditor";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";

// Pagina riservata agli amministratori della piattaforma: le regole di base
// che l'AI segue per TUTTE le agenzie. Le agenzie non la vedono.
export default async function AiRulesAdminPage() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t } = await getProTexts(ADMIN_TEXTS);

  const { data: saved } = await supabase.from("ai_platform_rules").select("*");
  const savedRows = (saved as (PlatformRule & { sort_order: number })[] | null) ?? [];
  const savedKeys = new Set(savedRows.map((row) => row.key));
  const defaultKeys = new Set(DEFAULT_PLATFORM_RULES.map((rule) => rule.key));

  const rules: EditableRule[] = mergePlatformRules(savedRows).map((rule) => ({
    key: rule.key,
    title: rule.title,
    body: rule.body,
    enabled: rule.enabled,
    sort_order: rule.sort_order,
    isDefault: defaultKeys.has(rule.key),
    customized: savedKeys.has(rule.key),
  }));

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/dashboard/settings"
        className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={14} /> {t("backSettings")}
      </Link>
      <h1 className="mb-2 text-3xl font-medium tracking-tight text-gr-primary">{t("gTitle", { name: ASSISTANT_NAME })}</h1>
      <p className="mb-6 text-sm text-slate-600">
        {t("gIntroA")}<strong>{t("gIntroB")}</strong>{t("gIntroC", { name: ASSISTANT_NAME })}
      </p>
      <RuleEditor rules={rules} />
    </div>
  );
}
