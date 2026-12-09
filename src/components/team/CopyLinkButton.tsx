"use client";

import { useState } from "react";
import { Copy } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { TEAM_TEXTS } from "./team.texts";

export default function CopyLinkButton({ link, label }: { link: string; label?: string }) {
  const t = useTexts(TEAM_TEXTS);
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } catch {
      window.prompt(t("copyLinkPrompt"), link);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-gr-primary transition hover:bg-gr-cream"
    >
      <Copy size={13} aria-hidden /> {done ? t("copied") : (label ?? t("copyLink"))}
    </button>
  );
}
