"use client";

import { useState, useTransition } from "react";
import { Handshake } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { COLLAB_TEXTS } from "@/components/network/collab.texts";
import { endCollaboration, requestCollaboration, respondCollaboration } from "@/lib/actions/network";

export type CollabState = { id: string; status: string; direction: string } | null;

// Richiesta di collaborazione: se viene accettata, i dati di entrambi finiscono nella rubrica dell'altro
export default function CollaborationBox({ toUser, name, state }: { toUser: string; name: string; state: CollabState }) {
  const t = useTexts(COLLAB_TEXTS);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok?: boolean; error?: string }>, ok: string) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) setDone(ok);
      else setError(r.error ?? t("error"));
    });

  const box = "rounded-2xl border border-gr-line bg-white p-4";
  if (done) return <p className="rounded-xl bg-emerald-50 p-4 text-base text-emerald-800">{done}</p>;

  if (state?.status === "accettata")
    return (
      <div className={`${box} flex flex-wrap items-center justify-between gap-3`}>
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700"><Handshake size={18} /> {t("partners", { name })}</p>
        <button type="button" disabled={pending} onClick={() => run(() => endCollaboration(state.id), t("ended"))} className="text-xs font-medium text-slate-500 underline hover:text-slate-800">
          {t("end")}
        </button>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </div>
    );

  if (state?.status === "in_attesa" && state.direction === "inviata")
    return (
      <div className={`${box} flex flex-wrap items-center justify-between gap-3`}>
        <p className="flex items-center gap-2 text-sm font-medium text-amber-700"><Handshake size={18} /> {t("pendingSent")}</p>
        <button type="button" disabled={pending} onClick={() => run(() => endCollaboration(state.id), t("cancelled"))} className="text-xs font-medium text-slate-500 underline hover:text-slate-800">
          {t("cancelRequest")}
        </button>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </div>
    );

  if (state?.status === "in_attesa" && state.direction === "ricevuta")
    return (
      <div className={box}>
        <p className="flex items-center gap-2 text-sm font-semibold text-gr-primary"><Handshake size={18} /> {t("proposes", { name })}</p>
        <p className="mt-1 text-xs text-slate-500">{t("ifAccept")}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => run(() => respondCollaboration(state.id, true), t("acceptedMsg"))} className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{t("accept")}</button>
          <button type="button" disabled={pending} onClick={() => run(() => respondCollaboration(state.id, false), t("declinedMsg"))} className="rounded-full border border-gr-line px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-60">{t("decline")}</button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    );

  return (
    <div className={box}>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full bg-gr-accent-strong px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#a87820]">
          <Handshake size={18} /> {t("propose")}
        </button>
      ) : (
        <div>
          <label htmlFor="collab-msg" className="mb-1 block text-sm font-medium text-slate-700">{t("proposeTo", { name })}</label>
          <textarea
            id="collab-msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={600}
            placeholder={t("proposePh")}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
          <p className="mt-1 text-xs text-slate-500">{t("proposeNote", { name })}</p>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={pending} onClick={() => run(() => requestCollaboration(toUser, text), t("sentMsg"))} className="rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {pending ? t("sending") : t("sendProposal")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600">{t("cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
