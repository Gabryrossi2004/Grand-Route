import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import InviteLink from "@/components/admin/InviteLink";
import { createSignupInvite, revokeSignupInvite, setSignupInviteOnly } from "@/lib/actions/admin";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";

type Invite = { id: string; code: string; email: string; note: string | null; created_at: string; expires_at: string; used_at: string | null; revoked_at: string | null; state: "valido" | "usato" | "scaduto" | "revocato" };

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";
const TONE = { valido: "bg-emerald-100 text-emerald-800", usato: "bg-slate-100 text-slate-600", scaduto: "bg-amber-100 text-amber-800", revocato: "bg-red-100 text-red-800" } as const;
const LABEL = { valido: "iStValid", usato: "iStUsed", scaduto: "iStExpired", revocato: "iStRevoked" } as const;

// Inviti alla registrazione: link personali per la fase di prova. Ognuno vale per una sola email e si usa una volta.
export default async function AdminInvites() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, locale } = await getProTexts(ADMIN_TEXTS);
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "");
  const [{ data: only, error: onlyError }, { data }] = await Promise.all([supabase.rpc("signup_invite_only"), supabase.rpc("admin_signup_invites")]);
  const invites = (data ?? []) as Invite[];
  const on = only === true;

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("iTitle")}</h1>
      <p className="mb-5 max-w-2xl text-base text-slate-600">
        {t("iIntroA")}<strong>{t("iIntroB")}</strong>{t("iIntroC")}<strong>{t("iIntroD")}</strong>{t("iIntroE")}
      </p>

      {onlyError ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0086" })}</p>
      ) : (
        <>
          <div className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${on ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
            <p className="mr-auto text-sm text-slate-800">
              {t("iSignup")} <strong>{on ? t("iInviteOnly") : t("iOpen")}</strong>.
              <span className="block text-xs text-slate-600">{t("iFree")}</span>
            </p>
            <form action={setSignupInviteOnly}>
              <input type="hidden" name="on" value={on ? "0" : "1"} />
              <button className="min-h-10 rounded-full border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">{on ? t("iOpenAll") : t("iMakeInvite")}</button>
            </form>
          </div>

          <form action={createSignupInvite} className="mb-8 grid gap-2 rounded-2xl border border-gr-line bg-white p-4 sm:grid-cols-[1.4fr_1fr_auto_auto]">
            <label className="text-xs font-medium text-slate-600">
              {t("iEmail")}
              <input name="email" type="email" required placeholder={t("iEmailPh")} className={`${input} mt-1 w-full`} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              {t("iNote")}
              <input name="note" maxLength={200} placeholder={t("iNotePh")} className={`${input} mt-1 w-full`} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              {t("iValid")}
              <select name="days" defaultValue="14" className={`${input} mt-1 w-full`}>
                {[3, 7, 14, 30].map((n) => (
                  <option key={n} value={n}>{t("iDays", { n })}</option>
                ))}
              </select>
            </label>
            <button className="self-end rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark">{t("iCreate")}</button>
          </form>

          <h2 className="mb-2 text-lg font-medium text-gr-primary">{t("iCreated")}</h2>
          {invites.length === 0 ? (
            <p className="text-slate-500">{t("iNone")}</p>
          ) : (
            <ul className="space-y-3">
              {invites.map((i) => (
                <li key={i.id} className="rounded-2xl border border-gr-line bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{i.email}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[i.state]}`}>{t(LABEL[i.state])}</span>
                    <span className="text-xs text-slate-500">
                      {t("iCreatedOn", { date: fmt(i.created_at) })} · {i.state === "usato" ? t("iUsedOn", { date: fmt(i.used_at) }) : t("iExpiresOn", { date: fmt(i.expires_at) })}
                    </span>
                  </div>
                  {i.note && <p className="mt-0.5 text-sm text-slate-600">{i.note}</p>}
                  {i.state === "valido" && (
                    <>
                      <InviteLink code={i.code} />
                      <form action={revokeSignupInvite} className="mt-2">
                        <input type="hidden" name="id" value={i.id} />
                        <button className="text-xs font-medium text-slate-500 underline">{t("iRevoke")}</button>
                      </form>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
