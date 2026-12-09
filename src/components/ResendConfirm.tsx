"use client";

import { useState, useTransition } from "react";
import { resendConfirmation } from "@/lib/actions/authMail";
import { useI18n } from "@/components/I18nProvider";

// «Non è arrivata? Rimanda l'email» (conferma della registrazione)
export default function ResendConfirm({ email }: { email: string }) {
  const { t } = useI18n();
  const [msg, setMsg] = useState<{ ok: boolean } | null>(null);
  const [pending, start] = useTransition();
  if (!email) return null;
  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setMsg(await resendConfirmation(email).catch(() => ({ ok: false })));
          })
        }
        className="text-sm font-medium text-gr-primary underline disabled:opacity-60"
      >
        {t("auth.resend")}
      </button>
      {msg && <p className={`mt-2 text-xs ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.ok ? t("auth.resendDone") : t("auth.resendFail")}</p>}
    </div>
  );
}
