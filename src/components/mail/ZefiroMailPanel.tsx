"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Sparkles, X } from "lucide-react";
import { askZefiroMail } from "@/lib/actions/mail";
import type { MailAskResult } from "@/lib/mailAi";
import { useTexts } from "@/components/I18nProvider";
import { MAIL_TEXTS } from "./mail.texts";

// Zefiro (facoltativo): scrivi cosa cerchi nella posta, lui legge i messaggi trovati e risponde con i link
export default function ZefiroMailPanel({ base }: { base: string }) {
  const t = useTexts(MAIL_TEXTS);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ result: MailAskResult; threads: Record<string, { thread_id: string; subject: string }> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border border-gr-accent-strong px-4 py-2 text-sm font-semibold text-gr-accent-deep hover:bg-gr-cream">
        <Sparkles size={15} /> {t("askZefiro")}
      </button>
    );
  return (
    <div className="w-full rounded-2xl border border-gr-accent-strong bg-gr-paper-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-gr-accent-deep"><Sparkles size={15} /> {t("zefiroSearches")}</p>
        <button type="button" onClick={() => setOpen(false)} className="text-slate-400" aria-label={t("close")}><X size={16} /></button>
      </div>
      <form
        className="mt-2 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            setError(null);
            const r = await askZefiroMail(q);
            if (r.ok) setRes({ result: r.result, threads: r.threads });
            else setError(r.error);
          });
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder={t("askPh")} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent" />
        <button disabled={pending || q.trim().length < 3} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {pending && <Loader2 size={14} className="animate-spin" />} {t("ask")}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {res && (
        <div className="mt-3 text-sm text-slate-700">
          <p className="whitespace-pre-line">{res.result.answer}</p>
          {res.result.threads.length > 0 && (
            <ul className="mt-2 space-y-1">
              {res.result.threads.map((t) => {
                const th = res.threads[t.ref];
                return th ? (
                  <li key={t.ref}>
                    <Link href={`${base}/${th.thread_id}`} className="font-medium text-gr-primary underline">{th.subject}</Link> <span className="text-slate-500">· {t.why}</span>
                  </li>
                ) : null;
              })}
            </ul>
          )}
          <p className="mt-2 text-xs text-slate-400">{t("zefiroReadsOnly")}</p>
        </div>
      )}
    </div>
  );
}
