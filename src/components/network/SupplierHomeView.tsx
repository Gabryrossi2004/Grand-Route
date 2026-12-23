import Link from "next/link";
import { ArrowRight, BadgeCheck, BarChart3, CalendarDays, CheckCircle2, Circle, ClipboardList, FileText, Inbox, Mail, Plus, Receipt, Search, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import ServiceCard from "@/components/network/ServiceCard";
import { addDays } from "@/lib/orders/shared";
import { dayLabel, onDay, waitingForMe, type AgendaRow } from "@/lib/network/agenda";
import { greetingFor, type AccountingBriefingData } from "@/lib/agencyBriefing";
import WelcomeZefiro from "@/components/WelcomeZefiro";
import { englishWelcomeLabels } from "@/lib/welcomeLabels";
import InstallApp from "@/components/network/InstallApp";
import { makeT } from "@/lib/i18n/texts";
import type { Lang } from "@/lib/i18n";
import { SUPPLIER_HOME_TEXTS } from "@/components/network/supplierHome.texts";
import { progressOf, shouldShowWelcome, supplierStepsIn, type OnboardingStatus } from "@/lib/onboarding";

type Tile = { label: string; count: number; href: string; icon: React.ReactNode; urgent?: boolean };

export type SupplierHomeData = {
  me: string;
  today: string;
  hour: number;
  agendaError: boolean;
  agenda: AgendaRow[];
  acc: unknown;
  profile: unknown;
  filesCount: number | null;
  unread: unknown;
  collab: unknown;
  mail: unknown;
  docs: { expired?: number; soon?: number; total?: number } | null;
  pendingAgencies: number;
  onboarding: OnboardingStatus | null;
  reopenStart: boolean;
  lang?: Lang;
  locale?: string;
};

// Home del fornitore (guida, autista, struttura…): cosa c'è oggi, cosa aspetta una risposta, cosa fatturare.
export default function SupplierHomeView({ me, today, hour, agendaError, agenda, acc, profile, filesCount, unread, collab, mail, docs, pendingAgencies, onboarding, reopenStart, lang = "it", locale = "it-IT" }: SupplierHomeData) {
  const tx = makeT(SUPPLIER_HOME_TEXTS, lang);
  const steps = onboarding ? supplierStepsIn(onboarding, lang) : [];
  const showWelcome = !!onboarding && shouldShowWelcome(onboarding, steps, reopenStart);
  const user = { id: me };
  // i servizi già svolti non si mostrano, tranne quelli di oggi che il fornitore ha appena segnato come svolti
  const rows = agenda.filter((r) => (r.phase !== "svolto" && r.phase !== "fatturato") || (r.phase === "svolto" && !!r.done && onDay(r, today)));
  // servizi finiti da poco che il fornitore non ha ancora confermato come svolti
  const toMarkDone = agenda.filter((r) => r.role === "seller" && r.status === "confermato" && r.phase === "svolto" && !r.done && (r.end_date ?? r.service_date) <= today);
  const toConfirm = rows.filter((r) => waitingForMe(r, user.id));
  const todayRows = rows.filter((r) => onDay(r, today) && !waitingForMe(r, user.id));
  const next7 = Array.from({ length: 7 }, (_, i) => addDays(today, i + 1));
  const upcoming = next7.map((d) => ({ day: d, items: rows.filter((r) => r.service_date === d && !waitingForMe(r, user.id)) })).filter((g) => g.items.length);

  const a = (acc ?? null) as AccountingBriefingData | null;
  const p = profile as { business_name?: string; status?: string; cover_path?: string | null; logo_path?: string | null; tagline?: string | null; gallery?: string[] | null; listed?: boolean } | null;

  const tiles: Tile[] = [
    { label: toConfirm.length === 1 ? tx("toConfirm1") : tx("toConfirmN"), count: toConfirm.length, href: "#da-confermare", icon: <ClipboardList size={20} />, urgent: true },
    { label: (docs?.expired ?? 0) === 1 ? tx("expired1") : tx("expiredN"), count: docs?.expired ?? 0, href: "/rete/documenti", icon: <ShieldAlert size={20} />, urgent: true },
    { label: (docs?.soon ?? 0) === 1 ? tx("soon1") : tx("soonN"), count: docs?.soon ?? 0, href: "/rete/documenti", icon: <ShieldAlert size={20} /> },
    { label: tx("contested"), count: a?.extras_contested ?? 0, href: "/rete/lavori", icon: <ClipboardList size={20} />, urgent: true },
    { label: (a?.to_collect ?? []).length === 1 ? tx("overdue1") : tx("overdueN"), count: (a?.to_collect ?? []).length, href: "/rete/fatture", icon: <Receipt size={20} />, urgent: true },
    { label: (a?.billable ?? 0) === 1 ? tx("billable1") : tx("billableN"), count: a?.billable ?? 0, href: "/rete/lavori", icon: <FileText size={20} /> },
    { label: (a?.drafts ?? 0) === 1 ? tx("draft1") : tx("draftN"), count: a?.drafts ?? 0, href: "/rete/fatture", icon: <FileText size={20} /> },
    { label: pendingAgencies === 1 ? tx("chase1") : tx("chaseN"), count: pendingAgencies, href: "/rete/agenda#riconferme", icon: <Mail size={20} />, urgent: true },
    { label: tx("unreadMail"), count: typeof mail === "number" ? mail : 0, href: "/rete/posta", icon: <Mail size={20} /> },
    {
      label: tx("contactReq"),
      count: (typeof unread === "number" ? unread : 0) + (typeof collab === "number" ? collab : 0),
      href: "/rete/messaggi",
      icon: <Inbox size={20} />,
    },
  ].filter((t) => t.count > 0);

  // Vetrina: cosa manca per essere scelti dalle agenzie
  const checks = p
    ? [
        { ok: p.status === "verificato", label: p.status === "in_verifica" ? tx("chkVerifying") : tx("chkVerified") },
        { ok: !!p.cover_path, label: tx("chkCover") },
        { ok: !!p.logo_path, label: tx("chkLogo") },
        { ok: !!p.tagline, label: tx("chkTagline") },
        { ok: (p.gallery ?? []).length >= 3, label: tx("chkGallery") },
        { ok: (filesCount ?? 0) > 0, label: tx("chkPriceList") },
      ]
    : [];
  const missing = checks.filter((c) => !c.ok).length;

  return (
    <div className="space-y-7">
      <div>
        <p className="eyebrow">{dayLabel(today, { weekday: "long", day: "numeric", month: "long" }, locale)}</p>
        <h1 className="mt-1 text-3xl text-gr-primary sm:text-4xl">
          {greetingFor(hour, lang)}
          {p?.business_name ? `, ${p.business_name}` : ""}
        </h1>
      </div>

      {showWelcome && <WelcomeZefiro steps={steps} reopen={reopenStart} labels={lang === "en" ? englishWelcomeLabels() : undefined} />}
      {!showWelcome && onboarding && !progressOf(steps).complete && (
        <Link href="/rete/home?iniziare=1" className="inline-block text-xs font-medium text-gr-muted hover:text-gr-primary hover:underline">{tx("reviewSteps")}</Link>
      )}

      {agendaError && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {tx("needs0069")}
        </p>
      )}

      {/* Cose da fare */}
      <section>
        {tiles.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl border border-gr-line bg-white px-4 py-3 text-base text-slate-700">
            <CheckCircle2 size={20} className="shrink-0 text-emerald-600" /> {tx("allClear")}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((t) => (
              <Link
                key={t.label}
                href={t.href}
                className={`flex min-h-24 flex-col justify-between rounded-2xl border p-3.5 transition active:scale-[0.98] ${
                  t.urgent ? "border-gr-accent-strong bg-[#fff8ea] hover:bg-[#fdf0d6]" : "border-gr-line bg-white hover:bg-gr-cream"
                }`}
              >
                <span className={`flex items-center justify-between ${t.urgent ? "text-[#9a6412]" : "text-gr-primary"}`}>
                  <span className="text-3xl font-semibold leading-none">{t.count}</span>
                  {t.icon}
                </span>
                <span className="mt-2 text-sm font-medium leading-snug text-slate-700">{t.label}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {toConfirm.length > 0 && (
        <section id="da-confermare" className="scroll-mt-24">
          <h2 className="mb-2 text-lg font-semibold text-gr-primary">{tx("toConfirmTitle")}</h2>
          <div className="space-y-3">
            {toConfirm.map((r) => (
              <ServiceCard key={r.id} row={r} me={user.id} today={today} showDate />
            ))}
          </div>
        </section>
      )}

      {toMarkDone.length > 0 && (
        <section id="da-segnare" className="scroll-mt-24">
          <h2 className="mb-1 text-lg font-semibold text-gr-primary">{tx("toMarkTitle")}</h2>
          <p className="mb-2 text-sm text-slate-600">{tx("toMarkIntro")}</p>
          <div className="space-y-3">
            {toMarkDone.map((r) => (
              <ServiceCard key={r.id} row={r} me={user.id} today={today} showDate />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-lg font-semibold text-gr-primary">{tx("today")}</h2>
          <span className="flex items-center gap-4">
            {todayRows.length > 0 && (
              <Link href="/rete/giorno" className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-gr-primary underline">
                <ClipboardList size={15} /> {tx("daySheet")}
              </Link>
            )}
            <Link href="/rete/agenda" className="inline-flex min-h-9 items-center gap-1 text-sm font-medium text-gr-primary underline">
              <CalendarDays size={15} /> {tx("agenda")}
            </Link>
          </span>
        </div>
        {todayRows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-gr-line bg-white/60 px-4 py-4 text-sm text-slate-600">{tx("nothingToday")}</p>
        ) : (
          <div className="space-y-3">
            {todayRows.map((r) => (
              <ServiceCard key={r.id} row={r} me={user.id} today={today} />
            ))}
          </div>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold text-gr-primary">{tx("next7")}</h2>
          <div className="space-y-4">
            {upcoming.map((g) => (
              <div key={g.day}>
                <p className="mb-1.5 text-sm font-semibold capitalize text-slate-600">{dayLabel(g.day, undefined, locale)}</p>
                <div className="space-y-3">
                  {g.items.map((r) => (
                    <ServiceCard key={r.id} row={r} me={user.id} today={today} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <Link href="/rete/agenda" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-gr-primary">
            {tx("fullAgenda")} <ArrowRight size={15} />
          </Link>
        </section>
      )}

      {p && missing > 0 && (
        <section className="rounded-2xl border border-gr-line bg-white p-4">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-gr-primary"><BadgeCheck size={19} /> {tx("showcase")}</h2>
          <p className="mt-1 text-sm text-slate-600">{missing === 1 ? tx("missing1") : tx("missingN", { n: missing })}</p>
          <ul className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
            {checks.map((c) => (
              <li key={c.label} className={`flex items-center gap-2 ${c.ok ? "text-slate-500" : "font-medium text-slate-800"}`}>
                {c.ok ? <CheckCircle2 size={16} className="shrink-0 text-emerald-600" /> : <Circle size={16} className="shrink-0 text-gr-accent-strong" />} {c.label}
              </li>
            ))}
          </ul>
          <Link href="/rete/profilo" className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            {tx("completeProfile")} <ArrowRight size={15} />
          </Link>
        </section>
      )}
      {!p && (
        <section className="rounded-2xl border border-gr-accent-strong bg-[#fff8ea] p-4">
          <h2 className="text-lg font-semibold text-gr-primary">{tx("completeYourProfile")}</h2>
          <p className="mt-1 text-sm text-slate-700">{tx("noProfile")}</p>
          <Link href="/rete/profilo" className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-gr-primary px-4 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            {tx("fillProfile")} <ArrowRight size={15} />
          </Link>
        </section>
      )}

      <InstallApp />

      <section className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {[
          { href: "/rete/lavori", label: tx("q_service"), icon: <Plus size={18} /> },
          { href: "/rete/documenti", label: tx("q_docs"), icon: <ShieldCheck size={18} /> },
          { href: "/rete/fatture", label: tx("q_invoices"), icon: <Receipt size={18} /> },
          { href: "/rete/statistiche", label: tx("q_stats"), icon: <BarChart3 size={18} /> },
          { href: "/rete/messaggi", label: tx("q_requests"), icon: <Inbox size={18} /> },
          { href: "/rete", label: tx("q_find"), icon: <Search size={18} /> },
          { href: "/rete/invita", label: tx("q_invite"), icon: <Users size={18} /> },
        ].map((q) => (
          <Link key={q.href} href={q.href} className="flex min-h-12 items-center gap-2.5 rounded-2xl border border-gr-line bg-white px-4 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.98]">
            {q.icon} {q.label}
          </Link>
        ))}
      </section>
    </div>
  );
}
