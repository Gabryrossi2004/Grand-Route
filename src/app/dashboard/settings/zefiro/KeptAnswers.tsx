"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { forgetAnswer, keepAnswer } from "@/lib/actions/webFinds";
import type { WebKept } from "@/lib/webAsk";
import { ARCHIVE_TEXTS } from "../settings.texts";

/** Le risposte trovate su internet e approvate (0123): qui si correggono o si tolgono dalla memoria. */
export default function KeptAnswers({ list }: { list: WebKept[] }) {
  const router = useRouter();
  const t = useTexts(ARCHIVE_TEXTS);
  const { locale } = useI18n();
  const [edit, setEdit] = useState<{ key: string; answer: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async (work: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await work().catch(() => false);
    setBusy(false);
    setFailed(!ok);
    if (!ok) return;
    setEdit(null);
    router.refresh();
  };
  return (
    <section id="internet" aria-label={t("webKeptTitle")} className="mt-8 scroll-mt-24">
      <h2 className="text-xl font-semibold text-gr-primary">{t("webKeptTitle")}</h2>
      <p className="mt-1 text-sm text-slate-600">{t("webKeptHint")}</p>
      {failed && <p role="alert" className="mt-2 text-sm text-red-700">{t("opFailed")}</p>}
      {list.length === 0 && <p className="mt-3 text-sm text-slate-500">{t("webKeptNone")}</p>}
      <ul className="mt-3 flex flex-col gap-2">
        {list.map((a) => (
          <li key={a.key} className="rounded-xl border border-gr-line bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 break-words text-sm font-semibold text-gr-primary-ink">{a.q}</p>
              <span className="flex shrink-0 gap-1">
                <button type="button" aria-label={`${t("edit")}: ${a.q}`} onClick={() => setEdit({ key: a.key, answer: a.answer })} className="rounded p-1 text-slate-500 hover:text-gr-primary">
                  <Pencil size={14} aria-hidden />
                </button>
                <button type="button" aria-label={`${t("del")}: ${a.q}`} disabled={busy} onClick={() => confirm(t("webKeptForget")) && void run(() => forgetAnswer(a.key))} className="rounded p-1 text-slate-500 hover:text-red-600">
                  <Trash2 size={14} aria-hidden />
                </button>
              </span>
            </div>
            {edit?.key === a.key ? (
              <div className="mt-2 flex flex-col gap-2">
                <textarea value={edit.answer} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} aria-label={t("answerPh")} rows={5} maxLength={3000} className="w-full rounded-lg border border-gr-line bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-gr-accent-strong" />
                <div className="flex gap-2">
                  <button type="button" disabled={busy || (!edit.answer.trim() && !a.names.length)} onClick={() => void run(() => keepAnswer({ q: a.q, lang: a.lang === "en" ? "en" : "it", from: "kept", answer: edit.answer }))} className="rounded-full bg-gr-primary px-4 py-1.5 text-sm font-medium text-white disabled:opacity-60">
                    {t(busy ? "savingShort" : "save")}
                  </button>
                  <button type="button" onClick={() => setEdit(null)} className="px-3 text-sm text-slate-500 hover:underline">{t("cancel")}</button>
                </div>
              </div>
            ) : (
              a.answer && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{a.answer}</p>
            )}
            {a.names.length > 0 && <p className="mt-1 text-sm text-slate-600">{a.names.join(" · ")}</p>}
            <p className="mt-1.5 text-[11px] text-slate-500">
              {t("webKeptOn", { date: new Date(`${a.on}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) })}
              {a.edited ? t("webKeptEdited") : ""}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
