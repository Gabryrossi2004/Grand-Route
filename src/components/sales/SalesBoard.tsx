"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BellRing, Search } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { closedLastYear, OPEN_PHASES, PHASES, sortQuotes, STALE_DAYS, type Phase, type Quote, type SalesTotals } from "@/lib/salesPhase";
import CallBack from "./CallBack";
import WriteClient from "./WriteClient";
import PhaseSelect from "./PhaseSelect";
import { SALES_TEXTS } from "./sales.texts";
import { whyText } from "./whyText";

// quante schede si vedono subito in ogni colonna
const PAGE = 12;
const CLOSED = ["vinto", "perso"] as const satisfies readonly Phase[];

const DOT: Record<Phase, string> = { da_inviare: "bg-slate-400", inviato: "bg-sky-500", trattativa: "bg-amber-500", vinto: "bg-green-600", perso: "bg-rose-500" };

const euro = (n: number, locale: string) => new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

const day = (iso: string, locale: string, year: boolean) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", ...(year ? { year: "numeric" as const } : {}) });
const dates = (start: string, end: string | null, locale: string) => (end && end !== start ? `${day(start, locale, start.slice(0, 4) !== end.slice(0, 4))} – ${day(end, locale, true)}` : day(start, locale, true));

// Su computer le fasi sono colonne una accanto all'altra; su telefono se ne guarda una alla volta.
export default function SalesBoard({
  quotes,
  totals,
  today,
  withoutClient,
  initialPhase,
  initialStale,
  team,
}: {
  quotes: Quote[];
  totals: SalesTotals;
  today: string;
  withoutClient: number;
  initialPhase?: Phase;
  initialStale: boolean;
  team: { userId: string; names: Record<string, string> } | null;
}) {
  const t = useTexts(SALES_TEXTS);
  const { locale } = useI18n();
  const [query, setQuery] = useState("");
  const [mine, setMine] = useState(false);
  const [staleOnly, setStaleOnly] = useState(initialStale);

  const { byPhase, departed } = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = quotes.filter((q) => {
      if (mine && team && q.assignedTo !== team.userId) return false;
      if (staleOnly && !q.stale) return false;
      const text = `${q.title} ${q.client ?? ""} ${q.destination ?? ""}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    // chiusi: solo gli ultimi 12 mesi, come i numeri in alto; con una ricerca si trovano tutti
    const closed = new Set(words.length ? list : closedLastYear(list, today));
    const of = (phase: Phase) => sortQuotes(phase, list.filter((q) => q.phase === phase && !q.departed && ((phase !== "vinto" && phase !== "perso") || closed.has(q))));
    return { byPhase: Object.fromEntries(PHASES.map((p) => [p, of(p)])) as Record<Phase, Quote[]>, departed: list.filter((q) => q.departed) };
  }, [quotes, query, mine, staleOnly, team, today]);

  // su telefono si apre la prima fase che ha qualcosa da vedere
  const [picked, setPicked] = useState<Phase | null>(initialPhase ?? null);
  const active = picked ?? PHASES.find((p) => byPhase[p].length > 0) ?? "da_inviare";

  if (quotes.length === 0)
    return (
      <div>
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">{t("empty")}</p>
        <WithoutClient n={withoutClient} />
      </div>
    );

  const tile = "min-w-0 rounded-2xl border border-gr-line bg-white p-4 text-left";
  const big = "font-[family-name:var(--font-display)] text-xl font-medium text-gr-primary sm:text-2xl";
  const none = PHASES.every((p) => byPhase[p].length === 0) && departed.length === 0;
  const column = (phase: Phase) => (
    <Column key={phase} phase={phase} quotes={byPhase[phase]} hiddenOnPhone={phase !== active} team={team} today={today} reasons={phase === "perso" ? totals.reasons : []} />
  );

  return (
    <div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className={tile}>
          <p className="text-sm text-slate-600">{t("tileOpen")}</p>
          <p className={big}>
            {totals.open} {totals.openValue > 0 && <span className="text-base text-slate-600">· {euro(totals.openValue, locale)}</span>}
          </p>
          {totals.openNoPrice > 0 && <p className="mt-0.5 text-xs text-slate-500">{t(totals.openNoPrice === 1 ? "tileOpenNoPrice_one" : "tileOpenNoPrice_other", { n: totals.openNoPrice })}</p>}
        </div>
        <button
          type="button"
          aria-pressed={staleOnly}
          onClick={() => {
            setStaleOnly((v) => !v);
            setPicked(null);
          }}
          className={`${tile} transition hover:border-gr-accent ${staleOnly ? "border-gr-accent bg-gr-cream ring-1 ring-gr-accent" : ""}`}
        >
          <span className="flex items-center gap-1.5 text-sm text-slate-600">
            <BellRing size={14} aria-hidden /> {t("tileStale")}
          </span>
          <span className={`block ${big}`}>{totals.stale}</span>
          <span className="mt-0.5 block text-xs text-slate-500">{staleOnly ? t("tileStaleOn") : t("tileStaleHint", { n: STALE_DAYS })}</span>
        </button>
        <div className={tile}>
          <p className="text-sm text-slate-600">{t("tileWon")}</p>
          <p className={big}>
            {totals.won} {totals.wonValue > 0 && <span className="text-base text-slate-600">· {euro(totals.wonValue, locale)}</span>}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">{t("lastYear")}</p>
        </div>
        <div className={tile}>
          <p className="text-sm text-slate-600">{t("tileRate")}</p>
          <p className={big}>{totals.rate === null ? "–" : `${totals.rate}%`}</p>
          <p className="mt-0.5 text-xs text-slate-500">{totals.rate === null ? t("tileRateFew") : t("tileRateHint", { w: totals.won, l: totals.lost })}</p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search size={15} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            aria-label={t("search")}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand"
          />
        </div>
        {team && (
          <div className="flex items-center gap-1 rounded-lg border border-gr-line bg-white p-1">
            {[true, false].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={mine === value}
                onClick={() => setMine(value)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${mine === value ? "bg-gr-primary text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {t(value ? "mine" : "all")}
              </button>
            ))}
          </div>
        )}
      </div>

      {none ? (
        <p className="text-sm text-slate-600">{t("noMatch")}</p>
      ) : (
        <>
          <div role="group" aria-label={t("phasesLabel")} className="mb-4 flex flex-wrap gap-2 lg:hidden">
            {PHASES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={p === active}
                onClick={() => setPicked(p)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium ${p === active ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-slate-700"}`}
              >
                {t(`col_${p}`)} {byPhase[p].length}
              </button>
            ))}
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-3">{OPEN_PHASES.map(column)}</div>
          <div className="grid items-start gap-4 lg:mt-6 lg:grid-cols-2">{CLOSED.map(column)}</div>
        </>
      )}

      {departed.length > 0 && (
        <details className="mt-6 rounded-2xl border border-gr-line bg-white p-4">
          <summary className="cursor-pointer font-medium text-gr-primary">{t("departedTitle", { n: departed.length })}</summary>
          <p className="mt-1 text-sm text-slate-600">{t("departedHint")}</p>
          <ul className="mt-3 grid gap-3 lg:grid-cols-3">
            {departed.map((q) => (
              <QuoteCard key={q.id} quote={q} team={team} today={today} />
            ))}
          </ul>
        </details>
      )}
      <WithoutClient n={withoutClient} />
    </div>
  );
}

