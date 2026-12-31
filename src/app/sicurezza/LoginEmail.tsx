"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTexts } from "@/components/I18nProvider";
import { AUTH_TEXTS } from "@/components/auth.texts";
import Bold from "@/lib/i18n/Bold";

const looksLikeEmail = (s: string) => /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(s) && s.length <= 254;

// «Email di accesso»: il cambio lo fa Supabase, e vale solo dopo la conferma dai link mandati al nuovo indirizzo e a quello di adesso.
// stale = il cambio è appena stato confermato, ma la sessione di questo browser ha ancora l'indirizzo di prima.
export default function LoginEmail({ email, waiting, stale, isPro }: { email: string; waiting: string | null; stale: boolean; isPro: boolean }) {
  const t = useTexts(AUTH_TEXTS);
  const router = useRouter();
  const [pending, setPending] = useState(waiting);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (stale) void createClient().auth.refreshSession();
  }, [stale]);

  async function send(ev: React.FormEvent) {
    ev.preventDefault();
    const next = value.trim().toLowerCase();
    if (!looksLikeEmail(next)) return setError(t("e_invalid"));
    if (next === email.toLowerCase()) return setError(t("e_same"));
    setBusy(true);
    setError("");
    const { data, error: e } = await createClient().auth.updateUser({ email: next }, { emailRedirectTo: `${window.location.origin}/sicurezza/email` });
    setBusy(false);
    if (e) {
      const why = `${e.code ?? ""} ${e.message}`;
      return setError(t(/email_exists|already been registered/i.test(why) ? "e_taken" : /rate|security purposes|too many/i.test(why) ? "e_rate" : /invalid|validate/i.test(why) ? "e_invalid" : "e_failed"));
    }
    // se Supabase non chiede conferme il cambio è già fatto: si rilegge la pagina
    if (data.user.new_email) setPending(data.user.new_email);
    else router.refresh();
    setOpen(false);
    setValue("");
  }

  return (
    <>
      <p className="flex items-center gap-3 rounded-xl bg-gr-cream px-4 py-3 text-sm text-gr-muted-2">
        <Mail size={20} className="shrink-0 text-gr-primary" aria-hidden />
        <span className="min-w-0">
          {t("e_now")} <strong className="break-all text-gr-primary">{email}</strong>
        </span>
      </p>
      <p className="mt-2 text-[13px] leading-relaxed text-slate-600">{t(isPro ? "e_introPro" : "e_intro")}</p>

      {pending && (
        <p className="mt-3 break-words rounded-xl bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-950" role="status">
          <Bold text={t("e_pending", { email: pending })} />
        </p>
      )}

      {open ? (
        <form onSubmit={send} noValidate className="mt-4">
          <label htmlFor="nuova-email" className="mb-1 block text-sm font-medium text-slate-700">
            {t("e_new")}
          </label>
          <input
            id="nuova-email"
            type="email"
            autoComplete="email"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
          {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60">
              {busy && <Loader2 size={15} className="animate-spin" aria-hidden />} {t("e_send")}
            </button>
            <button type="button" disabled={busy} onClick={() => { setOpen(false); setError(""); }} className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-gr-cream">
              {t("cancel")}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="mt-4 rounded-full border border-gr-line bg-white px-5 py-2 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream">
          {t(pending ? "e_other" : "e_change")}
        </button>
      )}
    </>
  );
}
