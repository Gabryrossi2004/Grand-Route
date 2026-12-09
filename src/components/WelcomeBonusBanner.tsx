import Link from "next/link";
import { Gift } from "lucide-react";
import { WELCOME_PLAN, type WelcomeBonus } from "@/lib/welcomeBonus";
import { AI_PLANS } from "@/lib/aiPricing";

// Fascia sottile in Home durante i 30 giorni di Zefiro Plus in regalo
export default function WelcomeBonusBanner({ bonus }: { bonus: WelcomeBonus }) {
  const budget = AI_PLANS.find((p) => p.id === WELCOME_PLAN)?.dailyBudgetEur ?? 5;
  return (
    <Link
      href="/dashboard/settings"
      className="flex items-center gap-3 rounded-2xl border border-gr-accent bg-gradient-to-r from-[#fdf6e6] to-gr-cream px-4 py-3 text-sm text-gr-primary shadow-sm transition hover:shadow-md"
    >
      <Gift size={20} className="shrink-0 text-gr-accent-strong" aria-hidden />
      <span className="min-w-0">
        <strong>Zefiro Plus gratis per 30 giorni.</strong> Ne {bonus.daysLeft === 1 ? "resta" : "restano"} {bonus.daysLeft}. Hai {budget} euro di budget al giorno per itinerari, bozze di messaggi e traduzioni.
      </span>
    </Link>
  );
}
