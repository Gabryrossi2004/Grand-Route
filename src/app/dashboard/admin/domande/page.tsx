import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { adminAnswerHelp, adminCloseHelp, adminDeleteFaq } from "@/lib/actions/help";
import { agencyTourSteps } from "@/lib/tour";

type Q = {
  id: string;
  asker_name: string | null;
  page: string | null;
  context: string | null;
  kind: "domanda" | "idea";
  question: string;
  zefiro_answer: string | null;
  zefiro_source: "faq" | "ai" | null;
  status: "zefiro" | "in_attesa" | "risposta" | "chiusa";
  helpful: boolean | null;
  admin_answer: string | null;
  answered_at: string | null;
  ai_cost_eur: number | string;
  created_at: string;
};
type Faq = { id: string; question: string; answer: string; uses: number };

const TABS = [
  ["attesa", "Da rispondere"],
  ["idee", "Idee"],
  ["zefiro", "Risposte di Zefiro"],
  ["team", "Risposte del team"],
  ["faq", "Cosa sa Zefiro"],
] as const;

// I nomi delle pagine, per leggere le statistiche: gli id dei viaggi e dei clienti diventano «:id»
const PAGE_NAMES: [RegExp, string][] = [
  [/^\/dashboard\/trips\/new/, "Nuovo viaggio"],
  [/^\/dashboard\/trips\/[^/]+/, "Scheda del viaggio"],
  [/^\/dashboard\/trips/, "Viaggi"],
  [/^\/dashboard\/clients\/new/, "Nuovo cliente"],
  [/^\/dashboard\/clients\/[^/]+/, "Scheda del cliente"],
  [/^\/dashboard\/clients/, "Clienti"],
  [/^\/dashboard\/operativo/, "Operativo"],
  [/^\/dashboard\/suppliers/, "Fornitori"],
  [/^\/dashboard\/ordini/, "Ordini e fatture"],
  [/^\/dashboard\/posta/, "Posta"],
  [/^\/dashboard\/messages/, "Messaggi dei clienti"],
  [/^\/dashboard\/mappamondo/, "Atlante"],
  [/^\/dashboard\/library/, "Libreria"],
  [/^\/dashboard\/community/, "Community"],
  [/^\/dashboard\/team|^\/dashboard\/interni|^\/dashboard\/registro/, "Team"],
  [/^\/dashboard\/settings/, "Impostazioni"],
  [/^\/dashboard\/?$/, "Home"],
];
const pageName = (p: string | null) => (p ? (PAGE_NAMES.find(([re]) => re.test(p))?.[1] ?? p) : "—");
const stepTitles = Object.fromEntries(agencyTourSteps().map((s) => [s.id, s.title]));
function where(q: Q): string {
  if (q.context?.startsWith("giro: ")) {
    const id = q.context.slice(6);
    return id === "fine" ? "Giro guidato · fine" : `Giro guidato · ${stepTitles[id] ?? id}`;
  }
  return pageName(q.page);
}
// fuori dal componente: il calcolo dell'ora non fa parte del disegno della pagina
function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
const date = (iso: string) => new Date(iso).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

