import Link from "next/link";
import { ArrowRight, Route } from "lucide-react";
import RottaProgress from "@/components/RottaProgress";
import type { RottaSummary } from "@/lib/rotta";
import { getProTexts } from "@/lib/i18n/server";
import { ROTTA_TEXTS } from "@/lib/rotta.texts";

// Riquadro nella Home: a che punto è lo Sconto Rotta
export default async function RottaCard({ s }: { s: RottaSummary }) {
  const { t } = await getProTexts(ROTTA_TEXTS);
  return (
    <section className="rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-medium text-gr-primary">
            <Route size={20} className="text-gr-accent-strong" aria-hidden /> {t("cardTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <strong className="text-gr-primary">{s.verified}</strong> {t(s.verified === 1 ? "verifiedOne" : "verifiedMany")} {t("last12")}
            {s.discount > 0 ? <> · {t("reached")} <strong className="text-gr-primary">−{s.discount}%</strong></> : null}
            {s.next_at ? <> · {t("toGo", { n: s.next_at - s.verified, pct: s.next_discount ?? "" })}</> : <> · {t("maxReached")}</>}
          </p>
          {s.pending > 0 && (
            <p className="mt-1 text-sm font-medium text-amber-800">
              {t(s.pending === 1 ? "waitingOne" : "waitingMany", { n: s.pending })}
            </p>
          )}
        </div>
        <Link href="/dashboard/sconto" className="inline-flex items-center gap-1 rounded-full border border-gr-line bg-white px-4 py-1.5 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          {t("seeTrips")} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <div className="mt-4 px-3">
        <RottaProgress s={s} />
      </div>
    </section>
  );
}
