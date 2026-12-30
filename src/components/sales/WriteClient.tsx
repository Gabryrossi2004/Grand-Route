"use client";

import { useState, useTransition } from "react";
import { Copy, FileText, Mail, MessageCircle } from "lucide-react";
import Modal from "@/components/Modal";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { followUpContact, setCallback, type FollowUpContact } from "@/lib/actions/salesPhase";
import { followUpMessage } from "@/lib/followUp";
import { tripEmailHref } from "@/lib/office/links";
import { whatsappNumber } from "@/lib/opsSheet";
import type { Phase } from "@/lib/salesPhase";
import { CallDays } from "./CallBack";
import { SALES_TEXTS } from "./sales.texts";

const field = "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const LANGS = [
  ["it", "Italiano"],
  ["en", "English"],
] as const;

// Un messaggio già pronto per risentire il cliente. Non parte niente da solo: si apre WhatsApp o l'email e lo invia l'agenzia.
export default function WriteClient({ tripId, title, phase, today }: { tripId: string; title: string; phase: Phase; today: string }) {
  const t = useTexts(SALES_TEXTS);
  const { lang: siteLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState<FollowUpContact | null>(null);
  const [lang, setLang] = useState<"it" | "en">(siteLang === "en" ? "en" : "it");
  const [text, setText] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [used, setUsed] = useState(false); // messaggio aperto o copiato: si propone quando risentirlo
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (phase === "vinto" || phase === "perso") return null;

  function show() {
    setOpen(true);
    setUsed(false);
    setError(null);
    setContact(null);
    start(async () => {
      const res = await followUpContact(tripId);
      if ("error" in res) return setError(res.error);
      setContact(res);
      setPhone(res.phone);
      setEmail(res.email);
      if (phase !== "vinto" && phase !== "perso") setText(followUpMessage(res, phase, lang).text);
    });
  }

  function again(day: string) {
    setError(null);
    start(async () => {
      const res = await setCallback(tripId, day);
      if ("error" in res) setError(res.error);
      else setOpen(false);
    });
  }

  const wa = whatsappNumber(phone);
  const mail = email.trim();
  const subject = contact ? followUpMessage(contact, phase, lang).subject : "";
  const button = "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold";
  const off = "cursor-not-allowed bg-slate-200 text-slate-600";

  return (
    <>
      <button type="button" aria-label={t("callFor", { action: t("write"), title })} onClick={show} className="inline-flex items-center gap-2 py-1 text-xs font-medium text-gr-primary hover:underline">
        <MessageCircle size={13} aria-hidden className="text-gr-accent-strong" /> {t("write")}
      </button>

      {open && (
        <Modal title={t("write")} onClose={() => setOpen(false)}>
          <p className="break-words text-base font-medium text-gr-primary">{title}</p>
          <p className="mt-1 text-sm text-slate-600">{t("writeIntro")}</p>
          {!contact && !error && <p className="mt-4 text-sm text-slate-600">{t("writeLoading")}</p>}
          {contact && (
            <>
              <div role="group" aria-label={t("writeLang")} className="mt-4 flex w-fit gap-1 rounded-lg border border-gr-line bg-white p-1">
                {LANGS.map(([code, name]) => (
                  <button
                    key={code}
                    type="button"
                    lang={code}
                    aria-pressed={lang === code}
                    onClick={() => {
                      if (code === lang) return;
                      setLang(code);
                      setText(followUpMessage(contact, phase, code).text);
                    }}
                    className={`rounded-md px-3 py-1 text-sm font-medium ${lang === code ? "bg-gr-primary text-white" : "text-slate-600 hover:bg-slate-100"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <label className="mt-3 block text-sm font-medium text-slate-700">
                {t("writeText")}
                <textarea value={text} lang={lang} rows={8} onChange={(e) => setText(e.target.value)} className={`${field} leading-relaxed`} />
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  {t("writePhone")}
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={field} />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  {t("writeEmail")}
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
                </label>
              </div>
              {(phone.trim() !== contact.phone || mail !== contact.email) && <p className="mt-1.5 text-xs text-slate-600">{t("writeNoSave")}</p>}
              {!wa && <p className="mt-1.5 text-xs text-slate-600">{t("writeNoPhone")}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : undefined}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={!wa}
                  onClick={() => wa && setUsed(true)}
                  className={`${button} ${wa ? "bg-[#15803d] text-white hover:bg-[#166534]" : off}`}
                >
                  <MessageCircle size={16} aria-hidden /> WhatsApp
                </a>
                <a
                  href={mail ? `mailto:${encodeURIComponent(mail).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text.replace(/\n/g, "\r\n"))}` : undefined}
                  aria-disabled={!mail}
                  onClick={() => mail && setUsed(true)}
                  className={`${button} ${mail ? "bg-gr-primary text-white hover:bg-gr-primary-dark" : off}`}
                >
                  <Mail size={16} aria-hidden /> {t("writeOpenEmail")}
                </a>
                <form method="post" action={tripEmailHref(tripId)} onSubmit={() => setUsed(true)}>
                  <input type="hidden" name="to" value={mail} />
                  <input type="hidden" name="subject" value={subject} />
                  <input type="hidden" name="text" value={text} />
                  <button type="submit" className={`${button} border border-gr-line text-gr-primary hover:bg-gr-cream`}>
                    <FileText size={16} aria-hidden /> {t("writeOutlook")}
                  </button>
                </form>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(text);
                      setCopied(true);
                      setUsed(true);
                      setTimeout(() => setCopied(false), 1500);
                    } catch {}
                  }}
                  className={`${button} border border-gr-line text-gr-primary hover:bg-gr-cream`}
                >
                  <Copy size={16} aria-hidden /> {t(copied ? "writeCopied" : "writeCopy")}
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-600">{t("writeOutlookHint")}</p>
              {used && (
                <div role="group" aria-label={t("writeAgain")} className="mt-5 border-t border-gr-line pt-4">
                  <p className="text-sm font-medium text-gr-primary">{t("writeAgain")}</p>
                  <p className="text-xs text-slate-600">{t("writeAgainHint")}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <CallDays today={today} days={[3, 7, 14]} disabled={pending} onPick={again} />
                  </div>
                </div>
              )}
            </>
          )}
          {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        </Modal>
      )}
    </>
  );
}
