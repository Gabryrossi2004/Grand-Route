"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { setOpsStatus } from "@/lib/actions/opsSheet";
import { useTexts } from "@/components/I18nProvider";
import { MAIL_TEXTS } from "./mail.texts";

// «È una conferma»: l'agenzia ha letto la risposta e segna i servizi ancora aperti
export default function ReconfirmConfirm({ rowIds }: { rowIds: string[] }) {
  const t = useTexts(MAIL_TEXTS);
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          start(async () => {
            setError("");
            const res = await setOpsStatus(rowIds, "riconfermato").catch(() => null);
            if (res?.ok) router.refresh();
            else setError(res?.error ?? t("error"));
          })
        }
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-green-600 bg-white px-3 text-sm font-medium text-green-700 hover:bg-green-50 disabled:opacity-60"
      >
        <Check size={15} aria-hidden /> {t("rcIsConfirmation")}
      </button>
      {error && <p role="alert" className="w-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
    </>
  );
}
