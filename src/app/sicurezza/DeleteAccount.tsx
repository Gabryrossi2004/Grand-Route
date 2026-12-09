"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { cancelMyAccountDeletion, deleteMyAccount, type DeletionState } from "@/lib/actions/account";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import Bold from "@/lib/i18n/Bold";

// «Elimina l'account»: subito per clienti e viaggiatori, su richiesta per i professionisti (ordini e fatture si conservano)
export default function DeleteAccount({ initial, exitUrl }: { initial: DeletionState; exitUrl: string }) {
  const t = useTexts(AUTH_TEXTS);
  const { locale } = useI18n();
  const word = t("d_confirmWord");
  const [state, setState] = useState(initial);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"eliminato" | null>(null);
  const [pending, start] = useTransition();

  if (!state) return null;
  if (done === "eliminato")
    return (
      <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
        {t("d_deleted")}{" "}
        <a href={exitUrl} className="font-semibold underline">{t("d_home")}</a>
      </div>
    );

  const subito = state.mode === "subito";

  if (state.pending)
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <p>
          <strong>{t("d_requested")}</strong>
          {state.requested_at ? t("d_on", { date: new Date(state.requested_at).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) }) : ""}
          {t("d_within")}
        </p>
        {error && <p className="mt-2 text-red-700">{error}</p>}
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await cancelMyAccountDeletion();
              if (r.ok) setState({ ...state, pending: false, requested_at: null });
              else setError(r.error);
            })
          }
          className="mt-3 rounded-full border border-amber-400 bg-white px-4 py-2 text-sm font-semibold text-amber-950 disabled:opacity-60"
        >
          {t("d_cancelRequest")}
        </button>
      </div>
    );

  return (
    <div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-[#b0413e]/40 px-4 py-2 text-sm font-semibold text-[#b0413e] hover:bg-red-50">
          <Trash2 size={15} aria-hidden /> {t("d_deleteMine")}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#b0413e]/30 bg-red-50/40 p-4 text-sm text-slate-700">
          {subito ? (
            <p>
              <Bold text={t("d_now")} />
            </p>
          ) : (
            <p>
              <Bold text={t("d_request")} />
            </p>
          )}
          <label className="block">
            <span className="mb-1 block font-medium">{t("d_why")}</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium"><Bold text={t("d_typeToConfirm", { word })} /></span>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoCapitalize="characters" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
          </label>
          {error && <p className="text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || confirm.trim().toUpperCase() !== word}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const r = await deleteMyAccount(confirm, reason);
                  if (!r.ok) setError(r.error);
                  else if (r.outcome === "eliminato") setDone("eliminato");
                  else setState({ ...state, pending: true, requested_at: new Date().toISOString() });
                })
              }
              className="inline-flex items-center gap-2 rounded-full bg-[#b0413e] px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {pending && <Loader2 size={15} className="animate-spin" aria-hidden />} {subito ? t("d_deleteNow") : t("d_send")}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 font-medium text-slate-600 hover:bg-white">{t("cancel")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
