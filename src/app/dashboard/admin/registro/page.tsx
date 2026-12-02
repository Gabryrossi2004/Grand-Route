import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type Row = { id: number; admin_label: string; action: string; target_id: string | null; target_label: string | null; detail: string | null; created_at: string };

const ACTIONS: Record<string, string> = {
  sospendi: "Account sospeso",
  riattiva: "Account riattivato",
  reset_2fa: "Verifica in due passaggi tolta",
  invito_crea: "Invito creato",
  invito_revoca: "Invito annullato",
  solo_invito: "Registrazione su invito",
  demo_crea: "Profili di prova creati",
  demo_rimuovi: "Profili di prova rimossi",
  chiudi_account: "Account chiuso su richiesta",
};

// Registro delle azioni degli amministratori: chi ha fatto cosa e quando
export default async function AdminLog() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { data, error } = await supabase.rpc("admin_log_list", { p_limit: 200 });
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Amministrazione
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-[#233c5e]">Registro delle azioni</h1>
      <p className="mb-5 text-base text-slate-600">Cosa è stato fatto dall&apos;amministrazione: sospensioni, verifiche tolte, inviti, profili di prova. Ultime 200 azioni.</p>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Serve l&apos;aggiornamento del database 0089 (Supabase → SQL Editor).</p>}
      <ul className="grid gap-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-xl border border-[#e6d7bb] bg-white px-4 py-3">
            <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span className="font-semibold text-[#233c5e]">{ACTIONS[r.action] ?? r.action}{r.target_label ? ` · ${r.target_label}` : ""}</span>
              <span className="text-xs text-slate-500">
                {new Date(r.created_at).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {r.admin_label || "amministratore"}
              </span>
            </p>
            {r.detail && <p className="mt-0.5 text-sm text-slate-600">{r.detail}</p>}
          </li>
        ))}
        {!error && rows.length === 0 && <li className="text-slate-500">Ancora nessuna azione registrata.</li>}
      </ul>
    </div>
  );
}
