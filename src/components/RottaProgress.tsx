import { TIERS, type RottaSummary } from "@/lib/rotta";
import { getProTexts } from "@/lib/i18n/server";
import { ROTTA_TEXTS } from "@/lib/rotta.texts";

// Barra con i tre traguardi (5 · 15 · 40 viaggi verificati) e lo sconto raggiunto
export default async function RottaProgress({ s }: { s: RottaSummary }) {
  const { t } = await getProTexts(ROTTA_TEXTS);
  const max = TIERS[TIERS.length - 1].at;
  const pct = Math.min(100, (s.verified / max) * 100);
  return (
    <div className="px-5">
      <div className="relative h-3 rounded-full bg-gr-line" role="progressbar" aria-valuenow={s.verified} aria-valuemin={0} aria-valuemax={max}>
        <div className="h-full rounded-full bg-gradient-to-r from-gr-primary to-gr-primary-soft" style={{ width: `${pct}%` }} />
        {TIERS.map((tier) => (
          <span
            key={tier.at}
            aria-hidden
            className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${s.verified >= tier.at ? "border-gr-primary bg-gr-accent" : "border-[#cbbfa6] bg-white"}`}
            style={{ left: `${(tier.at / max) * 100}%` }}
          />
        ))}
      </div>
      <div className="relative mt-2 h-8 text-xs text-slate-600">
        {TIERS.map((tier) => (
          <span key={tier.at} className="absolute -translate-x-1/2 whitespace-nowrap text-center leading-tight" style={{ left: `${(tier.at / max) * 100}%` }}>
            <strong className="block text-gr-primary">−{tier.pct}%</strong>
            {t("tierTrips", { n: tier.at })}
          </span>
        ))}
      </div>
    </div>
  );
}
