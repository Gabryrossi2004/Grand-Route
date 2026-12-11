import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, BadgeCheck, ClipboardList, UserX, Flag, Sparkles, Users, MessageCircleQuestion, MailPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { BUSINESS_KINDS } from "@/lib/network/kinds";
import { createDemoData, removeDemoData, setMfaRequiredPro } from "@/lib/actions/admin";
import { getProTexts } from "@/lib/i18n/server";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { ADMIN_TEXTS } from "./admin.texts";

type Overview = Record<string, number>;
type GuardStatus = { pre_request: boolean; pros_required: boolean; tables: number; tables_missing: number; storage: boolean };

function Card({ href, icon, title, text, badge }: { href: string; icon: React.ReactNode; title: string; text: string; badge?: number }) {
  return (
    <Link href={href} className="flex items-start gap-3 rounded-2xl border border-gr-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gr-primary text-white">{icon}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-base font-semibold text-slate-900">
          {title}
          {!!badge && <span className="rounded-full bg-[#c0392b] px-2 py-0.5 text-xs font-semibold text-white">{badge}</span>}
        </span>
        <span className="block text-sm text-slate-600">{text}</span>
      </span>
    </Link>
  );
}

// Amministrazione: panoramica e porta d'ingresso per verificare, moderare e sospendere. Solo per gli amministratori.
export default async function AdminHome() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang } = await getProTexts(ADMIN_TEXTS);
  const [{ data }, { data: demoData, error: demoError }, { count: pending }, { count: helpWaiting }, { count: deletions }, { data: guardData }] = await Promise.all([
    supabase.rpc("admin_overview"),
    supabase.rpc("admin_demo_count"),
    supabase.from("network_profiles").select("user_id", { count: "exact", head: true }).eq("status", "in_verifica"),
    supabase.from("help_questions").select("id", { count: "exact", head: true }).eq("status", "in_attesa"),
    supabase.from("account_deletion_requests").select("user_id", { count: "exact", head: true }).eq("status", "in_attesa"),
    supabase.rpc("mfa_guard_status"),
  ]);
  // regola del database sul secondo passaggio (migrazione 0097); senza la migrazione: null
  const guard = (guardData ?? null) as GuardStatus | null;
  const siteRequires = process.env.MFA_REQUIRED_PRO === "1";
  const ov = (data ?? null) as Overview | null;
  const demo = typeof demoData === "number" ? demoData : 0;

  return (
    <div>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("title")}</h1>
      <p className="mb-6 text-base text-slate-600">{t("intro")}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <Card href="/dashboard/admin/domande" icon={<MessageCircleQuestion size={20} />} title={t("cQuestions")} text={t("cQuestionsT", { name: ASSISTANT_NAME })} badge={helpWaiting ?? 0} />
        <Card href="/dashboard/admin/rete" icon={<BadgeCheck size={20} />} title={t("cNetwork")} text={t("cNetworkT")} badge={pending ?? 0} />
        <Card href="/dashboard/admin/inviti" icon={<MailPlus size={20} />} title={t("cInvites")} text={t("cInvitesT")} />
        <Card href="/dashboard/admin/attivita" icon={<Activity size={20} />} title={t("cActivity")} text={t("cActivityT")} />
        <Card href="/dashboard/admin/utenti" icon={<Users size={20} />} title={t("cUsers")} text={t("cUsersT")} />
        <Card href="/dashboard/admin/eliminazioni" icon={<UserX size={20} />} title={t("cDeletions")} text={t("cDeletionsT")} badge={deletions ?? 0} />
        <Card href="/dashboard/admin/registro" icon={<ClipboardList size={20} />} title={t("cLog")} text={t("cLogT")} />
        <Card href="/dashboard/admin/segnalazioni" icon={<Flag size={20} />} title={t("cReports")} text={t("cReportsT")} badge={ov?.segnalazioni_aperte ?? 0} />
        <Card href="/dashboard/admin/ai-rules" icon={<Sparkles size={20} />} title={t("cRules", { name: ASSISTANT_NAME })} text={t("cRulesT")} />
      </div>

      <section className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5" aria-labelledby="prelancio">
        <h2 id="prelancio" className="text-lg font-medium text-amber-950">{t("prelaunch")}</h2>
        <p className="mt-1 text-sm text-amber-950/80">
          <strong>{t("mfaStep")}</strong> {t("mfaToday")}{" "}
          <strong>{process.env.MFA_REQUIRED_PRO === "1" ? t("mfaOn") : t("mfaOff")}</strong>.
        </p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-amber-950">
          <li>{t("pre1")}</li>
          <li>
            <strong>{t("pre2a")}</strong>
            {t("pre2b")}
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              {!guard ? (
                <li>{t("dbMissing")}</li>
              ) : (
                <>
                  <li>{t("dbInstalled", { n: guard.tables - guard.tables_missing })}</li>
                  <li className={guard.pre_request ? "" : "font-semibold text-[#b0413e]"}>{guard.pre_request ? t("dbApiOk") : t("dbApiMissing")}</li>
                  {guard.tables_missing > 0 && <li className="font-semibold text-[#b0413e]">{t("dbTablesMissing", { n: guard.tables_missing })}</li>}
                  <li>
                    {guard.pros_required ? t("dbProsOn") : t("dbProsOff")}{" "}
                    {siteRequires || guard.pros_required ? (
                      <form action={setMfaRequiredPro} className="mt-1 inline-block">
                        <input type="hidden" name="on" value={guard.pros_required ? "0" : "1"} />
                        <button className="rounded-full bg-gr-primary px-3 py-1 text-xs font-semibold text-white">
                          {guard.pros_required ? t("dbProsTurnOff") : t("dbProsTurnOn")}
                        </button>
                      </form>
                    ) : (
                      <span className="text-amber-950/80">{t("dbProsWaitVercel")}</span>
                    )}
                  </li>
                  {siteRequires && !guard.pros_required && <li className="font-semibold text-[#b0413e]">{t("dbProsMismatch")}</li>}
                </>
              )}
            </ul>
          </li>
          <li>{t("pre3", { var: "MFA_REQUIRED_PRO", val: "1" })}</li>
          <li>{t("pre4")}</li>
        </ol>
      </section>

      <h2 className="mb-3 mt-10 text-xl font-medium text-gr-primary">{t("whoIsHere")}</h2>
      {!ov ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0062" })}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUSINESS_KINDS.map((k) => (
              <div key={k} className="rounded-xl border border-gr-line bg-white p-4">
                <p className="text-2xl font-semibold text-gr-primary">{ov[k] ?? 0}</p>
                <p className="text-xs text-slate-600">{kindLabelIn(k, lang)}</p>
              </div>
            ))}
            <div className="rounded-xl border border-gr-line bg-white p-4">
              <p className="text-2xl font-semibold text-gr-primary">{ov.clienti ?? 0}</p>
              <p className="text-xs text-slate-600">{t("ovClients")}</p>
            </div>
            <div className="rounded-xl border border-gr-line bg-white p-4">
              <p className="text-2xl font-semibold text-gr-primary">{ov.viaggiatori ?? 0}</p>
              <p className="text-xs text-slate-600">{t("ovTravellers")}</p>
            </div>
            <div className="rounded-xl border border-gr-line bg-white p-4">
              <p className="text-2xl font-semibold text-gr-primary">{ov.nuovi_7_giorni ?? 0}</p>
              <p className="text-xs text-slate-600">{t("ovNew7")}</p>
            </div>
            <div className="rounded-xl border border-gr-line bg-white p-4">
              <p className="text-2xl font-semibold text-[#b0413e]">{ov.sospesi ?? 0}</p>
              <p className="text-xs text-slate-600">{t("ovSuspended")}</p>
            </div>
          </div>
        </>
      )}

      <h2 className="mb-2 mt-10 text-xl font-medium text-gr-primary">{t("demoTitle")}</h2>
      <p className="mb-3 text-sm text-slate-600">
        {t("demoIntro")}
      </p>
      {demoError ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0063" })}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gr-line bg-white p-4">
          <p className="mr-auto text-sm text-slate-700">
            {demo > 0 ? <strong className="text-[#b0413e]">{t("demoActive", { n: demo })}</strong> : t("demoNone")}
          </p>
          <form action={createDemoData}>
            <button className="rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white">{demo > 0 ? t("demoRecreate") : t("demoCreate")}</button>
          </form>
          {demo > 0 && (
            <form action={removeDemoData}>
              <button className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white">{t("demoRemove")}</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
