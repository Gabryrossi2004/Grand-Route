"use client";

import { useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { shareLink } from "@/lib/nativeShare";
import { useTexts } from "@/components/I18nProvider";
import { SHARE_INVITE_TEXTS } from "@/app/client/client.texts";

// Link personale «presenta un amico»: condivisione dal telefono o copia
export default function ShareInvite({ code, agency }: { code: string; agency: string }) {
  const t = useTexts(SHARE_INVITE_TEXTS);
  const [note, setNote] = useState<string | null>(null);
  const url = () => `${window.location.origin}/r/${code}`;
  const text = t("message", { agency });

  async function share() {
    const res = await shareLink({ title: agency, text, url: url() });
    if (res === "unsupported") await copy();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${text} ${url()}`);
      setNote(t("copied"));
    } catch {
      setNote(url());
    }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={share} className="flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
          <Share2 size={15} /> {t("invite")}
        </button>
        <button type="button" onClick={copy} className="flex items-center gap-2 rounded-full border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          <Copy size={15} /> {t("copy")}
        </button>
      </div>
      {note && <p className="mt-2 break-all text-xs text-slate-600">{note}</p>}
    </div>
  );
}