function WithoutClient({ n }: { n: number }) {
  const t = useTexts(SALES_TEXTS);
  if (n === 0) return null;
  return <p className="mt-6 max-w-3xl text-sm text-slate-600">{t(n === 1 ? "withoutClient_one" : "withoutClient_other", { n })}</p>;
}

function Column({ phase, quotes, hiddenOnPhone, team, today, reasons }: { phase: Phase; quotes: Quote[]; hiddenOnPhone: boolean; today: string; team: { names: Record<string, string> } | null; reasons: SalesTotals["reasons"] }) {
  const t = useTexts(SALES_TEXTS);
  const { locale } = useI18n();
  const [shown, setShown] = useState(PAGE);
  const value = quotes.reduce((s, q) => s + (q.price ?? 0), 0);
  const closed = phase === "vinto" || phase === "perso";
  return (
    <section aria-labelledby={`fase-${phase}`} className={`min-w-0 rounded-2xl border border-gr-line bg-gr-paper p-3 ${hiddenOnPhone ? "hidden lg:block" : ""}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
        <h2 id={`fase-${phase}`} className="font-semibold text-gr-primary">
          <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${DOT[phase]}`} aria-hidden />
          {t(`col_${phase}`)} <span className="font-normal text-slate-600">{quotes.length}</span>
          {closed && <span className="ml-1.5 text-xs font-normal text-slate-500">{t("lastYear")}</span>}
        </h2>
        {value > 0 && <span className="text-sm text-slate-600">{euro(value, locale)}</span>}
      </div>
      {reasons.length > 0 && (
        <div className="mb-3 rounded-xl border border-gr-line bg-white px-3 py-2.5 text-sm">
          <h3 className="font-medium text-gr-primary">{t("reasonsTitle")}</h3>
          <ul className="mt-1 flex flex-col gap-0.5 text-slate-700">
            {reasons.map((r) => (
              <li key={r.reason ?? "none"} className="flex justify-between gap-3">
                <span>{t(r.reason ? `reason_${r.reason}` : "reason_none")}</span> <span className="tabular-nums">{r.n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {quotes.length === 0 ? (
        <p className="px-1 pb-1 text-sm text-slate-500">{t("colEmpty")}</p>
      ) : (
        <ul className={`grid gap-3 ${closed ? "xl:grid-cols-2" : ""}`}>
          {quotes.slice(0, shown).map((q) => (
            <QuoteCard key={q.id} quote={q} team={team} today={today} />
          ))}
        </ul>
      )}
      {quotes.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + PAGE * 2)} className="mx-auto mt-3 block rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          {t("showMore", { n: quotes.length - shown })}
        </button>
      )}
    </section>
  );
}

function QuoteCard({ quote: q, team, today }: { quote: Quote; today: string; team: { names: Record<string, string> } | null }) {
  const t = useTexts(SALES_TEXTS);
  const { locale } = useI18n();
  const assignee = team && q.assignedTo ? team.names[q.assignedTo] : null;
  return (
    <li className={`min-w-0 rounded-xl border bg-white p-3.5 ${q.stale ? "border-amber-400" : "border-gr-line"}`}>
      <div className="flex items-start justify-between gap-3">
        <Link href={`/dashboard/trips/${q.id}`} className="min-w-0 break-words font-medium text-gr-primary hover:underline">
          {q.title}
        </Link>
        <span className={`shrink-0 text-sm ${q.price === null ? "text-slate-500" : "font-semibold text-gr-primary"}`}>{q.price === null ? t("noPrice") : euro(q.price, locale)}</span>
      </div>
      <p className="mt-0.5 break-words text-sm text-slate-700">{q.client ?? t("noClient")}</p>
      <p className="text-xs text-slate-500">
        {q.start ? dates(q.start, q.end, locale) : t("noDates")}
        {q.variants > 1 && ` · ${t("variants", { n: q.variants })}`}
      </p>
      {q.budget !== null && (
        <p className={`text-xs ${q.price !== null && q.price > q.budget ? "font-medium text-red-700" : "text-slate-500"}`}>{t(q.price !== null && q.price > q.budget ? "overBudget" : "budget", { amount: euro(q.budget, locale) })}</p>
      )}
      {assignee && <p className="text-xs text-slate-500">{t("followedBy", { name: assignee })}</p>}
      <p className="mt-2 text-xs text-slate-600">
        {q.stale && !q.callOn && <strong className="font-semibold text-amber-800">{t("callBack")} · </strong>}
        {whyText(t, q, q.days)}
      </p>
      {q.note && <p className="mt-1 break-words text-xs text-slate-600">«{q.note}»</p>}
      {!q.departed && q.phase !== "vinto" && q.phase !== "perso" && (
        <div className="mt-1 flex flex-col items-start">
          <CallBack tripId={q.id} title={q.title} callOn={q.callOn} today={today} />
          {q.clientId && <WriteClient tripId={q.id} title={q.title} phase={q.phase} today={today} />}
        </div>
      )}
      <div className="mt-2">
        <PhaseSelect tripId={q.id} title={q.title} phase={q.phase} />
      </div>
    </li>
  );
}
