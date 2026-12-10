import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { kindLabelIn } from "@/lib/network/kinds.texts";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";

type Summary = {
  inviti_totali: number; inviti_usati: number; inviti_in_attesa: number; inviti_scaduti: number; inviti_revocati: number;
  professionisti: number; mai_entrati: number; attivi_7_giorni: number; ordini_7_giorni: number; ordini_totali: number;
  messaggi_7_giorni: number; con_2fa: number;
};
type Usage = {
  id: string; email: string; name: string; kind: string; created_at: string; last_sign_in_at: string | null; last_activity: string | null;
  suspended: boolean; mfa_on: boolean; partners: number; orders_sold: number; orders_bought: number; messages: number;
  documents: number; doc_bytes: number; trips: number; clients: number;
};

const daysAgo = (d: string | null) => (d ? Math.floor((Date.now() - new Date(d).getTime()) / 86400000) : null);

function Stat({ n, label, tone }: { n: number | string; label: string; tone?: "warn" }) {
  return (
    <div className="rounded-xl border border-gr-line bg-white p-4">
      <p className={`text-2xl font-semibold ${tone === "warn" ? "text-[#b0413e]" : "text-gr-primary"}`}>{n}</p>
      <p className="text-xs text-slate-600">{label}</p>
    </div>
  );
}

// Prova in corso: chi è entrato, chi no, quanto si usa il sito. Solo per gli amministratori.
export default async function AdminActivity() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang, locale } = await getProTexts(ADMIN_TEXTS);
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : t("never"));
  const mb = (b: number) => (b <= 0 ? "0" : b < 1024 * 1024 ? t("aLess1") : `${(b / 1024 / 1024).toLocaleString(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`);
  const [{ data: sum, error: e1 }, { data: usage, error: e2 }] = await Promise.all([supabase.rpc("admin_trial_summary"), supabase.rpc("admin_usage")]);
  const s = (sum ?? null) as Summary | null;
  const rows = (usage ?? []) as Usage[];
  const missing = !!(e1 || e2);

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("aTitle")}</h1>
      <p className="mb-6 text-base text-slate-600">{t("aIntro")}</p>

      {missing || !s ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0089" })}</p>
      ) : (
        <>
          <h2 className="mb-2 text-lg font-medium text-gr-primary">{t("aInvites")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat n={s.inviti_usati} label={t("aUsed")} />
            <Stat n={s.inviti_in_attesa} label={t("aWaiting")} />
            <Stat n={s.inviti_scaduti} label={t("aExpired")} tone={s.inviti_scaduti > 0 ? "warn" : undefined} />
            <Stat n={s.inviti_revocati} label={t("aRevoked")} />
          </div>

          <h2 className="mb-2 mt-8 text-lg font-medium text-gr-primary">{t("aHow")}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat n={s.professionisti} label={t("aPros")} />
            <Stat n={s.attivi_7_giorni} label={t("aActive7")} />
            <Stat n={s.mai_entrati} label={t("aNever")} tone={s.mai_entrati > 0 ? "warn" : undefined} />
            <Stat n={s.con_2fa} label={t("aMfa")} />
            <Stat n={s.ordini_7_giorni} label={t("aOrders7")} />
            <Stat n={s.ordini_totali} label={t("aOrdersAll")} />
            <Stat n={s.messaggi_7_giorni} label={t("aMsgs7")} />
          </div>

          <h2 className="mb-1 mt-8 text-lg font-medium text-gr-primary">{t("aPerAccount")}</h2>
          <p className="mb-3 text-sm text-slate-600">
            {t("aPerAccountT")}
          </p>
          <div className="grid gap-3">
            {rows.map((u) => {
              const quiet = daysAgo(u.last_activity);
              return (
                <article key={u.id} className={`rounded-2xl border bg-white p-4 shadow-sm ${u.suspended ? "border-[#b0413e]/50" : "border-gr-line"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-gr-primary">
                        {u.name}
                        {u.suspended && <span className="ml-2 rounded-full bg-[#b0413e] px-2 py-0.5 text-xs font-medium text-white">{t("aSuspended")}</span>}
                        {u.mfa_on && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">{t("aTwoStep")}</span>}
                      </p>
                      <p className="truncate text-sm text-slate-600">{u.email} · {kindLabelIn(u.kind, lang)}</p>
                    </div>
                    <p className="text-right text-xs text-slate-500">
                      {t("aJoined", { date: fmt(u.created_at) })}
                      <br />
                      {u.last_sign_in_at ? t("aLastSignIn", { date: fmt(u.last_sign_in_at) }) : <strong className="text-[#b0413e]">{t("aNeverIn")}</strong>}
                      {quiet !== null && quiet >= 7 && <><br /><span className="text-[#b0413e]">{t("aQuiet", { n: quiet })}</span></>}
                    </p>
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                    {[
                      [t("aPartners"), u.partners],
                      [t("aSold"), u.orders_sold],
                      [t("aBought"), u.orders_bought],
                      [t("aMessages"), u.messages],
                      [t("aDocuments"), u.documents],
                      [t("aTrips"), u.trips],
                    ].map(([l, n]) => (
                      <div key={String(l)} className="rounded-lg bg-gr-paper px-2 py-1.5">
                        <dd className="text-lg font-semibold text-gr-primary">{n}</dd>
                        <dt className="text-[11px] text-slate-600">{l}</dt>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-2 text-xs text-slate-500">
                    {t("aClientsSpace", { n: u.clients, size: mb(u.doc_bytes) })}
                  </p>
                </article>
              );
            })}
            {rows.length === 0 && <p className="text-slate-500">{t("aNoPros")}</p>}
          </div>
        </>
      )}
    </div>
  );
}
