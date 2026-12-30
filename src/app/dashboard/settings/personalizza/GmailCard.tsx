"use client";

import { useState, useTransition } from "react";
import { Mail } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { unlinkGmail } from "@/lib/actions/gmail";
import { LOOK_TEXTS } from "./personalizza.texts";

// La propria casella Gmail, per inviare le email scritte da Zefiro (docs/GMAIL.md)
export default function GmailCard({ address, how }: { address: string | null; how: string | null }) {
  const t = useTexts(LOOK_TEXTS);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const problem = failed ? t("saveFailed") : how === "permesso" ? t("gmailNoScope") : how === "errore" ? t("gmailError") : null;
  return (
    <section id="gmail" className="mt-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("gmailTitle")}</h2>
      <p className="mb-4 text-xs text-slate-500">{t("gmailIntro")}</p>
      {problem && <p role="alert" className="mb-3 text-sm text-red-700">{problem}</p>}
      {address ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="flex min-w-0 flex-1 items-center gap-2 text-sm text-slate-800"><Mail size={15} className="shrink-0 text-gr-accent-strong" aria-hidden /> <span className="break-all">{t("gmailLinked", { address })}</span></p>
          <button
            type="button"
            disabled={pending}
            onClick={() => start(async () => setFailed(!(await unlinkGmail().catch(() => ({ ok: false }))).ok))}
            className="rounded-lg border border-gr-line px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-gr-cream disabled:opacity-50"
          >
            {t("gmailUnlink")}
          </button>
        </div>
      ) : (
        // un indirizzo che porta su Google: un collegamento normale, senza caricamento in anticipo
        // eslint-disable-next-line @next/next/no-html-link-for-pages
        <a href="/dashboard/gmail/collega" className="inline-flex items-center gap-2 rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark">
          <Mail size={15} aria-hidden /> {t("gmailLink")}
        </a>
      )}
    </section>
  );
}
