"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { shrinkImage } from "@/lib/shrinkImage";
import { useI18n } from "@/components/I18nProvider";
import { deleteClientUpload, registerClientUpload, type ClientUploadRow } from "@/lib/actions/clientUploads";

const MAX_BYTES = 5 * 1024 * 1024;
const KIND_KEYS = { passaporto: "files.kindPassport", carta_identita: "files.kindId", altro: "files.kindOther" } as const;
type Kind = keyof typeof KIND_KEYS;

const fmtDate = (d: string, locale: string) => new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
const fmtSize = (b: number | null) => (b ? (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`) : "");

// File caricati dal cliente nella sua scheda. Lato cliente: elenco e caricamento (se l'agenzia l'ha permesso);
// lato agenzia: solo elenco, apertura e cancellazione.
export default function ClientFiles({
  clientId,
  userId,
  rows,
  mode,
  allowed = false,
  agency = "",
}: {
  clientId: string;
  userId?: string;
  rows: ClientUploadRow[];
  mode: "client" | "agency";
  allowed?: boolean;
  agency?: string;
}) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<Kind>("passaporto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !userId) return;
    setError(null);
    const isImage = /^image\/(jpeg|png|webp)$/.test(file.type);
    if (file.type !== "application/pdf" && !isImage) return setError(t("files.wrongType"));
    setBusy(true);
    try {
      let body: Blob = file;
      let mime = file.type;
      if (isImage) {
        // foto ridotta: più leggera, e senza dati nascosti (come la posizione)
        body = await shrinkImage(file, 2000);
        mime = "image/jpeg";
      }
      if (body.size > MAX_BYTES) throw new Error(t("files.tooBig"));
      const ext = mime === "application/pdf" ? "pdf" : "jpg";
      const path = `${userId}/${clientId}/${crypto.randomUUID()}.${ext}`;
      const up = await createClient().storage.from("client-uploads").upload(path, body, { contentType: mime, upsert: false });
      if (up.error) throw new Error(t("files.failed"));
      const title = file.name.replace(/\.[^.]+$/, "").slice(0, 80) || t(KIND_KEYS[kind]);
      const saved = await registerClientUpload({ clientId, kind, title, path, size: body.size, mime: mime as "application/pdf" | "image/jpeg" });
      if (!saved.ok) throw new Error(saved.error);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message !== "formato" && err.message !== "canvas" ? err.message : t("files.failed"));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm(t("files.deleteConfirm"))) return;
    setBusy(true);
    setError(null);
    const r = await deleteClientUpload(id);
    setBusy(false);
    if (!r.ok) setError(r.error);
    else router.refresh();
  }

  if (mode === "client" && !allowed && rows.length === 0) return null;

  return (
    <section className="mt-4 rounded-xl border border-gr-line bg-white p-4" aria-label={mode === "agency" ? t("files.agencyTitle") : t("files.title")}>
      <h3 className="text-base font-semibold text-gr-primary">{mode === "agency" ? t("files.agencyTitle") : t("files.title")}</h3>
      {mode === "client" && allowed && (
        <>
          <p className="mt-1 text-sm text-slate-600">{t("files.intro", { agency: agency || "—" })}</p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <label className="text-sm">
              <span className="mb-1 block text-xs font-medium text-slate-600">{t("files.kind")}</span>
              <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {(Object.keys(KIND_KEYS) as Kind[]).map((k) => (
                  <option key={k} value={k}>{t(KIND_KEYS[k])}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={busy || rows.length >= 8}
              onClick={() => input.current?.click()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gr-primary px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} {busy ? t("files.uploading") : t("files.choose")}
            </button>
            <input ref={input} type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" onChange={onPick} />
          </div>
          <p className="mt-1 text-xs text-slate-500">{t("files.hint")}</p>
        </>
      )}
      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {rows.length === 0 ? (
        mode === "agency" && <p className="mt-2 text-sm text-slate-500">{t("files.agencyEmpty")}</p>
      ) : (
        <ul className="mt-3 divide-y divide-gr-sand">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 py-2">
              <FileText size={16} className="shrink-0 text-gr-accent-strong" aria-hidden />
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate font-medium text-slate-800">{r.title}</span>
                <span className="block text-xs text-slate-500">
                  {t(KIND_KEYS[(r.kind as Kind) in KIND_KEYS ? (r.kind as Kind) : "altro"])} · {fmtDate(r.created_at, locale)}
                  {r.size_bytes ? ` · ${fmtSize(r.size_bytes)}` : ""}
                </span>
              </span>
              {r.url && (
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-gr-line px-3 text-sm font-medium text-gr-primary hover:bg-gr-cream">
                  <ExternalLink size={14} /> {t("files.open")}
                </a>
              )}
              <button type="button" disabled={busy} onClick={() => remove(r.id)} aria-label={t("files.delete")} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-sm text-[#b0413e] hover:bg-red-50 disabled:opacity-60">
                <Trash2 size={14} /> <span className="hidden sm:inline">{t("files.delete")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
