import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import TeamComingSoon from "@/components/TeamComingSoon";
import AuditList from "@/components/team/AuditList";
import { ENTITY_FILTERS, type AuditEntity, type AuditEntry } from "@/lib/audit";
import { getProTexts } from "@/lib/i18n/server";
import { TEAM_TEXTS } from "@/components/team/team.texts";
import SectionTabs, { teamTabs } from "@/components/SectionTabs";
import { TABS_TEXTS } from "@/components/sectionTabs.texts";

export async function generateMetadata() {
  const { t } = await getProTexts(TEAM_TEXTS);
  return { title: t("auditTitle") };
}

const PERIODS = [
  { id: "7", label: "p7" },
  { id: "30", label: "p30" },
  { id: "90", label: "p90" },
  { id: "365", label: "p365" },
] as const;
const PAGE = 50;
const sinceIso = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Registro delle modifiche dell'agenzia: chi ha cambiato cosa e quando (solo titolari, account aziendale)
export default async function RegistroPage({ searchParams }: { searchParams: Promise<{ persona?: string; tipo?: string; periodo?: string; pagina?: string }> }) {
  const team = await getTeamContext();
  if (!team) redirect("/professionisti?next=/dashboard/registro");
  if (!team.isTitolare) return <TeamComingSoon kind="ownerOnly" />;
  if (team.accountMode !== "azienda") {
    return <TeamComingSoon kind="auditNeedsTeam" />;
  }

  const sp = await searchParams;
  const { t, lang } = await getProTexts(TEAM_TEXTS);
  const { t: tt } = await getProTexts(TABS_TEXTS);
  const people = await getTeamPeople();
  const persona = sp.persona && UUID.test(sp.persona) ? sp.persona : "";
  const tipo = ENTITY_FILTERS.some((f) => f.id === sp.tipo) ? (sp.tipo as AuditEntity) : "";
  const periodo = PERIODS.some((p) => p.id === sp.periodo) ? (sp.periodo as string) : "30";
  const page = Math.max(0, Number(sp.pagina) || 0);
  const since = sinceIso(Number(periodo));

  const supabase = await createClient();
  let q = supabase
    .from("audit_log")
    .select("id, updated_at, actor_id, actor_name, entity, action, title, changes, items, cnt, trip_id, trip_title")
    .eq("company_id", team.companyId)
    .gte("updated_at", since)
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false })
    .range(page * PAGE, page * PAGE + PAGE);
  if (persona) q = q.eq("actor_id", persona);
  if (tipo) q = q.eq("entity", tipo);
  const { data, error } = await q;
  const rows = ((data ?? []) as AuditEntry[]).slice(0, PAGE);
  const more = (data ?? []).length > PAGE;

  const href = (over: Record<string, string>) => {
    const p = new URLSearchParams();
    const cur: Record<string, string> = { persona, tipo, periodo, ...over };
    for (const [k, v] of Object.entries(cur)) if (v && !(k === "periodo" && v === "30")) p.set(k, v);
    const s = p.toString();
    return `/dashboard/registro${s ? `?${s}` : ""}`;
  };
  const chip = (on: boolean) => `shrink-0 rounded-full px-3 py-1.5 text-sm font-medium ${on ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary hover:border-gr-accent-strong"}`;

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <SectionTabs label={tt("teamLabel")} current="/dashboard/registro" tabs={teamTabs(tt, true)} />
      <div>
        <Link href="/dashboard/team" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={15} aria-hidden /> {t("team")}
        </Link>
        <p className="eyebrow mt-3">{t("companyAccount")}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{t("auditTitle")}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {t("auditIntro")}
        </p>
      </div>

      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0079")}</p>}

      <nav className="flex flex-col gap-2" aria-label={t("filters")}>
        <div className="flex flex-wrap gap-1.5">
          <Link href={href({ persona: "", pagina: "" })} className={chip(!persona)}>{t("everyone")}</Link>
          {people.map((p) => (
            <Link key={p.id} href={href({ persona: p.id, pagina: "" })} className={chip(persona === p.id)}>{p.name}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link href={href({ tipo: "", pagina: "" })} className={chip(!tipo)}>{t("everything")}</Link>
          {ENTITY_FILTERS.map((f) => (
            <Link key={f.id} href={href({ tipo: f.id, pagina: "" })} className={chip(tipo === f.id)}>{lang === "en" ? f.en : f.label}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <Link key={p.id} href={href({ periodo: p.id, pagina: "" })} className={chip(periodo === p.id)}>{t(p.label)}</Link>
          ))}
        </div>
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center text-slate-600">
          {error ? "" : t("noChanges")}
        </div>
      ) : (
        <AuditList entries={rows} />
      )}

      {(page > 0 || more) && (
        <div className="flex justify-between text-sm">
          {page > 0 ? <Link href={href({ pagina: String(page - 1) })} className="underline">{t("newer")}</Link> : <span />}
          {more && <Link href={href({ pagina: String(page + 1) })} className="underline">{t("older")}</Link>}
        </div>
      )}
    </div>
  );
}
