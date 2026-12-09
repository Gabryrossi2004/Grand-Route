"use client";

import { useActionState } from "react";
import { Sparkles } from "lucide-react";
import DropzoneUpload from "@/components/DropzoneUpload";
import SubmitButton from "@/components/SubmitButton";
import type { ClientRequest } from "@/lib/clientRequestAi";
import { extractClientRequest } from "./actions";
import { useTexts } from "@/components/I18nProvider";
import { NEW_TRIP_TEXTS } from "@/components/newTrip.texts";

// Legge la mail del cliente (testo o foto) e propone i dati del viaggio:
// non crea nulla, l'agente rivede sempre il risultato nel form prima di
// confermare la creazione del viaggio.
export default function ClientRequestExtractor({
  onExtracted,
  onCancel,
}: {
  onExtracted: (data: ClientRequest) => void;
  onCancel: () => void;
}) {
  const t = useTexts(NEW_TRIP_TEXTS);
  const [state, dispatch, pending] = useActionState(
    async (_prev: { error: string | null }, formData: FormData) => {
      const result = await extractClientRequest(formData);
      if ("error" in result) return { error: result.error };
      onExtracted(result.data);
      return { error: null };
    },
    { error: null },
  );

  return (
    <form action={dispatch} className="flex flex-col gap-3">
      <div>
        <label htmlFor="text" className="mb-1 block text-sm font-medium text-slate-700">
          {t("emailText")}
        </label>
        <textarea
          id="text"
          name="text"
          rows={6}
          placeholder={t("emailTextPh")}
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent"
        />
      </div>
      <DropzoneUpload
        name="file"
        accept="image/*,.heic,.heif,application/pdf,.pdf,.docx,.xlsx,.csv,.txt,.md"
        label={t("emailUpload")}
        autoSubmit={false}
        multiple
        forAi
      />
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="mt-1 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-60"
        >
          {t("cancel")}
        </button>
        <SubmitButton
          pendingLabel={t("readingRequest")}
          className="flex items-center gap-1.5 rounded-md bg-gr-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          <Sparkles size={14} /> {t("letZefiroRead")}
        </SubmitButton>
      </div>
    </form>
  );
}
