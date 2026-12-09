import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import InviteLink from "@/components/admin/InviteLink";
import { createSignupInvite, revokeSignupInvite, setSignupInviteOnly } from "@/lib/actions/admin";

type Invite = { id: string; code: string; email: string; note: string | null; created_at: string; expires_at: string; used_at: string | null; revoked_at: string | null; state: "valido" | "usato" | "scaduto" | "revocato" };

const input = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent";
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("it-IT", { day: "numeric", month: "short", year: "numeric" }) : "");
const TONE = { valido: "bg-emerald-100 text-emerald-800", usato: "bg-slate-100 text-slate-600", scaduto: "bg-amber-100 text-amber-800", revocato: "bg-red-100 text-red-800" } as const;
const LABEL = { valido: "Da usare", usato: "Usato", scaduto: "Scaduto", revocato: "Annullato" } as const;

// Inviti alla registrazione: link personali per la fase di prova. Ognuno vale per una sola email e si usa una volta.
export default async function AdminInvites() {
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const [{ data: only, error: onlyError }, { data }] = await Promise.all([supabase.rpc("signup_invite_only"), supabase.rpc("admin_signup_invites")]);
  const invites = (data ?? []) as Invite[];
  const on = only === true;

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Amministrazione
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">Inviti alla registrazione</h1>
      <p className="mb-5 max-w-2xl text-base text-slate-600">
        Nella fase di prova ci si registra solo con un link personale. Il link vale <strong>per una sola email</strong> (quella che scrivi qui) e <strong>si usa una volta</strong>: se lo gira a qualcun altro, non funziona.
      </p>

      {onlyError ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Serve l&apos;aggiornamento del database 0086 (Supabase → SQL Editor).</p>
      ) : (
        <>
          <div className={`mb-6 flex flex-wrap items-center gap-3 rounded-2xl border p-4 ${on ? "border-emerald-300 bg-emerald-50" : "border-amber-300 bg-amber-50"}`}>
            <p className="mr-auto text-sm text-slate-800">
              Registrazione dei professionisti: <strong>{on ? "solo su invito" : "aperta a tutti"}</strong>.
              <span className="block text-xs text-slate-600">Clienti e viaggiatori si registrano sempre liberamente.</span>
            </p>
            <form action={setSignupInviteOnly}>
              <input type="hidden" name="on" value={on ? "0" : "1"} />
              <button className="min-h-10 rounded-full border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50">{on ? "Apri a tutti" : "Metti su invito"}</button>
            </form>
          </div>

          <form action={createSignupInvite} className="mb-8 grid gap-2 rounded-2xl border border-gr-line bg-white p-4 sm:grid-cols-[1.4fr_1fr_auto_auto]">
            <label className="text-xs font-medium text-slate-600">
              Email dell&apos;invitato
              <input name="email" type="email" required placeholder="collega@agenzia.it" className={`${input} mt-1 w-full`} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Nota (per te)
              <input name="note" maxLength={200} placeholder="Es. prova agenzia" className={`${input} mt-1 w-full`} />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Valido per
              <select name="days" defaultValue="14" className={`${input} mt-1 w-full`}>
                <option value="3">3 giorni</option>
                <option value="7">7 giorni</option>
                <option value="14">14 giorni</option>
                <option value="30">30 giorni</option>
              </select>
            </label>
            <button className="self-end rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark">Crea invito</button>
          </form>

          <h2 className="mb-2 text-lg font-medium text-gr-primary">Inviti creati</h2>
          {invites.length === 0 ? (
            <p className="text-slate-500">Nessun invito ancora. Creane uno qui sopra, poi copia il link e mandalo alla persona.</p>
          ) : (
            <ul className="space-y-3">
              {invites.map((i) => (
                <li key={i.id} className="rounded-2xl border border-gr-line bg-white p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">{i.email}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[i.state]}`}>{LABEL[i.state]}</span>
                    <span className="text-xs text-slate-500">
                      creato il {fmt(i.created_at)} · {i.state === "usato" ? `usato il ${fmt(i.used_at)}` : `scade il ${fmt(i.expires_at)}`}
                    </span>
                  </div>
                  {i.note && <p className="mt-0.5 text-sm text-slate-600">{i.note}</p>}
                  {i.state === "valido" && (
                    <>
                      <InviteLink code={i.code} />
                      <form action={revokeSignupInvite} className="mt-2">
                        <input type="hidden" name="id" value={i.id} />
                        <button className="text-xs font-medium text-slate-500 underline">Annulla questo invito</button>
                      </form>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
