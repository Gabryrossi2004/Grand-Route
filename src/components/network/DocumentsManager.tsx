"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Check, FileText, Loader2, Paperclip, Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { addDocument, getDocumentUrl, removeDocument, updateDocument } from "@/lib/actions/documents";
import { DOC_FILE_TYPES, DOC_KINDS, MAX_DOC_BYTES, docKindLabel, docState, docStateLabel, type DocKind, type DocRow } from "@/lib/network/documents";
import { fmtDate } from "@/lib/orders/shared";

const FILES_BUCKET = "network-files";
const TONE = {
  scaduto: "border-red-300 bg-red-50 text-red-800",
  in_scadenza: "border-amber-300 bg-amber-50 text-amber-900",
  valido: "border-emerald-200 bg-emerald-50 text-emerald-800",
  senza: "border-slate-200 bg-slate-50 text-slate-600",
} as const;
const field = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-[15px] outline-none focus:border-[#cda876]";

// «Documenti e scadenze»: elenco con lo stato di ognuno, aggiunta con file facoltativo, rinnovo rapido della data.
export default function DocumentsManager({ userId, today, docs, notReady }: { userId: string; today: string; docs: DocRow[]; notReady: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(docs.length === 0);
  const [kind, setKind] = useState<DocKind>("assicurazione");
  const [title, setTitle] = useState("");
  const [expires, setExpires] = useState("");
  const [noExpiry, setNoExpiry] = useState(false);
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [renewing, setRenewing] = useState<string | null>(null);
  const [renewDate, setRenewDate] = useState("");
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const states = docs.map((d) => docState(d.expires_on, today));
  const expired = states.filter((s) => s.state === "scaduto").length;
  const soon = states.filter((s) => s.state === "in_scadenza").length;

  function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!f) return;
    const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
    if (!DOC_FILE_TYPES[ext]) return setError("Formato non supportato: carica un PDF o una foto (JPG, PNG).");
    if (f.size > MAX_DOC_BYTES) return setError("Il file supera i 10 MB.");
    setError(null);
    setFile(f);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const name = (title.trim() || docKindLabel(kind)).slice(0, 80);
    if (!noExpiry && !expires) return setError("Scegli la data di scadenza, oppure spunta «Non scade».");
    setBusy(true);
    let path: string | null = null;
    let mime: string | null = null;
    try {
      if (file) {
        const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
        mime = DOC_FILE_TYPES[ext];
        path = `${userId}/docs/${crypto.randomUUID()}.${ext}`;
        const up = await createClient().storage.from(FILES_BUCKET).upload(path, file, { contentType: mime, upsert: false });
        if (up.error) throw new Error("Caricamento non riuscito. Controlla la connessione e riprova.");
      }
      const r = await addDocument({ kind, title: name, expires_on: noExpiry ? null : expires, note, path, size: file?.size ?? 0, mime });
      if (!r.ok) {
        if (path) await createClient().storage.from(FILES_BUCKET).remove([path]);
        throw new Error(r.error);
      }
      setTitle("");
      setExpires("");
      setNoExpiry(false);
      setNote("");
      setFile(null);
      setAdding(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Non sono riuscito a salvare.");
    }
    setBusy(false);
  }

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Errore");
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
    else window.location.href = r.url;
  }

  const sizeLabel = (n: number | null) => (n ? (n > 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`) : "");

  return (
    <div>
      <p className="eyebrow">Partner</p>
      <h1 className="mt-1 text-3xl text-[#233c5e]">Documenti e scadenze</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Tieni qui patente, assicurazione, licenze, revisione e certificati. Sono <strong>privati</strong>: li vedi solo tu. Ti avvisiamo con una notifica sul telefono e una email{" "}
        <strong>30 giorni prima</strong>, <strong>7 giorni prima</strong> e <strong>il giorno della scadenza</strong>.
      </p>

      {notReady && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per usare i documenti serve l&apos;aggiornamento del database (migrazione 0083, in Supabase → SQL Editor).</p>}

      {(expired > 0 || soon > 0) && (
        <div className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${expired > 0 ? TONE.scaduto : TONE.in_scadenza}`} role="status">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            {expired > 0 && <strong>{expired === 1 ? "1 documento è scaduto" : `${expired} documenti sono scaduti`}</strong>}
            {expired > 0 && soon > 0 && " e "}
            {soon > 0 && <strong>{soon === 1 ? "1 sta per scadere" : `${soon} stanno per scadere`}</strong>}
            . Rinnovali e aggiorna la data qui sotto.
          </p>
        </div>
      )}

      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p>}

      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-[#233c5e]">I tuoi documenti{docs.length ? ` (${docs.length})` : ""}</h2>
        {!adding && (
          <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#233c5e] px-4 text-sm font-semibold text-white transition hover:bg-[#17283f] active:scale-[0.97]">
            <Plus size={16} aria-hidden /> Aggiungi
          </button>
        )}
      </div>

      {adding && (
        <form onSubmit={save} className="mt-3 space-y-3 rounded-2xl border border-[#e6d7bb] bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-base font-semibold text-[#233c5e]">Nuovo documento</p>
            {docs.length > 0 && (
              <button type="button" onClick={() => { setAdding(false); setError(null); }} aria-label="Chiudi" className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            )}
          </div>
          <div>
            <label htmlFor="doc-kind" className="mb-1 block text-sm font-medium text-slate-700">Che documento è?</label>
            <select id="doc-kind" value={kind} onChange={(e) => setKind(e.target.value as DocKind)} className={field}>
              {DOC_KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
            <p className="mt-1 text-xs text-slate-500">{DOC_KINDS.find((k) => k.value === kind)?.hint}</p>
          </div>
          <div>
            <label htmlFor="doc-title" className="mb-1 block text-sm font-medium text-slate-700">Nome (facoltativo)</label>
            <input id="doc-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={`Es. ${docKindLabel(kind)} furgone 9 posti`} className={field} />
          </div>
          <div>
            <label htmlFor="doc-exp" className="mb-1 block text-sm font-medium text-slate-700">Data di scadenza</label>
            <input id="doc-exp" type="date" value={expires} disabled={noExpiry} onChange={(e) => setExpires(e.target.value)} min="2000-01-01" max="2100-12-31" className={`${field} disabled:bg-slate-100 disabled:text-slate-400`} />
            <label className="mt-2 flex min-h-9 items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={noExpiry} onChange={(e) => setNoExpiry(e.target.checked)} className="h-5 w-5" /> Non scade
            </label>
          </div>
          <div>
            <label htmlFor="doc-note" className="mb-1 block text-sm font-medium text-slate-700">Nota (facoltativa)</label>
            <input id="doc-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Es. n. polizza 123456, compagnia…" className={field} />
          </div>
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">File (facoltativo)</p>
            <input ref={fileRef} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={pickFile} className="sr-only" id="doc-file" />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#e6d7bb] bg-white px-3 text-sm font-semibold text-[#233c5e] hover:bg-[#faf3e6]">
                <Paperclip size={16} aria-hidden /> {file ? "Cambia file" : "Allega PDF o foto"}
              </button>
              {file && <span className="min-w-0 truncate text-sm text-slate-600">{file.name} · {sizeLabel(file.size)} <button type="button" onClick={() => setFile(null)} className="ml-1 text-xs underline">togli</button></span>}
            </div>
            <p className="mt-1 text-xs text-slate-500">PDF, JPG o PNG fino a 10 MB. Resta privato.</p>
          </div>
          <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#233c5e] px-4 text-sm font-semibold text-white transition hover:bg-[#17283f] active:scale-[0.98] disabled:opacity-60 sm:w-auto">
            {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />} Salva documento
          </button>
        </form>
      )}

      {docs.length === 0 && !adding && !notReady && (
        <p className="mt-3 rounded-2xl border border-dashed border-[#e6d7bb] bg-white/60 px-4 py-6 text-center text-sm text-slate-600">Nessun documento. Aggiungi il primo: ti ricorderemo noi la scadenza.</p>
      )}

      <ul className="mt-3 space-y-3">
        {docs.map((d, i) => {
          const s = states[i];
          return (
            <li key={d.id} className="rounded-2xl border border-[#e6d7bb] bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#faf3e6] text-[#233c5e]"><ShieldCheck size={20} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold leading-snug text-slate-900">{d.title}</p>
                  <p className="text-sm text-slate-600">{docKindLabel(d.kind)}{d.note ? ` · ${d.note}` : ""}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[s.state]}`}>
                      {s.state === "scaduto" || s.state === "in_scadenza" ? <AlertTriangle size={12} aria-hidden /> : <CalendarClock size={12} aria-hidden />} {docStateLabel(s)}
                    </span>
                    {d.expires_on && <span className="text-slate-600">{fmtDate(d.expires_on, { day: "numeric", month: "long", year: "numeric" })}</span>}
                  </p>
                </div>
              </div>

              {renewing === d.id ? (
                <div className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-[#faf3e6] p-3">
                  <div>
                    <label htmlFor={`renew-${d.id}`} className="mb-1 block text-sm font-medium text-slate-700">Nuova scadenza</label>
                    <input id={`renew-${d.id}`} type="date" value={renewDate} onChange={(e) => setRenewDate(e.target.value)} min="2000-01-01" max="2100-12-31" className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-[15px]" />
                  </div>
                  <button type="button" disabled={pending || !renewDate} onClick={() => run(() => updateDocument(d.id, { expires_on: renewDate }), () => setRenewing(null))} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#233c5e] px-4 text-sm font-semibold text-white disabled:opacity-60">
                    {pending && <Loader2 size={15} className="animate-spin" aria-hidden />} Salva
                  </button>
                  <button type="button" onClick={() => setRenewing(null)} className="min-h-11 rounded-xl border border-[#e6d7bb] bg-white px-4 text-sm font-semibold text-[#233c5e]">Annulla</button>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {d.path && (
                    <button type="button" onClick={() => open(d.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#e6d7bb] bg-white px-3 text-sm font-semibold text-[#233c5e] transition hover:bg-[#faf3e6] active:scale-[0.97]">
                      <FileText size={16} aria-hidden /> Apri file{d.size_bytes ? ` (${sizeLabel(d.size_bytes)})` : ""}
                    </button>
                  )}
                  <button type="button" onClick={() => { setRenewing(d.id); setRenewDate(""); setError(null); }} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition active:scale-[0.97] ${s.state === "scaduto" || s.state === "in_scadenza" ? "bg-[#233c5e] text-white hover:bg-[#17283f]" : "border border-[#e6d7bb] bg-white text-[#233c5e] hover:bg-[#faf3e6]"}`}>
                    <Pencil size={15} aria-hidden /> Rinnovato: cambia la data
                  </button>
                  {confirmDel === d.id ? (
                    <span className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-red-50 px-3 text-sm text-red-800">
                      Eliminare?
                      <button type="button" disabled={pending} onClick={() => run(() => removeDocument(d.id), () => setConfirmDel(null))} className="font-semibold underline">Sì</button>
                      <button type="button" onClick={() => setConfirmDel(null)} className="font-semibold underline">No</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDel(d.id)} aria-label={`Elimina ${d.title}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#e6d7bb] bg-white px-3 text-sm font-semibold text-slate-600 transition hover:bg-red-50 hover:text-red-700 active:scale-[0.97]">
                      <Trash2 size={15} aria-hidden /> Elimina
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-slate-500">
        Le notifiche arrivano sul telefono solo se le hai attivate: lo trovi nella Home, in «Metti Grand Route sul telefono». <Link href="/rete/home" className="underline">Vai alla Home</Link>
      </p>
    </div>
  );
}
