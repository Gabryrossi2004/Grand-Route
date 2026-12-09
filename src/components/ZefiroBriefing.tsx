import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, Plane, Receipt } from "lucide-react";
import Zefiro from "@/components/Zefiro";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { greetingFor, type BriefingItem, type BriefingLang } from "@/lib/agencyBriefing";
import { makeT } from "@/lib/i18n/texts";
import { BRIEFING_TEXTS } from "./ZefiroBriefing.texts";

const TONES = {
  alert: { icon: AlertTriangle, className: "text-red-600", bg: "bg-red-50" },
  warn: { icon: AlertTriangle, className: "text-amber-600", bg: "bg-amber-50" },
  info: { icon: Info, className: "text-gr-primary", bg: "bg-[#eef2f8]" },
} as const;

const MAX_PER_COLUMN = 8;
type BT = ReturnType<typeof makeT<typeof BRIEFING_TEXTS>>;

function Column({ title, icon, items, empty, t }: { title: string; icon: React.ReactNode; items: BriefingItem[]; empty: string; t: BT }) {
  const urgent = items.filter((i) => i.tone === "alert").length;
  return (
    <div className="min-w-0">
      <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gr-primary">
        {icon} {title}
        {items.length > 0 && (
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold normal-case tracking-normal ${urgent ? "bg-red-100 text-red-700" : "bg-gr-primary/10 text-gr-primary"}`}>
            {urgent ? `${t("urgent", { n: urgent })} · ` : ""}{items.length}
          </span>
        )}
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-50/60 px-3 py-2 text-sm text-slate-600">
          <CheckCircle2 size={16} className="shrink-0 text-green-600" />
          {empty}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {items.slice(0, MAX_PER_COLUMN).map((item) => {
            const tone = TONES[item.tone];
            const Icon = tone.icon;
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className={`flex items-start gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-800 transition hover:brightness-95 ${tone.bg}`}
                >
                  <Icon size={16} className={`mt-0.5 shrink-0 ${tone.className}`} />
                  <span>{item.text}</span>
                </Link>
              </li>
            );
          })}
          {items.length > MAX_PER_COLUMN && (
            <li className="px-3 text-xs text-slate-500">{t("more", { n: items.length - MAX_PER_COLUMN })}</li>
          )}
        </ul>
      )}
    </div>
  );
}

// Il briefing di Zefiro in Home: cosa merita attenzione oggi, diviso tra Viaggi e Contabilità.
export default function ZefiroBriefing({
  items,
  hour,
  view,
  lang = "it",
}: {
  items: BriefingItem[];
  hour: number;
  view?: "miei" | "tutti";
  lang?: BriefingLang;
}) {
  const t = makeT(BRIEFING_TEXTS, lang);
  const sorted = [...items].sort((a, b) => b.score - a.score);
  const trips = sorted.filter((i) => (i.area ?? "viaggi") === "viaggi");
  const money = sorted.filter((i) => i.area === "contabilita");
  return (
    <section data-tour="briefing" className="rounded-2xl border border-gr-line bg-gradient-to-b from-white to-gr-paper p-5 shadow-sm">
      <div className="flex items-center gap-3 border-b border-gr-line pb-3">
        <Zefiro size={64} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{t("eyebrow", { name: ASSISTANT_NAME })}</p>
          <h2 className="text-xl font-medium text-gr-primary">
            {greetingFor(hour, lang)}! {items.length > 0 ? t("attention") : t("allGood")}
          </h2>
        </div>
        {view && (
          <div className="flex shrink-0 gap-1 self-start rounded-full border border-gr-line bg-white p-0.5 text-xs font-medium" role="group" aria-label={t("whichTrips")}>
            {([["miei", t("mine")], ["tutti", t("all")]] as const).map(([id, label]) => (
              <Link key={id} href={`/dashboard?vista=${id}`} aria-current={view === id ? "true" : undefined} className={`rounded-full px-3 py-1 ${view === id ? "bg-gr-primary text-white" : "text-gr-primary hover:bg-gr-cream"}`}>
                {label}
              </Link>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Column title={t("trips")} icon={<Plane size={15} />} items={trips} empty={t("tripsEmpty")} t={t} />
        <Column title={t("accounts")} icon={<Receipt size={15} />} items={money} empty={t("accountsEmpty")} t={t} />
      </div>
    </section>
  );
}
