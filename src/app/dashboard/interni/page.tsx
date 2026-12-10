import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import { roleLabel } from "@/lib/teamRoles";
import { getProTexts } from "@/lib/i18n/server";
import { TEAM_TEXTS } from "@/components/team/team.texts";
import TeamComingSoon from "@/components/TeamComingSoon";
import InternoCard, { type InternoData } from "@/components/team/InternoCard";
import RoutingCard from "@/components/team/RoutingCard";
import SectionTabs from "@/components/SectionTabs";
import { TABS_TEXTS } from "@/components/sectionTabs.texts";
import type { RoutingInput } from "@/app/dashboard/interni/actions";

export async function generateMetadata() {
  const { t } = await getProTexts(TEAM_TEXTS);
  return { title: t("interniTitle") };
}

type InternoRow = {
  user_id: string;
  job_title: string | null;
  department: string | null;
  extension: string | null;
  partner_visible: boolean;
  away_from: string | null;
  away_until: string | null;
  substitute_id: string | null;
};
type RoutingRow = {
  reconfirm_mode: "own" | "person";
  reconfirm_person: string | null;
  reconfirm_copy: boolean;
  orders_target: string;
  invoices_target: string;
  general_target: string;
};

// Interni dell'agenzia: ruolo, reparto, numero breve, contattabile dai partner, ferie con sostituto; e lo Smistamento (titolari)
export default async function InterniPage() {
  const team = await getTeamContext();
  if (!team) redirect("/professionisti?next=/dashboard/interni");
  const people = await getTeamPeople();
  if (team.accountMode !== "azienda" || people.length < 2) {
    return (
      <TeamComingSoon kind={team.isTitolare ? "internalOwner" : "internalMember"} />
    );
  }

  const { t, lang } = await getProTexts(TEAM_TEXTS);
  const { t: tt } = await getProTexts(TABS_TEXTS);
  const supabase = await createClient();
  const [{ data: internoRows, error }, { data: routingRow }, { data: emails }] = await Promise.all([
    supabase.from("team_interni").select("user_id, job_title, department, extension, partner_visible, away_from, away_until, substitute_id").eq("company_id", team.companyId),
    team.isTitolare ? supabase.from("team_routing").select("*").eq("company_id", team.companyId).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("profiles").select("id, email").in("id", people.map((p) => p.id)),
  ]);
  const byUser = new Map(((internoRows as InternoRow[] | null) ?? []).map((r) => [r.user_id, r]));
  const emailOf = new Map(((emails as { id: string; email: string | null }[] | null) ?? []).map((e) => [e.id, e.email ?? ""]));
  const colleagues = people.map((p) => ({ id: p.id, name: p.name }));

  const cards: InternoData[] = people.map((p) => {
    const i = byUser.get(p.id);
    return {
      id: p.id,
      name: p.name,
      email: emailOf.get(p.id) ?? "",
      roleLabel: roleLabel(p.role, lang),
      isFounder: p.isFounder,
      isSelf: p.id === team.userId,
      canEdit: team.isTitolare || p.id === team.userId,
      defaultDepartment: p.role === "titolare" ? "direzione" : p.role,
      jobTitle: i?.job_title ?? "",
      department: i?.department ?? "",
      extension: i?.extension ?? "",
      visible: i?.partner_visible ?? false,
      awayFrom: i?.away_from ?? "",
      awayUntil: i?.away_until ?? "",
      substitute: i?.substitute_id ?? "",
    };
  });
  // la propria scheda per prima
  cards.sort((a, b) => Number(b.isSelf) - Number(a.isSelf));

  const r = routingRow as RoutingRow | null;
  const routing: RoutingInput = {
    mode: r?.reconfirm_mode ?? "own",
    person: r?.reconfirm_person ?? "",
    copy: r?.reconfirm_copy ?? false,
    orders: r?.orders_target ?? "general",
    invoices: r?.invoices_target ?? "dept:contabilita",
    general: r?.general_target ?? "general",
  };

  return (
    <>
    {team.isTitolare && (
      <SectionTabs label={tt("teamLabel")} current="/dashboard/interni" tabs={[{ href: "/dashboard/team", label: tt("team") }, { href: "/dashboard/interni", label: tt("departments") }]} />
    )}
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        {!team.isTitolare && (
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
            <ArrowLeft size={15} aria-hidden /> {t("home")}
          </Link>
        )}
        <p className={team.isTitolare ? "eyebrow" : "eyebrow mt-3"}>{t("companyAccount")}</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">{t("interniTitle")}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {t("interniIntro")}
          {team.isTitolare ? t("interniOwners") : ""}
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needs0078")}</p>
      )}

      {team.isTitolare && !error && <RoutingCard initial={routing} people={colleagues} />}

      <ul className="flex flex-col gap-4">
        {cards.map((c) => (
          <InternoCard key={c.id} person={c} colleagues={colleagues} />
        ))}
      </ul>
    </div>
    </>
  );
}
