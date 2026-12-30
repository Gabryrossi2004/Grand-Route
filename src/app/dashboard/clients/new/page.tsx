"use client";

import { useActionState } from "react";
import { createClientRecord } from "../actions";
import ClientSheetFields from "@/components/ClientSheetFields";
import { useTexts } from "@/components/I18nProvider";
import { CLIENTS_TEXTS } from "@/components/clients.texts";

export default function NewClientPage() {
  const t = useTexts(CLIENTS_TEXTS);
  const [state, formAction, pending] = useActionState(createClientRecord, undefined);

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="mb-6 text-3xl font-medium tracking-tight text-gr-primary">{t("newClient")}</h1>
      <form action={formAction} className="flex flex-col gap-4 rounded-xl border border-gr-line bg-white p-6">
        <ClientSheetFields />

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 w-fit rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? t("creating") : t("createClient")}
        </button>
      </form>
    </div>
  );
}
