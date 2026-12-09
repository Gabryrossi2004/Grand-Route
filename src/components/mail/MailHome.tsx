import Link from "next/link";
import { redirect } from "next/navigation";
import { Hand, Lock, Paperclip, PenSquare, Search, Star } from "lucide-react";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { getTeamContext, getTeamPeople } from "@/lib/team";
import ZefiroMailPanel from "@/components/mail/ZefiroMailPanel";
import { departmentLabel, foldersFor, isFolder, mailDate, type ThreadRow } from "@/lib/mail/shared";

// Posta: cartelle, ricerca, elenco delle conversazioni (come una casella email)
export default async function MailHome({ base, cartella, q, pagina }: { base: string; cartella?: string; q?: string; pagina?: string }) {
  const user = await getCachedUser();
  if (!user) redirect(`/professionisti?next=${base}`);
  const [ctx, teamPeople] = await Promise.all([getTeamContext(), getTeamPeople()]);
  // Cartelle e etichette del team solo per le agenzie con colleghi
  const team = ctx && teamPeople.length > 1 ? { isTitolare: ctx.isTitolare } : null;
  const folders = foldersFor(team);
  const folder = isFolder(cartella) && folders.some((f) => f.id === cartella) ? cartella : "inbox";
  const query = (q ?? "").trim().slice(0, 100);
  const page = Math.max(0, Number(pagina) || 0);
  const PAGE = 50;
  const supabase = await createClient();
  const [{ data, error }, { data: unread }] = await Promise.all([
    supabase.rpc("mail_list", { p_folder: query ? "all" : folder, p_query: query || null, p_limit: PAGE + 1, p_offset: page * PAGE }),
    supabase.rpc("mail_unread_count"),
  ]);
  if (error) return <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Per la posta serve l&apos;aggiornamento del database (migrazione 0067, in Supabase → SQL Editor).</p>;
  const rows = ((data ?? []) as ThreadRow[]).slice(0, PAGE);
  const more = (data ?? []).length > PAGE;
  const unreadCount = typeof unread === "number" ? unread : 0;
  const href = (f: string, p = 0) => `${base}?cartella=${f}${p ? `&pagina=${p}` : ""}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl text-gr-primary">Posta</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ZefiroMailPanel base={base} />
          <Link href={`${base}/nuovo`} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-gr-primary-dark">
            <PenSquare size={16} /> Scrivi
          </Link>
        </div>
      </div>
      <form className="mt-4 flex gap-2" action={base}>
        <input type="hidden" name="cartella" value={folder} />
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={query} placeholder="Cerca per oggetto, testo, allegato o partner" className="w-full rounded-full border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-gr-accent" />
        </div>
        <button className="rounded-full border border-gr-line bg-white px-4 text-sm font-medium text-gr-primary">Cerca</button>
      </form>
      <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Cartelle">
        {folders.map((f) => (
          <Link key={f.id} href={href(f.id)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${!query && folder === f.id ? "bg-gr-primary text-white" : "border border-gr-line bg-white text-gr-primary"}`}>
            {f.label}
            {f.id === "inbox" && unreadCount > 0 && <span className="ml-1.5 rounded-full bg-[#c0392b] px-1.5 text-[11px] font-semibold text-white">{unreadCount}</span>}
          </Link>
        ))}
      </nav>
      {query && <p className="mt-3 text-sm text-slate-600">Risultati per «{query}» in tutte le cartelle · <Link href={href(folder)} className="underline">togli la ricerca</Link></p>}

      {rows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-gr-line bg-white/70 p-8 text-center text-slate-600">
          {query
            ? "Nessuna conversazione trovata."
            : folder === "inbox"
              ? "Nessun messaggio in arrivo. Le richieste di servizio e le risposte dei partner arrivano qui."
              : folder === "dept"
                ? "Nessuna conversazione nei reparti. Qui arrivano i messaggi che un partner indirizza a un reparto, finché qualcuno li prende in carico."
              : folder === "general"
                ? "Nessuna conversazione da assegnare: qui arrivano i messaggi dei partner che nessuno del team segue ancora."
                : folder === "private"
                  ? "Nessuna conversazione privata. Aprendo una conversazione puoi renderla privata: la vedrai solo tu."
                  : "Nessuna conversazione in questa cartella."}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-gr-sand overflow-hidden rounded-2xl border border-gr-line bg-white">
          {rows.map((r) => {
            const names = (r.participants ?? []).map((p) => p.name).join(", ") || "Solo tu";
            return (
              <li key={r.thread_id}>
                <Link href={`${base}/${r.thread_id}`} className={`flex gap-3 px-4 py-3 hover:bg-gr-paper-2 ${r.unread ? "bg-[#fffdf7]" : ""}`}>
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${r.unread ? "bg-gr-accent-strong" : "bg-transparent"}`} aria-label={r.unread ? "Non letto" : undefined} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${r.unread ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}>
                        {names}
                        {r.messages_count > 1 && <span className="ml-1 font-normal text-slate-400">({r.messages_count})</span>}
                      </span>
                      <span className={`shrink-0 text-xs ${r.unread ? "font-semibold text-slate-800" : "text-slate-500"}`}>{mailDate(r.last_message_at)}</span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      {r.order_id && <span className="shrink-0 rounded bg-gr-cream px-1.5 text-[11px] font-semibold uppercase text-gr-accent-deep">Ordine</span>}
                      {team && r.handed_to_me && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#fff0cf] px-1.5 text-[11px] font-semibold text-gr-accent-deep"><Hand size={11} /> Passata a te</span>}
                      {team && r.is_private && <span className="inline-flex shrink-0 items-center gap-1 rounded bg-gr-primary px-1.5 text-[11px] font-semibold text-white"><Lock size={10} /> Privata</span>}
                      {team && !r.assignee_id && !r.department && <span className="shrink-0 rounded border border-gr-line px-1.5 text-[11px] font-semibold text-slate-600">Generale</span>}
                      {team && !r.assignee_id && r.department && <span className="shrink-0 rounded bg-[#e8eef6] px-1.5 text-[11px] font-semibold text-gr-primary">Reparto {departmentLabel(r.department)}</span>}
                      {team && r.assignee_id && r.assignee_id !== ctx?.userId && <span className="max-w-[9rem] shrink-0 truncate rounded bg-slate-100 px-1.5 text-[11px] font-medium text-slate-600">→ {r.assignee_name ?? "collega"}</span>}
                      <span className={`truncate text-sm ${r.unread ? "font-semibold text-gr-primary" : "text-gr-primary"}`}>{r.subject}</span>
                      {r.has_attachments && <Paperclip size={13} className="shrink-0 text-slate-400" />}
                      {r.starred && <Star size={13} className="shrink-0 fill-gr-accent-strong text-gr-accent-strong" />}
                    </span>
                    <span className="block truncate text-sm text-slate-500">{r.last_author ? `${r.last_author}: ` : ""}{r.last_snippet}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {(page > 0 || more) && (
        <div className="mt-3 flex justify-between text-sm">
          {page > 0 ? <Link href={href(folder, page - 1)} className="underline">← Più recenti</Link> : <span />}
          {more && <Link href={href(folder, page + 1)} className="underline">Meno recenti →</Link>}
        </div>
      )}
    </div>
  );
}
