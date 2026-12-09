import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Users, XCircle } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import RottaProgress from "@/components/RottaProgress";
import ReminderButton from "@/components/ReminderButton";
import type { RottaRow, RottaSummary } from "@/lib/rotta";
import { getTeamContext } from "@/lib/team";
import { getProTexts } from "@/lib/i18n/server";
import { ROTTA_TEXTS } from "@/lib/rotta.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(ROTTA_TEXTS);
  return { title: t("metaTitle") };
}


export default async function RottaPage() {
  const user = await getCachedUser();
  if (!user) redirect("/professionisti?next=/dashboard/sconto");
  const supabase = await createClient();
  const { t, locale } = await getProTexts(ROTTA_TEXTS);
  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  const [{ data: summary, error }, { data: list }, team] = await Promise.all([
    supabase.rpc("rotta_summary"),
    supabase.rpc("rotta_trip_list"),
    getTeamContext(),
  ]);
  const s = (summary as RottaSummary | null) ?? null;
  const rows = (list as RottaRow[] | null) ?? [];

  const verified = rows.filter((r) => r.counted);
  const pending = rows.filter((r) => r.state === "in_attesa");
  const others = rows.filter((r) => !r.counted && r.state !== "in_attesa");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={15} aria-hidden /> {t("back")}
        </Link>
        <p className="eyebrow mt-3">{t("eyebrow")}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{t("title")}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {t("intro")}
        </p>
      </div>

      {/* L'invito dei colleghi (codice personale) resta di chi ha aperto l'account */}
      {!team?.isMember && (
        <Link
          href="/dashboard/invita"
          className="flex items-center gap-3 rounded-2xl border border-gr-line bg-white px-4 py-3 text-sm text-gr-primary shadow-sm transition hover:bg-gr-cream"
        >
          <Users size={20} className="shrink-0 text-gr-accent-strong" aria-hidden />
          <span className="flex-1"><strong>{t("inviteStrong")}</strong> {t("inviteText")}</span>
          <ArrowRight size={16} className="shrink-0" aria-hidden />
        </Link>
      )}

      {!s || error ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("needsMigration")}
        </p>
      ) : (
        <>
          <section className="rounded-2xl border border-gr-line bg-white p-5 shadow-sm">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-gr-primary">{s.verified}</p>
                <p className="text-xs text-slate-500">{t("statVerified")}</p>
              </div>
              <div>
                <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-gr-primary">−{s.discount}%</p>
                <p className="text-xs text-slate-500">{t("statDiscount")}</p>
              </div>
              <div>
                <p className="font-[family-name:var(--font-display)] text-3xl font-medium text-amber-700">{s.pending}</p>
                <p className="text-xs text-slate-500">{t("statPending")}</p>
              </div>
            </div>
            <div className="mt-5 px-3">
              <RottaProgress s={s} />
            </div>
            <p className="mt-2 text-center text-sm text-slate-600">
              {s.next_at
                ? t(s.next_at - s.verified === 1 ? "nextOne" : "nextMany", { n: s.next_at - s.verified, pct: s.next_discount ?? "" })
                : t("maxReachedLong")}
            </p>
          </section>

          <section className="rounded-2xl border border-gr-line bg-gr-cream/60 p-5 text-sm text-slate-700">
            <h2 className="text-base font-semibold text-gr-primary">{t("whenTitle")}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{t("when1a")}<strong>{t("when1b")}</strong>{t("when1c")}</li>
              <li>{t("when2a")}<strong>{t("when2b")}</strong>{t("when2c")}</li>
              <li>{t("when3a")}<strong>{t("when3b")}</strong>{t("when3c")}</li>
              <li>{t("when4")}</li>
            </ul>
          </section>

          {pending.length > 0 && (
            <section>
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-gr-primary"><Clock size={18} className="text-amber-700" aria-hidden /> {t("pendingTitle")}</h2>
              <ul className="flex flex-col gap-2">
                {pending.map((r) => (
                  <li key={r.trip_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gr-line bg-white p-3.5">
                    <div className="min-w-0">
                      <Link href={`/dashboard/trips/${r.trip_id}`} className="block truncate font-medium text-gr-primary hover:underline">{r.title}</Link>
                      <p className="text-xs text-slate-500">{r.client_name} · {t("returned", { date: day(r.end_day) })}</p>
                    </div>
                    <ReminderButton tripId={r.trip_id} sentAt={r.reminder_sent_at} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-gr-primary"><CheckCircle2 size={18} className="text-emerald-600" aria-hidden /> {t("verifiedTitle")}</h2>
            {verified.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gr-line bg-white/70 p-4 text-sm text-slate-500">{t("noneVerified")}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {verified.map((r) => (
                  <li key={r.trip_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gr-line bg-white p-3.5">
                    <div className="min-w-0">
                      <Link href={`/dashboard/trips/${r.trip_id}`} className="block truncate font-medium text-gr-primary hover:underline">{r.title}</Link>
                      <p className="text-xs text-slate-500">{r.client_name} · {t("returned", { date: day(r.end_day) })}</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                      {t(r.confirmed_by === "fornitore" ? "confirmedBySupplier" : "confirmedByClient")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {others.length > 0 && (
            <section>
              <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold text-gr-primary"><XCircle size={18} className="text-slate-400" aria-hidden /> {t("notCountingTitle")}</h2>
              <ul className="flex flex-col gap-2">
                {others.map((r) => (
                  <li key={r.trip_id} className="rounded-xl border border-gr-line bg-white/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link href={`/dashboard/trips/${r.trip_id}`} className="min-w-0 truncate font-medium text-gr-primary hover:underline">{r.title}</Link>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{t(`st_${r.state}` as const)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{r.client_name} · {t("returned", { date: day(r.end_day) })} — {t(`st_${r.state}_why` as const)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
