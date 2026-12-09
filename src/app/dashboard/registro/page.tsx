import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import TeamComingSoon, { ONLY_TITOLARE_TEXT } from "@/components/TeamComingSoon";
import AuditList from "@/components/team/AuditList";
import { ENTITY_FILTERS, type AuditEntity, type AuditEntry } from "@/lib/audit";

export const metadata = { title: "Registro delle modifiche" };

const PERIODS = [
  { id: "7", label: "7 giorni" },
  { id: "30", label: "30 giorni" },
  { id: "90", label: "3 mesi" },
  { id: "365", label: "12 mesi" },
];
const PAGE = 50;
const sinceIso = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Registro delle modifiche dell'agenzia: chi ha cambiato cosa e quando (solo titolari, account aziendale)
export default async function RegistroPage({ searchParams }: { searchParams: Promise<{ persona?: string; tipo?: string; periodo?: string; pagina?: string }> }) {
  const team = await getTeamContext();
  if (!team) redirect("/professionisti?next=/dashboard/registro");
  if (!team.isTitolare) return <TeamComingSoon title="Riservato al titolare" text={ONLY_TITOLARE_TEXT} />;
  if (team.accountMode !== "azienda") {
    return <TeamComingSoon title="Registro delle modifiche" text="Il registro c'è con un account aziendale e almeno un collega. Si parte da Account → Team." />;
  }

  const sp = await searchParams;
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
      <div>
        <Link href="/dashboard/team" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={15} aria-hidden /> Team
        </Link>
        <p className="eyebrow mt-3">Account aziendale</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary sm:text-4xl">Registro delle modifiche</h1>
        <p className="mt-2 text-sm text-slate-600">
          Chi ha cambiato cosa e quando, su viaggi, attività, servizi, pagamenti, documenti, clienti, fornitori e operativo. Dei dati personali dei clienti e dei contatti dei fornitori si
          registra solo quale campo è cambiato, non il valore. Le modifiche si conservano 12 mesi.
        </p>
      </div>

      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per il registro serve l&apos;aggiornamento del database (migrazione 0079, in Supabase → SQL Editor).</p>}

      <nav className="flex flex-col gap-2" aria-label="Filtri">
        <div className="flex flex-wrap gap-1.5">
          <Link href={href({ persona: "", pagina: "" })} className={chip(!persona)}>Tutti</Link>
          {people.map((p) => (
            <Link key={p.id} href={href({ persona: p.id, pagina: "" })} className={chip(persona === p.id)}>{p.name}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Link href={href({ tipo: "", pagina: "" })} className={chip(!tipo)}>Tutto</Link>
          {ENTITY_FILTERS.map((f) => (
            <Link key={f.id} href={href({ tipo: f.id, pagina: "" })} className={chip(tipo === f.id)}>{f.label}</Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {PERIODS.map((p) => (
            <Link key={p.id} href={href({ periodo: p.id, pagina: "" })} className={chip(periodo === p.id)}>{p.label}</Link>
          ))}
        </div>
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center text-slate-600">
          {error ? "" : "Nessuna modifica in questo periodo. Il registro parte da quando l'agenzia lavora con un team: le modifiche fatte prima non ci sono."}
        </div>
      ) : (
        <AuditList entries={rows} />
      )}

      {(page > 0 || more) && (
        <div className="flex justify-between text-sm">
          {page > 0 ? <Link href={href({ pagina: String(page - 1) })} className="underline">← Più recenti</Link> : <span />}
          {more && <Link href={href({ pagina: String(page + 1) })} className="underline">Meno recenti →</Link>}
        </div>
      )}
    </div>
  );
}
