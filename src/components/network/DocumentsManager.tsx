"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Check, FileText, Loader2, Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { addDocument, getDocumentUrl, removeDocument, updateDocument } from "@/lib/actions/documents";
import { DOC_KINDS, docState, type DocKind, type DocRow } from "@/lib/network/documents";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { DOCS_TEXTS, docStateLabelT } from "@/components/network/documents.texts";
import Bold from "@/lib/i18n/Bold";
import { fmtDate } from "@/lib/orders/shared";

const TONE = {
  scaduto: "border-red-300 bg-red-50 text-red-800",
  in_scadenza: "border-amber-300 bg-amber-50 text-amber-900",
  valido: "border-emerald-200 bg-emerald-50 text-emerald-800",
  senza: "border-slate-200 bg-slate-50 text-slate-600",
} as const;
const field = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-[15px] outline-none focus:border-gr-accent";

// «Documenti e scadenze»: elenco con lo stato di ognuno, rinnovo rapido della data.
export default function DocumentsManager({ userId, today, docs, notReady }: { userId: string; today: string; docs: DocRow[]; notReady: boolean }) {
  const router = useRouter();
  const t = useTexts(DOCS_TEXTS);
  const { locale } = useI18n();
  const docKindLabel = (k: string) => (DOC_KINDS.some((x) => x.value === k) ? t(`k_${k as DocKind}`) : t("k_altro"));
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(docs.length === 0);
  const [kind, setKind] = useState<DocKind>("assicurazione");
  const [title, setTitle] = useState("");
  const [expires, setExpires] = useState("");
  const [noExpiry, setNoExpiry] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [renewing, setRenewing] = useState<string | null>(null);
  const [renewDate, setRenewDate] = useState("");
  const [confirmDel, setConfirmDel] = useState<string | null>(null);

  const states = docs.map((d) => docState(d.expires_on, today));
  const expired = states.filter((s) => s.state === "scaduto").length;
  const soon = states.filter((s) => s.state === "in_scadenza").length;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const name = (title.trim() || docKindLabel(kind)).slice(0, 80);
    if (!noExpiry && !expires) return setError(t("pickDate"));
    setBusy(true);
    try {
      const r = await addDocument({ kind, title: name, expires_on: noExpiry ? null : expires, note, path: null, size: 0, mime: null });
      if (!r.ok) throw new Error(r.error);
      setTitle("");
      setExpires("");
      setNoExpiry(false);
      setNote("");
      setAdding(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("cantSave"));
    }
    setBusy(false);
  }

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? t("error"));
      after?.();
      router.refresh();
    });

  async function open(id: string) {
    setError(null);
    // la finestra va aperta subito (altrimenti il telefono la blocca), poi si scrive l'indirizzo
    const w = window.open("", "_blank");
    const r = await getDocumentUrl(id);
    if (!r.ok) {
      w?.close();
      return setError(r.error);
    }
    if (w) w.location.href = r.url;
    else window.location.assign(r.url);
  }

  const sizeLabel = (n: number | null) => (n ? (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`) : "");

  return (
    <div>
      <p className="eyebrow">{t("partner")}</p>
      <h1 className="mt-1 text-3xl text-gr-primary">{t("title")}</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        <Bold text={t("intro")} />
      </p>

      {notReady && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0083")}</p>}

      {(expired > 0 || soon > 0) && (
        <div className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${expired > 0 ? TONE.scaduto : TONE.in_scadenza}`} role="status">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            {expired > 0 && <strong>{expired === 1 ? t("expired1") : t("expiredN", { n: expired })}</strong>}
            {expired > 0 && soon > 0 && t("and")}
            {soon > 0 && <strong>{soon === 1 ? t("soon1") : t("soonN", { n: soon })}</strong>}
            {t("renewThem")}
          </p>
        </div>
      )}

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gr-primary">{t("yourDocs")}{docs.length ? ` (${docs.length})` : ""}</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white transition hover:bg-gr-primary-dark active:scale-[0.97]">
            <Plus size={16} aria-hidden /> {t("add")}
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={save} className="mt-3 space-y-3 rounded-2xl border border-gr-line bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-base font-semibold text-gr-primary">{t("newDoc")}</p>
            {docs.length > 0 && (
              <button type="button" onClick={() => { setAdding(false); setError(null); }} aria-label={t("close")} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            )}
          </div>
          <div>
            <label htmlFor="doc-kind" className="mb-1 block text-sm font-medium text-slate-700">{t("whichDoc")}</label>
            <select id="doc-kind" value={kind} onChange={(e) => setKind(e.target.value as DocKind)} className={field}>
              {DOC_KINDS.map((k) => <option key={k.value} value={k.value}>{t(`k_${k.value}`)}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">{t(`k_${kind}_h`)}</p>
          </div>
          <div>
            <label htmlFor="doc-title" className="mb-1 block text-sm font-medium text-slate-700">{t("nameOpt")}</label>
            <input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={t("namePh", { kind: docKindLabel(kind) })} className={field} />
          </div>
          <div>
            <label htmlFor="doc-exp" className="mb-1 block text-sm font-medium text-slate-700">{t("expiry")}</label>
            <input id="doc-exp" type="date" value={expires} disabled={noExpiry} onChange={(e) => setExpires(e.target.value)} min="2000-01-01" max="2100-12-31" className={`${field} disabled:bg-slate-100 disabled:text-slate-400`} />
            <label className="mt-2 flex min-h-9 items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={noExpiry} onChange={(e) => setNoExpiry(e.target.checked)} className="h-5 w-5" /> {t("noExpiry")}
            </label>
          </div>
          <div>
            <label htmlFor="doc-note" className="mb-1 block text-sm font-medium text-slate-700">{t("noteOpt")}</label>
            <input id="doc-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t("notePh")} className={field} />
          </div>
          <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white transition hover:bg-gr-primary-dark active:scale-[0.98] disabled:opacity-60 sm:w-auto">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} {t("saveDoc")}
          </button>
        </form>
      )}

      {docs.length === 0 && !adding && !notReady && (
        <p className="mt-3 rounded-2xl border border-dashed border-gr-line bg-white/60 px-4 py-6 text-center text-sm text-slate-600">{t("empty")}</p>
      )}

      <ul className="mt-3 space-y-3">
        {docs.map((d, i) => {
          const s = states[i];
          return (
            <li key={d.id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gr-cream text-gr-primary"><ShieldCheck size={20} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-snug text-slate-900">{d.title}</p>
                  <p className="text-sm text-slate-600">{docKindLabel(d.kind)}{d.note ? ` · ${d.note}` : ""}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[s.state]}`}>
                      {s.state === "scaduto" || s.state === "in_scadenza" ? <AlertTriangle size={12} aria-hidden /> : <CalendarClock size={12} aria-hidden />} {docStateLabelT(s, t)}
                    </span>
                    {d.expires_on && <span className="text-slate-600">{fmtDate(d.expires_on, { day: "numeric", month: "long", year: "numeric" }, locale)}</span>}
                  </p>
                </div>
              </div>

              {renewing === d.id ? (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-gr-cream p-3">
                  <div>
                    <label htmlFor={`renew-${d.id}`} className="mb-1 block text-sm font-medium text-slate-700">{t("newExpiry")}</label>
                    <input id={`renew-${d.id}`} type="date" value={renewDate} onChange={(e) => setRenewDate(e.target.value)} min="2000-01-01" max="2100-12-31" className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-[15px]" />
                  </div>
                  <button type="button" disabled={pending || !renewDate} onClick={() => run(() => updateDocument(d.id, { expires_on: renewDate }), () => setRenewing(null))} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white disabled:opacity-60">
                    {pending && <Loader2 size={15} className="animate-spin" aria-hidden />} {t("save")}
                  </button>
                  <button type="button" onClick={() => setRenewing(null)} className="min-h-11 rounded-xl border border-gr-line bg-white px-4 text-sm font-semibold text-gr-primary">{t("cancel")}</button>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {d.path && (
                    <button type="button" onClick={() => open(d.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.97]">
                      <FileText size={16} aria-hidden /> {t("openFile")}{d.size_bytes ? ` (${sizeLabel(d.size_bytes)})` : ""}
                    </button>
                  )}
                  <button type="button" onClick={() => { setRenewing(d.id); setRenewDate(""); setError(null); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition active:scale-[0.97] ${s.state === "scaduto" || s.state === "in_scadenza" ? "bg-gr-primary text-white hover:bg-gr-primary-dark" : "border border-gr-line bg-white text-gr-primary hover:bg-gr-cream"}`}>
                    <Pencil size={15} aria-hidden /> {t("renewed")}
                  </button>
                  {confirmDel === d.id ? (
                    <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-50 px-3 text-sm text-red-800">
                      {t("deleteQ")}
                      <button type="button" disabled={pending} onClick={() => run(() => removeDocument(d.id), () => setConfirmDel(null))} className="font-semibold underline">{t("yes")}</button>
                      <button type="button" onClick={() => setConfirmDel(null)} className="font-semibold underline">{t("no")}</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDel(d.id)} aria-label={t("deleteX", { title: d.title })} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gr-line bg-white px-3 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700 active:scale-[0.97]">
                      <Trash2 size={15} aria-hidden /> {t("delete")}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-slate-500">
        {t("disclaimer")} <Link href="/rete/home" className="underline">{t("goHome")}</Link>
      </p>
    </div>
  );
}
