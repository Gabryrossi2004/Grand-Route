import Link from "next/link";
import { ArrowLeft, Gift, Users } from "lucide-react";
import InviteShare from "@/components/InviteShare";
import { MAX_BANKED_MONTHS, REWARD_MONTHS, REWARD_PCT, STATE_TONE, type ReferralOverview } from "@/lib/referral";
import { getProTexts } from "@/lib/i18n/server";
import { INVITE_TEXTS } from "./InviteView.texts";


// Pagina «Invita un collega» (agenzie e fornitori)
export default async function InviteView({ data, link, backHref }: { data: ReferralOverview | null; link: string; backHref: string }) {
  const { t, locale } = await getProTexts(INVITE_TEXTS);
  const day = (iso: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const reward = { pct: REWARD_PCT, months: REWARD_MONTHS };
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link href={backHref} className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={15} aria-hidden /> {t("back")}
        </Link>
        <p className="eyebrow mt-3">{t("eyebrow")}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {t("introA")}<strong>{t("introB", reward)}</strong>{t("introC")}
        </p>
      </div>

      {!data ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("needsMigration")}
        </p>
      ) : (
        <>
          {data.invited_by && (
            <section className="flex items-start gap-3 rounded-2xl border border-gr-accent bg-[#fdf6e6] p-4 text-sm text-gr-primary">
              <Gift size={20} className="mt-0.5 shrink-0 text-gr-accent-strong" aria-hidden />
              <p>
                <strong>{t("invitedBy", { name: data.invited_by.name })}</strong>{" "}
                {data.invited_by.state === "attivo"
                  ? t("invitedActive", reward)
                  : data.invited_by.state === "non_valido"
                    ? t("invitedInvalid")
                    : t("invitedPending", reward)}
              </p>
            </section>
          )}

          <section className="rounded-2xl border border-gr-line bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold text-gr-primary">{t("yourLink")}</h2>
            <InviteShare link={link} />
          </section>

          <section className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-gr-line bg-white p-4">
              <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-gr-primary">{data.invitees.length}</p>
              <p className="text-xs text-slate-500">{t("invited")}</p>
            </div>
            <div className="rounded-2xl border border-gr-line bg-white p-4">
              <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-emerald-700">{data.active}</p>
              <p className="text-xs text-slate-500">{t("active")}</p>
            </div>
            <div className="rounded-2xl border border-gr-line bg-white p-4">
              <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-gr-primary">{data.banked_months}</p>
              <p className="text-xs text-slate-500">{t("banked", reward)}</p>
            </div>
          </section>

          <section>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-gr-primary"><Users size={18} className="text-gr-accent-strong" aria-hidden /> {t("whoInvited")}</h2>
            {data.invitees.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gr-line bg-white/70 p-4 text-sm text-slate-500">{t("noInvites")}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.invitees.map((i, n) => (
                  <li key={n} className="rounded-xl border border-gr-line bg-white p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="min-w-0 truncate font-medium text-gr-primary">{i.name}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATE_TONE[i.state]}`}>{t(`st_${i.state}` as const)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{t("registeredOn", { date: day(i.since) })} — {t(`st_${i.state}_hint` as const)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-gr-line bg-gr-cream/60 p-5 text-sm text-slate-700">
            <h2 className="text-base font-semibold text-gr-primary">{t("howTitle")}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{t("how1")}</li>
              <li>{t("how2a")}<strong>{t("how2b")}</strong>{t("how2c")}</li>
              <li>{t("how3", { ...reward, max: MAX_BANKED_MONTHS })}</li>
              <li>{t("how4")}</li>
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