export default async function AdminHelp({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "attesa" } = await searchParams;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();

  const since = daysAgo(90);
  const [{ data, error }, { data: faqData }] = await Promise.all([
    supabase.from("help_questions").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
    supabase.from("help_faq").select("id, question, answer, uses").order("uses", { ascending: false }),
  ]);
  const all = (data ?? []) as Q[];
  const faqs = (faqData ?? []) as Faq[];

  const list =
    s === "idee"
      ? all.filter((q) => q.kind === "idea")
      : s === "zefiro"
        ? all.filter((q) => q.kind === "domanda" && q.status === "zefiro")
        : s === "team"
          ? all.filter((q) => q.status === "risposta" || q.status === "chiusa")
          : all.filter((q) => q.status === "in_attesa" && q.kind === "domanda");
  const count = {
    attesa: all.filter((q) => q.status === "in_attesa" && q.kind === "domanda").length,
    idee: all.filter((q) => q.kind === "idea" && q.status === "in_attesa").length,
  };

  // Statistiche degli ultimi 90 giorni: dove nascono i dubbi
  const questions = all.filter((q) => q.kind === "domanda");
  const byPlace = new Map<string, number>();
  for (const q of questions) byPlace.set(where(q), (byPlace.get(where(q)) ?? 0) + 1);
  const places = [...byPlace.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const maxPlace = places[0]?.[1] ?? 1;
  const voted = questions.filter((q) => q.helpful !== null && q.zefiro_answer);
  const useful = voted.filter((q) => q.helpful).length;
  const byZefiro = questions.filter((q) => q.zefiro_answer && q.status === "zefiro").length;
  const cost = all.reduce((t, q) => t + (Number(q.ai_cost_eur) || 0), 0);

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Amministrazione
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-[#233c5e]">Domande e idee degli utenti</h1>
      <p className="mb-6 text-base text-slate-600">
        Quello che chiedono a Zefiro mentre usano il sito. Quando rispondi puoi «insegnare» la risposta a Zefiro: la prossima volta risponde lui, gratis.
      </p>

      {error ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">Serve l&apos;aggiornamento del database 0081 (Supabase → SQL Editor).</p>
      ) : (
        <>
          <section className="mb-8 grid gap-4 lg:grid-cols-[2fr_1fr]">
            <div className="rounded-2xl border border-[#e6d7bb] bg-white p-5">
              <h2 className="mb-3 text-lg font-medium text-[#233c5e]">Dove nascono i dubbi (ultimi 90 giorni)</h2>
              {places.length === 0 ? (
                <p className="text-sm text-slate-500">Ancora nessuna domanda.</p>
              ) : (
                <ul className="space-y-2">
                  {places.map(([name, n]) => (
                    <li key={name} className="text-sm">
                      <div className="mb-0.5 flex justify-between gap-3 text-slate-700">
                        <span className="truncate">{name}</span>
                        <span className="tabular-nums text-slate-500">{n}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#f2e2c4]">
                        <div className="h-full rounded-full bg-[#233c5e]" style={{ width: `${(n / maxPlace) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <Stat value={questions.length} label="Domande in 90 giorni" />
              <Stat value={byZefiro} label="Risolte da Zefiro" />
              <Stat value={voted.length ? `${Math.round((useful / voted.length) * 100)}%` : "—"} label={`Risposte di Zefiro utili (${voted.length} voti)`} />
              <Stat value={cost.toLocaleString("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 2 })} label="Costo AI delle risposte" />
            </div>
          </section>

          <div className="mb-5 flex flex-wrap gap-2">
            {TABS.map(([k, l]) => (
              <Link
                key={k}
                href={`/dashboard/admin/domande?s=${k}`}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${s === k ? "border-[#233c5e] bg-[#233c5e] text-white" : "border-[#e6d7bb] bg-white text-[#233c5e]"}`}
              >
                {l}
                {k === "attesa" && count.attesa > 0 ? ` (${count.attesa})` : ""}
                {k === "idee" && count.idee > 0 ? ` (${count.idee})` : ""}
              </Link>
            ))}
          </div>

          {s === "faq" ? (
            faqs.length === 0 ? (
              <p className="text-slate-500">Zefiro non ha ancora risposte insegnate dal team: quando rispondi a una domanda, spunta «Insegnala a Zefiro».</p>
            ) : (
              <div className="grid gap-3">
                {faqs.map((f) => (
                  <article key={f.id} className="rounded-2xl border border-[#e6d7bb] bg-white p-4 shadow-sm">
                    <p className="font-medium text-[#233c5e]">{f.question}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{f.answer}</p>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                      <span>Usata {f.uses} {f.uses === 1 ? "volta" : "volte"}</span>
                      <form action={adminDeleteFaq}>
                        <input type="hidden" name="id" value={f.id} />
                        <button className="font-semibold text-[#b0413e] underline">Togli</button>
                      </form>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : list.length === 0 ? (
            <p className="text-slate-500">Niente in questa lista.</p>
          ) : (
            <div className="grid gap-3">
              {list.map((q) => (
                <article key={q.id} className="rounded-2xl border border-[#e6d7bb] bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">
                    <strong className="text-[#233c5e]">{q.asker_name || "Utente"}</strong> · {where(q)} · {date(q.created_at)}
                    {q.kind === "idea" && <span className="ml-1 rounded-full bg-[#f2e2c4] px-2 py-0.5 font-semibold text-[#756548]">idea</span>}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-[15px] text-slate-900">{q.question}</p>
                  {q.zefiro_answer && (
                    <div className="mt-2 rounded-xl bg-[#faf3e6] p-3 text-sm text-slate-700">
                      <p className="mb-0.5 text-xs font-semibold text-[#756548]">
                        Zefiro ({q.zefiro_source === "faq" ? "risposta del team" : "AI"})
                        {q.helpful === true && " · utile"}
                        {q.helpful === false && " · non è bastata"}
                        {q.status === "in_attesa" && q.helpful === null && " · non era sicuro"}
                      </p>
                      <p className="whitespace-pre-line">{q.zefiro_answer}</p>
                    </div>
                  )}
                  {q.admin_answer && (
                    <div className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                      <p className="mb-0.5 text-xs font-semibold">Risposta del team · {q.answered_at ? date(q.answered_at) : ""}</p>
                      <p className="whitespace-pre-line">{q.admin_answer}</p>
                    </div>
                  )}
                  {q.status !== "chiusa" && (
                    <details className="mt-3" open={q.status === "in_attesa"}>
                      <summary className="cursor-pointer text-sm font-semibold text-[#233c5e]">{q.admin_answer ? "Rispondi di nuovo" : q.kind === "idea" ? "Rispondi o ringrazia" : "Rispondi"}</summary>
                      <form action={adminAnswerHelp} className="mt-2 grid gap-2">
                        <input type="hidden" name="id" value={q.id} />
                        <textarea name="answer" required rows={4} maxLength={3000} defaultValue={q.admin_answer ?? ""} placeholder="Scrivi la risposta: arriva per email, notifica e in «Le mie domande»." className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#cda876]" />
                        {q.kind === "domanda" && (
                          <div className="rounded-xl border border-[#e6d7bb] p-3">
                            <label className="flex items-center gap-2 text-sm text-slate-700">
                              <input type="checkbox" name="teach" defaultChecked className="h-4 w-4 accent-[#233c5e]" /> Insegnala a Zefiro (la userà per tutti)
                            </label>
                            <input name="faq_question" defaultValue={q.question.slice(0, 300)} maxLength={300} aria-label="Domanda come la ricorderà Zefiro" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-[#cda876]" />
                            <p className="mt-1 text-xs text-slate-500">Scrivi la domanda in modo generico, senza nomi di clienti o dati personali.</p>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button className="rounded-full bg-[#233c5e] px-4 py-2 text-sm font-semibold text-white">Invia la risposta</button>
                        </div>
                      </form>
                      <form action={adminCloseHelp} className="mt-2">
                        <input type="hidden" name="id" value={q.id} />
                        <button className="text-xs font-semibold text-slate-500 underline">Archivia senza rispondere</button>
                      </form>
                    </details>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-[#e6d7bb] bg-white p-4">
      <p className="text-2xl font-semibold text-[#233c5e]">{value}</p>
      <p className="text-xs text-slate-600">{label}</p>
    </div>
  );
}
