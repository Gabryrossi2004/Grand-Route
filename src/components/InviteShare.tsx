"use client";

import { useState } from "react";
import { Check, Copy, Mail, MessageCircle } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { INVITE_TEXTS } from "./InviteView.texts";

// Il tuo link d'invito: copia, WhatsApp o email (nessun invito parte da solo: scegli tu a chi mandarlo)
export default function InviteShare({ link }: { link: string }) {
  const [copied, setCopied] = useState(false);
  const t = useTexts(INVITE_TEXTS);
  const text = t("message", { link });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // selezione manuale: il campo è già selezionabile
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={link}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={t("linkLabel")}
          className="min-w-0 flex-1 rounded-xl border border-gr-line bg-white px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-gr-accent"
        />
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark"
        >
          {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? t("copied") : t("copy")}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-gr-primary px-4 py-2 text-sm font-medium text-gr-primary transition hover:bg-gr-primary hover:text-white"
        >
          <MessageCircle size={16} aria-hidden /> WhatsApp
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent(t("mailSubject"))}&body=${encodeURIComponent(text)}`}
          className="inline-flex items-center gap-2 rounded-full border border-gr-primary px-4 py-2 text-sm font-medium text-gr-primary transition hover:bg-gr-primary hover:text-white"
        >
          <Mail size={16} aria-hidden /> Email
        </a>
      </div>
    </div>
  );
}
