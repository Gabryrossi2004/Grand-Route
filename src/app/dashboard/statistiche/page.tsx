import { agencyClients } from "@/lib/fetchAll";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { romeToday } from "@/lib/destinationInfo";
import { Bars, Columns } from "@/components/StatsCharts";
import { getProTexts } from "@/lib/i18n/server";
import Bold from "@/lib/i18n/Bold";
import { STATS_TEXTS } from "./stats.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(STATS_TEXTS);
  return { title: t("title") };
}

const monthNames = (locale: string) => Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(locale, { month: "short", timeZone: "UTC" }).replace(".", ""));
const euroIn = (locale: string) => (n: number) => n.toLocaleString(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

type TripRow = {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  client_id: string | null;
  countries: string[] | null;
  auto_countries: string[] | null;
};

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gr-line bg-white p-5">
      <h2 className="text-lg font-semibold text-gr-primary">{title}</h2>
      {note && <p className="mb-3 text-xs text-slate-500">{note}</p>}
      {!note && <div className="mb-3" />}
      {children}
    </section>
  );
}

export default async function StatsPage() {
  const { t, lang, locale } = await getProTexts(STATS_TEXTS);
  const MONTHS = monthNames(locale);
  const regionName = new Intl.DisplayNames([lang], { type: "region" });
  const euro = euroIn(locale);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const { data: tripsData } = await supabase
    .from("trips")
    .select("id, title, start_date, end_date, client_id, countries, auto_countries")
    .eq("owner_id", companyId);
  const trips = (tripsData as TripRow[] | null) ?? [];
  const ids = trips.map((tr) => tr.id);
  const [{ data: paidData }, { data: clientsData }] = await Promise.all([
    ids.length
      ? supabase.from("trip_payments").select("trip_id, amount, paid_date").in("trip_id", ids).eq("direction", "incasso").not("paid_date", "is", null)
      : Promise.resolve({ data: [] }),
    agencyClients(supabase, companyId, "id, full_name"),
  ]);
  const paid = (paidData as { trip_id: string; amount: number; paid_date: string }[] | null) ?? [];
  const clientName = new Map(((clientsData as { id: string; full_name: string }[] | null) ?? []).map((c) => [c.id, c.full_name]));

  const today = romeToday();
  const [ty, tm] = today.split("-").map(Number);
  // ultimi 12 mesi, dal più vecchio al mese corrente
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(ty, tm - 1 - (11 - i), 1));
    return { key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()], hint: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` };
  });
  const departures = months.map((m) => ({ ...m, value: trips.filter((tr) => tr.start_date?.startsWith(m.key)).length }));
  const income = months.map((m) => ({ ...m, value: paid.filter((p) => p.paid_date.startsWith(m.key)).reduce((s, p) => s + Number(p.amount || 0), 0) }));

  // stagionalità: partenze per mese dell'anno, tutti gli anni
  const season = MONTHS.map((label, i) => ({
    label,
    hint: label,
    value: trips.filter((tr) => tr.start_date && Number(tr.start_date.slice(5, 7)) === i + 1).length,
  }));

  // destinazioni
  const byCountry = new Map<string, number>();
  for (const tr of trips) for (const c of new Set([...(tr.countries ?? []), ...(tr.auto_countries ?? [])])) byCountry.set(c, (byCountry.get(c) ?? 0) + 1);
  const topCountries = [...byCountry.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([c, n]) => ({ label: regionName.of(c) ?? c, value: n }));

  // clienti più fedeli
  const paidByTrip = new Map<string, number>();
  for (const p of paid) paidByTrip.set(p.trip_id, (paidByTrip.get(p.trip_id) ?? 0) + Number(p.amount || 0));
  const byClient = new Map<string, { trips: number; value: number; last: string }>();
  for (const tr of trips) {
    if (!tr.client_id) continue;
    const e = byClient.get(tr.client_id) ?? { trips: 0, value: 0, last: "" };
    e.trips++;
    e.value += paidByTrip.get(tr.id) ?? 0;
    const when = tr.end_date ?? tr.start_date ?? "";
    if (when > e.last) e.last = when;
    byClient.set(tr.client_id, e);
  }
  const topClients = [...byClient.entries()]
    .sort((a, b) => b[1].trips - a[1].trips || b[1].value - a[1].value)
    .slice(0, 10)
    .map(([id, e]) => ({ label: clientName.get(id) ?? t("client"), value: e.trips, sub: euro(e.value) }));

  const cutoff = new Date(Date.UTC(ty, tm - 1 - 18, Number(today.slice(8, 10)))).toISOString().slice(0, 10);
  const dormant = [...byClient.entries()]
    .filter(([, e]) => e.last && e.last < cutoff)
    .sort((a, b) => a[1].last.localeCompare(b[1].last))
    .slice(0, 20);

  const totalYear = income.reduce((s, m) => s + m.value, 0);
  const depYear = departures.reduce((s, m) => s + m.value, 0);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div>
        <Link href="/dashboard" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} /> {t("home")}
        </Link>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          <Bold text={t("summary", { dep: depYear, income: euro(totalYear) })} />
        </p>
        <Link href="/dashboard/statistiche/vantaggi" className="mt-2 inline-block rounded-full border border-gr-line bg-white px-4 py-1.5 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          {t("benefitsLink")}
        </Link>
      </div>

      {trips.length === 0 ? (
        <p className="rounded-2xl border border-gr-line bg-white p-5 text-sm text-slate-600">{t("empty")}</p>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("depTitle")} note={t("depNote")}>
              <Columns data={departures} format={(n) => String(n)} />
            </Card>
            <Card title={t("incomeTitle")} note={t("incomeNote")}>
              <Columns data={income} format={(n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n)))} />
            </Card>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("destTitle")} note={t("destNote")}>
              {topCountries.length ? <Bars rows={topCountries} format={(n) => t(n === 1 ? "trip1" : "tripN", { n })} /> : <p className="text-sm text-slate-500">{t("noCountries")}</p>}
            </Card>
            <Card title={t("seasonTitle")} note={t("seasonNote")}>
              <Columns data={season} format={(n) => String(n)} />
            </Card>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("loyalTitle")} note={t("loyalNote")}>
              {topClients.length ? <Bars rows={topClients} format={(n) => t(n === 1 ? "trip1" : "tripN", { n })} /> : <p className="text-sm text-slate-500">{t("noClientTrips")}</p>}
            </Card>
            <Card title={t("dormantTitle")} note={t("dormantNote")}>
              {dormant.length ? (
                <ul className="flex flex-col divide-y divide-[#f0e6d2] text-sm">
                  {dormant.map(([id, e]) => (
                    <li key={id} className="flex justify-between gap-2 py-1.5">
                      <Link href={`/dashboard/clients/${id}`} className="truncate text-gr-primary hover:underline">
                        {clientName.get(id) ?? t("client")}
                      </Link>
                      <span className="shrink-0 text-slate-500">
                        {t("lastTrip", { date: new Date(`${e.last}T12:00:00`).toLocaleDateString(locale, { month: "short", year: "numeric" }) })}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">{t("noDormant")}</p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
