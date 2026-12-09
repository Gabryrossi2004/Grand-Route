"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Paperclip, Send, Sparkles, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { discardMessage, draftReplyWithZefiro, finishMessage, getTeamContacts, startMessage, type TeamContact } from "@/lib/actions/mail";
import { MAX_FILES, MAX_FILE_BYTES, fileSize, safeFileName } from "@/lib/mail/shared";
import type { OrderPartner } from "@/lib/orders/shared";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { fill } from "@/lib/i18n/texts";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { MAIL_TEXTS } from "./mail.texts";

const input = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

// Scrivere: risposta in una conversazione oppure nuovo messaggio (destinatari, oggetto, testo, allegati)
export default function Composer({
  threadId = null,
  partners = [],
  base,
  initialTo = [],
  initialSubject = "",
  initialBody = "",
  compact = false,
}: {
  threadId?: string | null;
  partners?: OrderPartner[];
  base: string;
  initialTo?: string[];
  initialSubject?: string;
  initialBody?: string;
  compact?: boolean;
}) {
  const t = useTexts(MAIL_TEXTS);
  const { lang, locale } = useI18n();
  const router = useRouter();
  const [to, setTo] = useState<string[]>(initialTo);
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // Agenzie con un team: si può scrivere a una persona o a un reparto invece che a tutti
  const [contacts, setContacts] = useState<Record<string, TeamContact[]>>({});
  const [targets, setTargets] = useState<Record<string, string>>({});
  const asked = useRef<Set<string>>(new Set());
  const [hint, setHint] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const isNew = !threadId;
  const draftKey = `gr-mail-bozza-${threadId ?? "nuovo"}`;

  // Il riquadro cresce con il testo: si vede sempre tutto quello che stai scrivendo, senza barra di scorrimento interna
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [body]);

  useEffect(() => {
    for (const id of to) {
      if (asked.current.has(id)) continue;
      asked.current.add(id);
      getTeamContacts(id).then((list) => setContacts((c) => ({ ...c, [id]: list })));
    }
  }, [to]);

  // Bozza salvata sul dispositivo: se cambi pagina o si chiude la finestra, il testo non si perde
  useEffect(() => {
    if (initialBody) return;
    const id = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(draftKey);
        if (saved) setBody((b) => b || saved);
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, [draftKey, initialBody]);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (body.trim()) localStorage.setItem(draftKey, body);
        else localStorage.removeItem(draftKey);
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [body, draftKey]);

  const addFiles = (list: FileList | File[]) => {
    setError(null);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (f.size > MAX_FILE_BYTES) {
        setError(fill(t("tooBig"), { name: f.name }));
        continue;
      }
      if (next.length >= MAX_FILES) {
        setError(fill(t("maxFiles"), { n: MAX_FILES }));
        break;
      }
      next.push(f);
    }
    setFiles(next);
  };

  const send = () =>
    start(async () => {
      setError(null);
      if (isNew && to.length === 0) return setError(t("pickRecipient"));
      if (!body.trim() && files.length === 0) return setError(t("writeOrAttach"));
      const started = await startMessage(threadId, subject || t("noSubject"), to, body, targets);
      if (!started.ok) return setError(started.error);
      const uploaded: { path: string; name: string; size: number; mime: string }[] = [];
      const supabase = createClient();
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setProgress(fill(t("uploading"), { name: f.name, i: i + 1, n: files.length }));
        const path = `${started.threadId}/${started.messageId}/${Date.now().toString(36)}-${safeFileName(f.name)}`;
        const up = await supabase.storage.from("mail-files").upload(path, f, { contentType: f.type || "application/octet-stream", upsert: false });
        if (up.error) {
          setProgress(null);
          await discardMessage(started.messageId);
          return setError(fill(t("uploadFail"), { name: f.name }));
        }
        uploaded.push({ path, name: f.name, size: f.size, mime: f.type });
      }
      setProgress(null);
      const done = await finishMessage(started.messageId, uploaded);
      if (!done.ok) return setError(done.error);
      setBody("");
      setFiles([]);
      try {
        localStorage.removeItem(draftKey);
      } catch {}
      if (isNew) router.push(`${base}/${done.threadId}`);
      else router.refresh();
    });

  const suggest = () =>
    start(async () => {
      if (!threadId) return;
      setError(null);
      const r = await draftReplyWithZefiro(threadId, hint);
      if (!r.ok) return setError(r.error);
      setBody(r.text);
      setAiOpen(false);
    });

  const filtered = partners.filter((p) => !to.includes(p.user_id) && p.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div
      className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files?.length) addFiles(e.dataTransfer.files);
      }}
    >
      {isNew && (
        <div className="mb-3 space-y-3">
          <div>
            <p className="mb-1 text-sm font-medium text-slate-700">{t("to")}</p>
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2 py-1.5">
              {to.map((id) => {
                const p = partners.find((x) => x.user_id === id);
                return (
                  <span key={id} className="flex items-center gap-1 rounded-full bg-gr-primary py-1 pl-3 pr-1 text-xs font-medium text-white">
                    {p?.name ?? "Partner"}
                    <button type="button" onClick={() => setTo(to.filter((x) => x !== id))} className="rounded-full p-0.5 hover:bg-white/20" aria-label={t("remove")}><X size={12} /></button>
                  </span>
                );
              })}
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={to.length ? t("addMore") : t("searchPartner")} className="min-w-32 flex-1 px-1 py-1 text-sm outline-none" aria-label={t("recipients")} />
            </div>
            {search && (
              <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-gr-line bg-white text-sm shadow">
                {filtered.slice(0, 8).map((p) => (
                  <li key={p.user_id}>
                    <button type="button" onClick={() => { setTo([...to, p.user_id]); setSearch(""); }} className="block w-full px-3 py-2 text-left hover:bg-gr-cream">
                      {p.name} <span className="text-xs text-slate-500">· {kindLabelIn(p.kind, lang)}</span>
                    </button>
                  </li>
                ))}
                {filtered.length === 0 && <li className="px-3 py-2 text-slate-500">{t("noPartnerMatch")}</li>}
              </ul>
            )}
            {!search && partners.length > 0 && to.length === 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {partners.slice(0, 6).map((p) => (
                  <button key={p.user_id} type="button" onClick={() => setTo([...to, p.user_id])} className="rounded-full border border-gr-line px-2.5 py-1 text-xs text-gr-primary hover:border-gr-accent-strong">+ {p.name}</button>
                ))}
              </div>
            )}
            {to.map((id) => {
              const list = contacts[id] ?? [];
              if (list.length === 0) return null;
              const name = partners.find((x) => x.user_id === id)?.name ?? t("theAgency");
              const people = list.filter((c) => c.kind === "person");
              const depts = list.filter((c) => c.kind === "dept");
              return (
                <div key={`t-${id}`} className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-gr-cream px-3 py-2 text-sm">
                  <label htmlFor={`mail-target-${id}`} className="font-medium text-slate-700">{fill(t("writeTo"), { name })}</label>
                  <select
                    id={`mail-target-${id}`}
                    value={targets[id] ?? ""}
                    onChange={(e) => setTargets((t) => ({ ...t, [id]: e.target.value }))}
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm outline-none focus:border-gr-accent"
                  >
                    <option value="">{t("wholeAgency")}</option>
                    {people.length > 0 && (
                      <optgroup label={t("aPerson")}>
                        {people.map((c) => (
                          <option key={c.ref} value={c.ref}>
                            {c.name}
                            {c.job_title ? ` · ${c.job_title}` : ""}
                            {c.extension ? ` (int. ${c.extension})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {depts.length > 0 && (
                      <optgroup label={t("aDept")}>
                        {depts.map((c) => (
                          <option key={c.ref} value={c.ref}>{fill(t("deptN"), { name: c.name })}</option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              );
            })}
            {partners.length === 0 && <p className="mt-1 text-xs text-amber-700">{t("noPartners")}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="mail-subject">{t("subject")}</label>
            <input id="mail-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} className={input} />
          </div>
        </div>
      )}
      <label className="sr-only" htmlFor="mail-body">{t("message")}</label>
      <textarea
        id="mail-body"
        ref={area}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={compact ? 4 : 10}
        maxLength={50000}
        placeholder={isNew ? t("writeMessage") : t("writeReply")}
        className={`${input} min-h-24 resize-none overflow-hidden leading-relaxed`}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
        }}
      />
      {files.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-1.5 rounded-lg border border-gr-line bg-gr-cream py-1 pl-2.5 pr-1 text-xs text-slate-700">
              <Paperclip size={12} /> <span className="max-w-[12rem] truncate">{f.name}</span> <span className="text-slate-400">{fileSize(f.size, locale)}</span>
              <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))} className="rounded p-0.5 hover:bg-white" aria-label={fill(t("removeName"), { name: f.name })}><X size={12} /></button>
            </li>
          ))}
        </ul>
      )}
      {aiOpen && threadId && (
        <div className="mt-2 flex flex-wrap gap-2 rounded-xl bg-gr-cream p-2">
          <input value={hint} onChange={(e) => setHint(e.target.value)} maxLength={500} placeholder={t("hintPh")} className={`${input} flex-1`} />
          <button type="button" disabled={pending} onClick={suggest} className="rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{t("writeDraft")}</button>
        </div>
      )}
      {progress && <p className="mt-2 flex items-center gap-2 text-sm text-slate-600"><Loader2 size={14} className="animate-spin" /> {progress}</p>}
      {error && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={send} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} {t("send")}
        </button>
        <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center gap-1.5 rounded-full border border-gr-line px-4 py-2 text-sm font-medium text-slate-700 hover:border-gr-accent-strong">
          <Paperclip size={15} /> {t("attach")}
        </button>
        <input ref={fileInput} type="file" multiple className="hidden" onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
        {threadId && (
          <button type="button" onClick={() => setAiOpen((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-gr-accent-deep hover:bg-gr-cream">
            <Sparkles size={15} /> {t("zefiroHelp")}
          </button>
        )}
        <span className="ml-auto hidden text-xs text-slate-400 sm:inline">{t("dropHint")}</span>
      </div>
    </div>
  );
}
