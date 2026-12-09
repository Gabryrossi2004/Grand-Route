import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";
import { DEFAULT_LEVELS, DEFAULT_LEVELS_EN, levelFor, parseLevels, pointsFrom } from "@/lib/benefits";
import { romeToday } from "@/lib/destinationInfo";
import { Bars, Columns } from "@/components/StatsCharts";
import { getProTexts } from "@/lib/i18n/server";
import Bold from "@/lib/i18n/Bold";
import { STATS_TEXTS } from "../stats.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(STATS_TEXTS);
  return { title: t("bTitle") };
}

const monthNames = (locale: string) => Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i, 1)).toLocaleDateString(locale, { month: "short", timeZone: "UTC" }).replace(".", ""));
const euroIn = (locale: string) => (n: number) => n.toLocaleString(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");

type Client = { id: string; full_name: string; referred_by_client_id?: string | null };
type Trip = { id: string; client_id: string | null };
type Adjustment = { client_id: string; points: number; reason: string; created_at: string };
type Lead = { id: string; referrer_client_id: string | null; source: string; status: string; created_at: string };
type Offer = { id: string; kind?: string; active: boolean; valid_until: string | null };

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gr-line bg-white p-5">
      <h2 className="text-lg font-semibold text-gr-primary">{title}</h2>
      {note ? <p className="mb-3 text-xs text-slate-500">{note}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-gr-line bg-white px-4 py-3">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold text-gr-primary">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

// Che cosa fanno i vantaggi per l'agenzia: clienti nel programma, livelli, punti, amici presentati,
// richieste di preventivo e offerte. Si calcola tutto dai dati che ci sono già.
export default async function BenefitsStatsPage() {
  const { t, lang, locale } = await getProTexts(STATS_TEXTS);
  const MONTHS = monthNames(locale);
  const euro = euroIn(locale);
  const num = (n: number) => n.toLocaleString(locale);
  const supabase = await createClient();
  // Dati dell'agenzia (per un collaboratore: quelli dell'agenzia in cui lavora)
  const companyId = (await getTeamContext())?.companyId ?? "";
  const uid = companyId;

  const [{ data: loyalty, error: loyaltyError }, clientsRes, { data: tripRows }, adjRes, leadsRes, offersRes] = await Promise.all([
    supabase.from("agency_loyalty").select("*").eq("owner_id", uid).maybeSingle(),
    supabase.from("clients").select("id, full_name, referred_by_client_id").eq("owner_id", uid),
    supabase.from("trips").select("id, client_id").eq("owner_id", uid).not("client_id", "is", null),
    supabase.from("loyalty_adjustments").select("client_id, points, reason, created_at").eq("owner_id", uid).limit(5000),
    supabase.from("agency_leads").select("id, referrer_client_id, source, status, created_at").eq("owner_id", uid).limit(5000),
    supabase.from("agency_offers").select("id, kind, active, valid_until").eq("owner_id", uid),
  ]);

  // Senza la migrazione 0057 la colonna «presentato da» non c'è: si rilegge l'elenco senza
  let clients = ((clientsRes.data as Client[] | null) ?? []) as Client[];
  const attributionReady = !clientsRes.error;
  if (clientsRes.error) {
    const { data } = await supabase.from("clients").select("id, full_name").eq("owner_id", uid);
    clients = (data as Client[] | null) ?? [];
  }
  const trips = (tripRows as Trip[] | null) ?? [];
  const adjustments = adjRes.error ? [] : ((adjRes.data as Adjustment[] | null) ?? []);
  const leads = leadsRes.error ? [] : ((leadsRes.data as Lead[] | null) ?? []);
  const offers = offersRes.error ? [] : ((offersRes.data as Offer[] | null) ?? []);
  const loyaltyReady = !loyaltyError;
  const enabled = Boolean(loyalty?.enabled);
  const rate = Number(loyalty?.euros_per_point ?? 10) || 10;
  const levels = loyalty ? parseLevels(loyalty.levels) : lang === "en" ? DEFAULT_LEVELS_EN : DEFAULT_LEVELS;

  // incassi per viaggio (pagamenti dei clienti registrati come pagati)
  const tripIds = trips.map((tr) => tr.id);
  const { data: paidRows } = tripIds.length
    ? await supabase.from("trip_payments").select("trip_id, amount").in("trip_id", tripIds).eq("direction", "incasso").not("paid_date", "is", null)
    : { data: [] };
  const paidByTrip = new Map<string, number>();
  for (const p of (paidRows as { trip_id: string; amount: number }[] | null) ?? []) paidByTrip.set(p.trip_id, (paidByTrip.get(p.trip_id) ?? 0) + Number(p.amount || 0));

  const nameOf = new Map(clients.map((c) => [c.id, c.full_name]));
  const stat = new Map<string, { trips: number; paid: number; bonus: number }>();
  for (const c of clients) stat.set(c.id, { trips: 0, paid: 0, bonus: 0 });
  for (const tr of trips) {
    const e = tr.client_id ? stat.get(tr.client_id) : null;
    if (!e) continue;
    e.trips++;
    e.paid += paidByTrip.get(tr.id) ?? 0;
  }
  for (const a of adjustments) {
    const e = stat.get(a.client_id);
    if (e) e.bonus += a.points;
  }

  const withTrips = [...stat.values()].filter((e) => e.trips > 0);
  const returning = withTrips.filter((e) => e.trips >= 2);
  const totalPaid = [...stat.values()].reduce((s, e) => s + e.paid, 0);

  // livelli
  const perLevel = levels.map((l) => ({ name: l.name, min: l.min, clients: 0, paid: 0 }));
  const near: { id: string; name: string; missing: number; next: string }[] = [];
  for (const [id, e] of stat) {
    const points = pointsFrom(e.paid, rate, e.bonus);
    const { current, next } = levelFor(points, levels);
    const row = perLevel.find((l) => l.name === current?.name);
    if (row && e.trips > 0) {
      row.clients++;
      row.paid += e.paid;
    }
    if (e.trips > 0 && next && next.min - points <= Math.max(50, Math.round(next.min * 0.2))) near.push({ id, name: nameOf.get(id) ?? t("client"), missing: next.min - points, next: next.name });
  }
  near.sort((a, b) => a.missing - b.missing);

  // punti: guadagnati con i viaggi, bonus dati dall'agenzia, punti usati
  const earnedTrips = Math.floor(totalPaid / rate);
  const bonusGiven = adjustments.filter((a) => a.points > 0).reduce((s, a) => s + a.points, 0);
  const pointsUsed = adjustments.filter((a) => a.points < 0).reduce((s, a) => s + Math.abs(a.points), 0);
  const redemptions = adjustments.filter((a) => a.points < 0).length;
  const referralBonus = adjustments.filter((a) => a.points > 0 && a.reason.startsWith("Hai presentato un amico")).reduce((s, a) => s + a.points, 0);
  const birthdayBonus = adjustments.filter((a) => a.points > 0 && a.reason.startsWith("Buon compleanno")).reduce((s, a) => s + a.points, 0);
  const otherBonus = Math.max(0, bonusGiven - referralBonus - birthdayBonus);

  // amici presentati e richieste dei clienti
  const friends = leads.filter((l) => l.source === "amico");
  const friendsWon = friends.filter((l) => l.status === "cliente");
  const quotes = leads.filter((l) => l.source === "cliente");
  const quotesWon = quotes.filter((l) => l.status === "cliente");
  const referredIds = new Set(clients.filter((c) => c.referred_by_client_id).map((c) => c.id));
  const referredPaid = [...referredIds].reduce((s, id) => s + (stat.get(id)?.paid ?? 0), 0);
  const referrers = new Map<string, { leads: number; won: number }>();
  for (const l of friends) {
    if (!l.referrer_client_id) continue;
    const e = referrers.get(l.referrer_client_id) ?? { leads: 0, won: 0 };
    e.leads++;
    if (l.status === "cliente") e.won++;
    referrers.set(l.referrer_client_id, e);
  }
  const topReferrers = [...referrers.entries()]
    .sort((a, b) => b[1].won - a[1].won || b[1].leads - a[1].leads)
    .slice(0, 8)
    .map(([id, e]) => ({ label: nameOf.get(id) ?? t("client"), value: e.leads, sub: t(e.won === 1 ? "won1" : "wonN", { n: e.won }) }));

  // richieste ricevute negli ultimi 12 mesi
  const today = romeToday();
  const [ty, tm] = today.split("-").map(Number);
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(ty, tm - 1 - (11 - i), 1));
    return { key: d.toISOString().slice(0, 7), label: MONTHS[d.getUTCMonth()], hint: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}` };
  });
  const requestsByMonth = months.map((m) => ({ ...m, value: leads.filter((l) => l.source !== "privato" && l.created_at.startsWith(m.key)).length }));
  const requestsYear = requestsByMonth.reduce((s, m) => s + m.value, 0);

  // offerte
  const activeOffers = offers.filter((o) => o.active && (!o.valid_until || o.valid_until >= today));
  const expiredOffers = offers.filter((o) => o.valid_until && o.valid_until < today);
  const conventions = activeOffers.filter((o) => o.kind === "convenzione").length;

  const nothingYet = clients.length === 0;

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5">
      <div>
        <Link href="/dashboard/statistiche" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} /> {t("title")}
        </Link>
        <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("bTitle")}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {t("bIntro")}{" "}
          <Link href="/dashboard/settings/vantaggi" className="font-medium text-gr-primary underline decoration-dotted">
            {t("setUp")}
          </Link>
        </p>
      </div>

      {!loyaltyReady && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0053")}</p>
      )}
      {loyaltyReady && !enabled && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("notActive")}{" "}
          <Link href="/dashboard/settings/vantaggi" className="font-medium underline">
            {t("activate")}
          </Link>
        </p>
      )}

      {nothingYet ? (
        <p className="rounded-2xl border border-gr-line bg-white p-5 text-sm text-slate-600">{t("bEmpty")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi label={t("kClients")} value={String(withTrips.length)} sub={t("kClientsSub", { n: clients.length })} />
            <Kpi label={t("kReturning")} value={pct(returning.length, withTrips.length)} sub={t("kReturningSub", { n: returning.length })} />
            <Kpi
              label={t("kPerClient")}
              value={withTrips.length ? euro(totalPaid / withTrips.length) : "—"}
              sub={returning.length ? t("kPerClientSub", { amount: euro(returning.reduce((s, e) => s + e.paid, 0) / returning.length) }) : undefined}
            />
            <Kpi label={t("kFriends")} value={`${friendsWon.length}`} sub={t("kFriendsSub", { n: friends.length, pct: pct(friendsWon.length, friends.length) })} />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("levelsTitle")} note={t("levelsNote")}>
              <Bars
                rows={perLevel.map((l) => ({ label: `${l.name}${l.min ? t("fromPoints", { n: l.min }) : ""}`, value: l.clients, sub: l.clients ? t("each", { amount: euro(l.paid / l.clients) }) : undefined }))}
                format={(n) => t(n === 1 ? "client1" : "clientN", { n })}
              />
              {near.length > 0 && (
                <div className="mt-4 border-t border-[#f0e6d2] pt-3">
                  <p className="mb-1.5 text-xs font-medium text-slate-600">{t("nearTitle")}</p>
                  <ul className="flex flex-col divide-y divide-[#f0e6d2] text-sm">
                    {near.slice(0, 6).map((n) => (
                      <li key={n.id} className="flex justify-between gap-2 py-1.5">
                        <Link href={`/dashboard/clients/${n.id}`} className="truncate text-gr-primary hover:underline">
                          {n.name}
                        </Link>
                        <span className="shrink-0 text-slate-500">
                          {t("nearPoints", { n: n.missing, level: n.next })}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card title={t("pointsTitle")} note={t("pointsNote", { rate })}>
              <Bars
                rows={[
                  { label: t("pEarned"), value: earnedTrips },
                  { label: t("pReferral"), value: referralBonus },
                  { label: t("pBirthday"), value: birthdayBonus },
                  { label: t("pOther"), value: otherBonus },
                  { label: t("pUsed"), value: pointsUsed, sub: redemptions ? t(redemptions === 1 ? "reward1" : "rewardN", { n: redemptions }) : undefined },
                ]}
                format={(n) => t("points", { n: num(n) })}
              />
              <p className="mt-3 text-xs text-slate-500">
                <Bold text={t("inCirculation", { n: num(Math.max(0, earnedTrips + bonusGiven - pointsUsed)) })} />
              </p>
            </Card>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("friendsTitle")} note={t("friendsNote")}>
              <Bars
                rows={[
                  { label: t("fReceived"), value: friends.length },
                  { label: t("fContacted"), value: friends.filter((l) => l.status === "contattata" || l.status === "cliente").length },
                  { label: t("fWon"), value: friendsWon.length },
                ]}
                format={(n) => String(n)}
              />
              <p className="mt-3 text-sm text-slate-700">
                {attributionReady ? (
                  referredIds.size ? (
                    <Bold
                      text={t("referredPaid", {
                        amount: euro(referredPaid),
                        clients: t(referredIds.size === 1 ? "client1" : "clientN", { n: referredIds.size }),
                        bonus: referralBonus ? t("referredBonus", { n: num(referralBonus) }) : "",
                      })}
                    />
                  ) : (
                    <span className="text-slate-500">{t("referredLater")}</span>
                  )
                ) : (
                  <span className="text-slate-500">{t("needs0057")}</span>
                )}
              </p>
            </Card>
            <Card title={t("topRefTitle")} note={t("topRefNote")}>
              {topReferrers.length ? <Bars rows={topReferrers} format={(n) => t(n === 1 ? "friend1" : "friendN", { n })} /> : <p className="text-sm text-slate-500">{t("noReferrals")}</p>}
            </Card>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card title={t("requestsTitle")} note={t("requestsNote")}>
              <Columns data={requestsByMonth} format={(n) => String(n)} />
              <p className="mt-3 text-sm text-slate-700">
                <Bold text={t("quotesLine", { quotes: quotes.length, won: quotesWon.length, pct: pct(quotesWon.length, quotes.length), year: requestsYear })} />
              </p>
            </Card>
            <Card title={t("offersTitle")}>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-gr-cream px-2 py-3">
                  <p className="text-2xl font-semibold text-gr-primary">{activeOffers.length - conventions}</p>
                  <p className="text-xs text-slate-600">{t("activeOffers")}</p>
                </div>
                <div className="rounded-xl bg-gr-cream px-2 py-3">
                  <p className="text-2xl font-semibold text-gr-primary">{conventions}</p>
                  <p className="text-xs text-slate-600">{t("activeDeals")}</p>
                </div>
                <div className="rounded-xl bg-gr-cream px-2 py-3">
                  <p className="text-2xl font-semibold text-gr-primary">{expiredOffers.length}</p>
                  <p className="text-xs text-slate-600">{t("expired")}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {t("offersHint")}
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
