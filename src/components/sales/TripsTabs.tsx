import Link from "next/link";
import { getProTexts } from "@/lib/i18n/server";
import { SALES_TEXTS } from "./sales.texts";

// Le viste dei viaggi: l'elenco completo, i preventivi per fase e i conti veloci (solo interni)
export default async function TripsTabs({ current }: { current: "trips" | "quotes" | "quick" }) {
  const { t } = await getProTexts(SALES_TEXTS);
  const tabs = [
    { key: "trips", href: "/dashboard/trips", label: t("tabTrips") },
    { key: "quotes", href: "/dashboard/preventivi", label: t("tabQuotes") },
    { key: "quick", href: "/dashboard/preventivi/rapidi", label: t("tabQuick") },
  ] as const;
  return (
    <nav aria-label={t("tabsLabel")} className="mb-6 flex gap-1 border-b border-gr-line">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={tab.key === current ? "page" : undefined}
          className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition ${tab.key === current ? "border-gr-accent text-gr-primary" : "border-transparent text-slate-500 hover:text-gr-primary"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
