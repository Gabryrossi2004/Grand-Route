"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { KIND_GROUPS, type BusinessKind } from "@/lib/network/kinds";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { ADMIN_TEXTS } from "@/app/dashboard/admin/admin.texts";

// Il link personale di un invito: si sceglie il tipo di attività con cui si apre la registrazione e si copia
export default function InviteLink({ code }: { code: string }) {
  const t = useTexts(ADMIN_TEXTS);
  const { lang } = useI18n();
  const [kind, setKind] = useState<BusinessKind>("agenzia");
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}/signup?tipo=${kind}&codice=${code}`;
  async function copy() {
    const link = url();
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt(t("iCopyPrompt"), link);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <select value={kind} onChange={(e) => setKind(e.target.value as BusinessKind)} aria-label={t("iKindAria")} className="min-h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm">
        {KIND_GROUPS.flatMap((g) => g.kinds).map((k) => (
          <option key={k} value={k}>{kindLabelIn(k, lang)}</option>
        ))}
      </select>
      <button type="button" onClick={copy} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-gr-primary px-3 text-sm font-semibold text-white hover:bg-gr-primary-dark">
        {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />} {copied ? t("iCopied") : t("iCopy")}
      </button>
    </div>
  );
}
