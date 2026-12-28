import Link from "next/link";
import NewQuickQuote from "@/components/sales/NewQuickQuote";
import TripsTabs from "@/components/sales/TripsTabs";
import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { localeFor } from "@/lib/i18n";
import { getProTexts } from "@/lib/i18n/server";
import { formatEuro } from "@/lib/price";
import { quoteTotals, readLines } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

const LATEST = 200;

export async function generateMetadata() {
  const { t } = await getProTexts(QUICK_TEXTS);
  return { title: t("title") };
}

// Preventivi rapidi: conti interni dell'agenzia, senza un viaggio e senza che il cliente li veda
export default async function QuickQuotesPage() {
  const [{ t, lang }, supabase, team] = await Promise.all([getProTexts(QUICK_TEXTS), createClient(), getTeamContext()]);
  const locale = localeFor(lang);
  const { data, error } = await supabase
    .from("quick_quotes")
    .select("id, title, client_name, lines, updated_at")
    .eq("owner_id", team?.companyId ?? "")
    .order("updated_at", { ascending: false })
    .limit(LATEST);
  const missing = error?.code === "PGRST205" || error?.code === "42P01";
  if (error) console.error("[preventivi rapidi]", error.code, error.message);
  const quotes = ((data as { id: string; title: string; client_name: string; lines: unknown; updated_at: string }[] | null) ?? []).map((q) => ({ ...q, totals: quoteTotals(readLines(q.lines)) }));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">{t("intro")}</p>
        </div>
        {!error && <NewQuickQuote />}
      </div>
      <TripsTabs current="quick" />
      {error ? (
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{t(missing ? "notReady" : "loadError")}</p>
      ) : quotes.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-gr-line bg-white/60 px-6 py-12 text-center text-sm text-slate-600">{t("empty")}</p>
      ) : (
        <>
          <ul className="divide-y divide-gr-line overflow-hidden rounded-2xl border border-gr-line bg-white">
            {quotes.map((q) => (
              <li key={q.id}>
                <Link href={`/dashboard/preventivi/rapidi/${q.id}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-3 transition hover:bg-gr-cream sm:px-5">
                  <span className="min-w-0 flex-1 basis-36">
                    <span className="block break-words font-medium text-gr-primary">{q.title || t("untitled")}</span>
                    <span className="block text-xs text-slate-500">
                      {q.client_name && <>{q.client_name} · </>}
                      {t("updated")}: {new Date(q.updated_at).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Rome" })}
                    </span>
                  </span>
                  <span className="ml-auto text-right text-sm tabular-nums">
                    <span className="block font-semibold text-gr-primary">{formatEuro(q.totals.gross, locale)}</span>
                    <span className={`block text-xs ${q.totals.commission < 0 ? "text-red-700" : "text-slate-600"}`}>
                      {t("commission")} {formatEuro(q.totals.commission, locale)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {quotes.length === LATEST && <p className="mt-3 text-xs text-slate-500">{t("latest", { n: LATEST })}</p>}
        </>
      )}
    </div>
  );
}
