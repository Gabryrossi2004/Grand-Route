"use client";

import { useState, useTransition } from "react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import PrintLetterhead from "@/components/print/PrintLetterhead";
import { cleanContacts, MAX_CONTACT_LINES, MAX_CONTACTS, type Letterhead } from "@/lib/letterhead";
import { setPrintContacts } from "./actions";
import { SETTINGS_TEXTS } from "./settings.texts";

// Carta intestata delle stampe: qui il titolare scrive i contatti e vede subito come viene
export default function PrintContactsCard({ head, proposal }: { head: Letterhead; proposal: string }) {
  const t = useTexts(SETTINGS_TEXTS);
  const { lang } = useI18n();
  const proposed = !head.contacts && !!proposal;
  const [text, setText] = useState(head.contacts || proposal);
  const [saved, setSaved] = useState(head.contacts);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setMessage(null);
    start(async () => {
      const r = await setPrintContacts(text).catch(() => null);
      if (r && "contacts" in r) {
        setSaved(r.contacts);
        setText(r.contacts);
        setMessage({ ok: true, text: t("letterheadSaved") });
      } else setMessage({ ok: false, text: r?.error ?? t("saveFailed") });
    });
  }

  return (
    <section id="carta-intestata" className="mb-6 scroll-mt-24 rounded-xl border border-gr-line bg-white p-6">
      <h2 className="mb-1 text-lg font-medium text-gr-primary">{t("letterheadTitle")}</h2>
      <p className="mb-3 text-xs text-slate-600">{t("letterheadHint")}</p>
      <div className="mb-4 overflow-hidden rounded-lg border border-gr-line px-5 pt-5" style={{ zoom: 0.7 }}>
        <PrintLetterhead head={{ ...head, contacts: cleanContacts(text) }} lang={lang} mode="preview" />
      </div>
      <label className="block text-sm font-medium text-slate-800">
        {t("letterheadLabel")}
        <textarea
          value={text}
          rows={MAX_CONTACT_LINES}
          maxLength={MAX_CONTACTS}
          placeholder={t("letterheadPh")}
          onChange={(e) => setText(e.target.value)}
          className="mt-1 w-full rounded-lg border border-gr-line px-3 py-2 text-sm font-normal"
        />
      </label>
      {proposed && saved === "" && <p className="mt-1 text-xs text-amber-800">{t("letterheadProposal")}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={pending || cleanContacts(text) === saved} className="rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
          {t("letterheadSave")}
        </button>
        {message && <p role="status" className={`text-sm ${message.ok ? "text-green-800" : "text-red-700"}`}>{message.text}</p>}
      </div>
    </section>
  );
}
