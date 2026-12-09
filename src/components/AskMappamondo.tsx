"use client";

import { useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { askMappamondo } from "@/lib/actions/zefiroArchive";
import { useTexts } from "@/components/I18nProvider";
import { ATLAS_TEXTS } from "@/components/atlas.texts";

const EXAMPLES = ["ex1", "ex2", "ex3", "ex4"] as const;
const SOURCES = ["paese", "faq", "memoria"] as const;

// Domanda veloce all'archivio (schede paese, guide, domande frequenti): risposta immediata, senza AI
export default function AskMappamondo({ compact = false }: { compact?: boolean }) {
  const t = useTexts(ATLAS_TEXTS);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ answer?: string; source?: string; error?: string } | null>(null);

  async function ask(q = question) {
    if (!q.trim()) return;
    setQuestion(q);
    setBusy(true);
    setResult(await askMappamondo(q));
    setBusy(false);
  }

  return (
    <div className={`rounded-2xl border border-gr-line bg-white ${compact ? "p-3" : "p-4"}`}>
      <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-gr-primary">
        <Sparkles size={15} className="text-gr-accent-strong" /> {t("askTitle")}
      </p>
      <p className="mb-2 text-xs text-slate-500">{t("askHint")}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask();
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t("askPh")}
          className="min-w-0 flex-1 rounded-lg border border-gr-line px-3 py-1.5 text-sm outline-none focus:border-gr-accent-strong"
        />
        <button type="submit" disabled={busy} className="flex items-center gap-1 rounded-lg bg-gr-primary px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
          <Search size={13} /> {busy ? t("searching") : t("ask")}
        </button>
      </form>
      {!result && (
        <div className="mt-2 flex flex-wrap gap-1">
          {EXAMPLES.map((k) => t(k)).map((ex) => (
            <button key={ex} type="button" onClick={() => ask(ex)} className="rounded-full bg-[#f6eedc] px-2 py-0.5 text-xs text-[#5b4a2c] hover:bg-[#efe2c6]">
              {ex}
            </button>
          ))}
        </div>
      )}
      {result?.answer && (
        <div className="mt-3 rounded-xl bg-[#faf6ec] p-3">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{result.answer}</p>
          {result.source && (SOURCES as readonly string[]).includes(result.source) && (
            <p className="mt-1.5 text-[11px] text-slate-400">{t(`src_${result.source as (typeof SOURCES)[number]}` as const)}</p>
          )}
        </div>
      )}
      {result?.error && <p className="mt-2 text-xs text-amber-700">{result.error}</p>}
    </div>
  );
}
