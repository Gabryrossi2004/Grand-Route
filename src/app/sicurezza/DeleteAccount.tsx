"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { cancelMyAccountDeletion, deleteMyAccount, type DeletionState } from "@/lib/actions/account";

// «Elimina l'account»: subito per clienti e viaggiatori, su richiesta per i professionisti (ordini e fatture si conservano)
export default function DeleteAccount({ initial, exitUrl }: { initial: DeletionState; exitUrl: string }) {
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
        Il tuo account è stato eliminato, insieme ai tuoi dati. Grazie di aver usato Grand Route.{" "}
        <a href={exitUrl} className="font-semibold underline">Torna alla pagina iniziale</a>
      </div>
    );

  const subito = state.mode === "subito";

  if (state.pending)
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <p>
          <strong>Hai chiesto di eliminare l&apos;account</strong>
          {state.requested_at ? ` il ${new Date(state.requested_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}` : ""}. Lo chiudiamo entro 30 giorni e ti scriviamo quando è fatto.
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
          Annulla la richiesta
        </button>
      </div>
    );

  return (
    <div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-[#b0413e]/40 px-4 py-2 text-sm font-semibold text-[#b0413e] hover:bg-red-50">
          <Trash2 size={15} aria-hidden /> Elimina il mio account
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#b0413e]/30 bg-red-50/40 p-4 text-sm text-slate-700">
          {subito ? (
            <p>
              Si cancellano <strong>subito e per sempre</strong> il tuo accesso, i tuoi viaggi organizzati da te, il diario, le foto, i documenti che hai caricato e i tuoi messaggi. La tua agenzia conserva i dati del viaggio che ha organizzato per te.
            </p>
          ) : (
            <p>
              Ci arriva la tua richiesta e chiudiamo l&apos;account <strong>entro 30 giorni</strong>: cancelliamo clienti, viaggi, fornitori, documenti e dati personali. Ordini e fatture con i tuoi partner restano a loro, come chiede la legge, con il nome «Account eliminato». Fino ad allora puoi annullare.
            </p>
          )}
          <label className="block">
            <span className="mb-1 block font-medium">Perché te ne vai? (facoltativo)</span>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
          </label>
          <label className="block">
            <span className="mb-1 block font-medium">Per confermare scrivi <strong>ELIMINA</strong></span>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoCapitalize="characters" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
          </label>
          {error && <p className="text-red-700">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pending || confirm.trim().toUpperCase() !== "ELIMINA"}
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
              {pending && <Loader2 size={15} className="animate-spin" aria-hidden />} {subito ? "Elimina definitivamente" : "Invia la richiesta"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-full px-4 py-2 font-medium text-slate-600 hover:bg-white">Annulla</button>
          </div>
        </div>
      )}
    </div>
  );
}
