"use client";

import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_PARTS_TEXTS } from "./tripParts.texts";

// Il link da condividere col cliente: scheda con l'indirizzo in evidenza e il tasto Copia.
export default function PublicLinkBar({ url, published }: { url: string; published: boolean }) {
  const t = useTexts(TRIP_PARTS_TEXTS);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t("copyPrompt"), url);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  if (!published) {
    return (
      <div data-tour="public-link" className="p-4">
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-gr-line px-4 py-3 text-sm text-slate-500">
          <Link2 size={16} className="shrink-0" aria-hidden />
          {t("publishForLink")}
        </div>
      </div>
    );
  }

  const shown = url.replace(/^https?:\/\//, "");
  const cut = shown.lastIndexOf("/") + 1;
  const base = shown.slice(0, cut);
  const slug = shown.slice(cut);

  return (
    <div data-tour="public-link" data-published="1" className="p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-gr-line bg-gr-cream px-4 py-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gr-primary text-gr-sand" aria-hidden>
          <Link2 size={18} />
        </span>
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-xs font-medium text-gr-muted">{t("clientLink")}</p>
          <p className="truncate text-[15px] text-slate-500" title={url}>
            {base}
            <span className="font-semibold text-gr-primary">{slug}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={copy}
          aria-live="polite"
          className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            copied ? "bg-green-600 text-white" : "bg-gr-primary text-white hover:bg-gr-primary-dark"
          }`}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? t("linkCopied") : t("copyLink")}
        </button>
      </div>
    </div>
  );
}
