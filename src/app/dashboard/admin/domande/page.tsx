import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { adminAnswerHelp, adminCloseHelp, adminDeleteFaq } from "@/lib/actions/help";
import { adminTeachPhrase } from "@/lib/actions/zefiroLearn";
import { localizedTourSteps } from "@/lib/tour";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";
import type { TFn } from "@/lib/i18n/texts";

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
type Phrase = { say: string; means: string | null; status: "new" | "taught"; times: number };
type Faq = { id: string; question: string; answer: string; uses: number };

const TABS = [
  ["attesa", "qTabWaiting"],
  ["idee", "qTabIdeas"],
  ["zefiro", "qTabZefiro"],
  ["team", "qTabTeam"],
  ["faq", "qTabFaq"],
  ["frasi", "qTabPhrases"],
] as const;
type T = TFn<typeof ADMIN_TEXTS>;

// I nomi delle pagine, per leggere le statistiche: gli id dei viaggi e dei clienti diventano «:id»
const PAGE_NAMES: [RegExp, Parameters<T>[0]][] = [
  [/^\/dashboard\/trips\/new/, "pgNewTrip"],
  [/^\/dashboard\/trips\/[^/]+/, "pgTrip"],
  [/^\/dashboard\/trips/, "pgTrips"],
  [/^\/dashboard\/clients\/new/, "pgNewClient"],
  [/^\/dashboard\/clients\/[^/]+/, "pgClient"],
  [/^\/dashboard\/clients/, "pgClients"],
  [/^\/dashboard\/operativo/, "pgOps"],
  [/^\/dashboard\/suppliers/, "pgSuppliers"],
  [/^\/dashboard\/ordini/, "pgOrders"],
  [/^\/dashboard\/posta/, "pgMail"],
  [/^\/dashboard\/messages/, "pgMessages"],
  [/^\/dashboard\/mappamondo/, "pgAtlas"],
  [/^\/dashboard\/library/, "pgLibrary"],
  [/^\/dashboard\/community/, "pgCommunity"],
  [/^\/dashboard\/team|^\/dashboard\/interni|^\/dashboard\/registro/, "pgTeam"],
  [/^\/dashboard\/settings/, "pgSettings"],
  [/^\/dashboard\/?$/, "pgHome"],
];
function whereFn(t: T, lang: "it" | "en") {
  const stepTitles = Object.fromEntries(localizedTourSteps(undefined, lang).map((s) => [s.id, s.title]));
  const pageName = (p: string | null) => {
    if (!p) return "—";
    const key = PAGE_NAMES.find(([re]) => re.test(p))?.[1];
    return key ? t(key) : p;
  };
  return (q: Q): string => {
    if (q.context?.startsWith("giro: ")) {
      const id = q.context.slice(6);
      return id === "fine" ? t("qTourEnd") : `${t("qTour")} · ${stepTitles[id] ?? id}`;
    }
    return pageName(q.page);
  };
}
// fuori dal componente: il calcolo dell'ora non fa parte del disegno della pagina
function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export default async function AdminHelp({ searchParams }: { searchParams: Promise<{ s?: string; frase?: string }> }) {
  const { s = "attesa", frase } = await searchParams;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, lang, locale } = await getProTexts(ADMIN_TEXTS);
  const where = whereFn(t, lang);
  const date = (iso: string) => new Date(iso).toLocaleString(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

  const since = daysAgo(90);
  const [{ data, error }, { data: faqData }] = await Promise.all([
    supabase.from("help_questions").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(1000),
    supabase.from("help_faq").select("id, question, answer, uses").order("uses", { ascending: false }),
  ]);
  const phrases = s === "frasi" ? await supabase.from("zefiro_phrases").select("say, means, status, times").neq("status", "ignored").order("times", { ascending: false }).order("last_seen", { ascending: false }).limit(300) : null;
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
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-1 text-3xl font-medium text-gr-primary">{t("qTitle")}</h1>
      <p className="mb-6 text-base text-slate-600">
        {t("qIntro")}
      </p>

      {error ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0081" })}</p>
      ) : (
        <>
          <section className="mb-8 grid gap-4 lg:grid-cols-[2fr_1fr]">
            <div className="rounded-2xl border border-gr-line bg-white p-5">
              <h2 className="mb-3 text-lg font-medium text-gr-primary">{t("qWhere")}</h2>
              {places.length === 0 ? (
                <p className="text-sm text-slate-500">{t("qNoneYet")}</p>
              ) : (
                <ul className="space-y-2">
                  {places.map(([name, n]) => (
                    <li key={name} className="text-sm">
                      <div className="mb-0.5 flex justify-between gap-3 text-slate-700">
                        <span className="truncate">{name}</span>
                        <span className="tabular-nums text-slate-500">{n}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-gr-sand">
                        <div className="h-full rounded-full bg-gr-primary" style={{ width: `${(n / maxPlace) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <Stat value={questions.length} label={t("qStatCount")} />
              <Stat value={byZefiro} label={t("qStatSolved")} />
              <Stat value={voted.length ? `${Math.round((useful / voted.length) * 100)}%` : "—"} label={t("qStatUseful", { n: voted.length })} />
              <Stat value={cost.toLocaleString(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 2 })} label={t("qStatCost")} />
            </div>
          </section>

          <div className="mb-5 flex flex-wrap gap-2">
            {TABS.map(([k, l]) => (
              <Link
                key={k}
                href={`/dashboard/admin/domande?s=${k}`}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${s === k ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}
              >
                {t(l)}
                {k === "attesa" && count.attesa > 0 ? ` (${count.attesa})` : ""}
                {k === "idee" && count.idee > 0 ? ` (${count.idee})` : ""}
              </Link>
            ))}
          </div>

          {phrases ? (
            phrases.error ? (
              <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0118" })}</p>
            ) : (
              <Phrases list={(phrases.data as Phrase[]) ?? []} problem={frase === "no"} t={t} />
            )
          ) : s === "faq" ? (
            faqs.length === 0 ? (
              <p className="text-slate-500">{t("qFaqEmpty")}</p>
            ) : (
              <div className="grid gap-3">
                {faqs.map((f) => (
                  <article key={f.id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
                    <p className="font-medium text-gr-primary">{f.question}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{f.answer}</p>
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-500">
                      <span>{f.uses === 1 ? t("qUsedOnce") : t("qUsedN", { n: f.uses })}</span>
                      <form action={adminDeleteFaq}>
                        <input type="hidden" name="id" value={f.id} />
                        <button className="font-semibold text-[#b0413e] underline">{t("qRemove")}</button>
                      </form>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : list.length === 0 ? (
            <p className="text-slate-500">{t("qEmptyList")}</p>
          ) : (
            <div className="grid gap-3">
              {list.map((q) => (
                <article key={q.id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
                  <p className="text-xs text-slate-500">
                    <strong className="text-gr-primary">{q.asker_name || t("qUser")}</strong> · {where(q)} · {date(q.created_at)}
                    {q.kind === "idea" && <span className="ml-1 rounded-full bg-gr-sand px-2 py-0.5 font-semibold text-gr-muted">{t("qIdea")}</span>}
                  </p>
                  <p className="mt-2 whitespace-pre-line text-[15px] text-slate-900">{q.question}</p>
                  {q.zefiro_answer && (
                    <div className="mt-2 rounded-xl bg-gr-cream p-3 text-sm text-slate-700">
                      <p className="mb-0.5 text-xs font-semibold text-gr-muted">
                        {q.zefiro_source === "faq" ? t("qZefiroFaq") : t("qZefiroAi")}
                        {q.helpful === true && t("qHelpful")}
                        {q.helpful === false && t("qNotEnough")}
                        {q.status === "in_attesa" && q.helpful === null && t("qUnsure")}
                      </p>
                      <p className="whitespace-pre-line">{q.zefiro_answer}</p>
                    </div>
                  )}
                  {q.admin_answer && (
                    <div className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                      <p className="mb-0.5 text-xs font-semibold">{t("qTeamAnswer")} · {q.answered_at ? date(q.answered_at) : ""}</p>
                      <p className="whitespace-pre-line">{q.admin_answer}</p>
                    </div>
                  )}
                  {q.status !== "chiusa" && (
                    <details className="mt-3" open={q.status === "in_attesa"}>
                      <summary className="cursor-pointer text-sm font-semibold text-gr-primary">{q.admin_answer ? t("qAnswerAgain") : q.kind === "idea" ? t("qAnswerIdea") : t("qAnswer")}</summary>
                      <form action={adminAnswerHelp} className="mt-2 grid gap-2">
                        <input type="hidden" name="id" value={q.id} />
                        <textarea name="answer" required rows={4} maxLength={3000} defaultValue={q.admin_answer ?? ""} placeholder={t("qAnswerPh")} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent" />
                        {q.kind === "domanda" && (
                          <div className="rounded-xl border border-gr-line p-3">
                            <label className="flex items-center gap-2 text-sm text-slate-700">
                              <input type="checkbox" name="teach" defaultChecked className="h-4 w-4 accent-gr-primary" /> {t("qTeach")}
                            </label>
                            <input name="faq_question" defaultValue={q.question.slice(0, 300)} maxLength={300} aria-label={t("qFaqAria")} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-gr-accent" />
                            <p className="mt-1 text-xs text-slate-500">{t("qFaqHint")}</p>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button className="rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white">{t("qSend")}</button>
                        </div>
                      </form>
                      <form action={adminCloseHelp} className="mt-2">
                        <input type="hidden" name="id" value={q.id} />
                        <button className="text-xs font-semibold text-slate-500 underline">{t("qArchive")}</button>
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

function Phrases({ list, problem, t }: { list: Phrase[]; problem: boolean; t: T }) {
  const fresh = list.filter((p) => p.status === "new");
  const taught = list.filter((p) => p.status === "taught");
  const times = (n: number) => (n === 1 ? t("phOnce") : t("phTimes", { n }));
  return (
    <div className="grid gap-3">
      <p className="text-sm text-slate-600">{t("phIntro")}</p>
      {problem && <p role="alert" className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("phNo")}</p>}
      {fresh.length === 0 && <p className="text-slate-500">{t("qEmptyList")}</p>}
      {fresh.map((p) => (
        <form key={p.say} action={adminTeachPhrase} aria-label={p.say} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
          <input type="hidden" name="say" value={p.say} />
          <p className="font-medium text-gr-primary">«{p.say}» <span className="text-xs font-normal text-slate-500">{times(p.times)}</span></p>
          <label className="mt-2 block text-xs text-slate-600">
            {t("phMeans")}
            <input name="means" defaultValue={p.means ?? ""} maxLength={80} autoComplete="off" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-gr-accent" />
          </label>
          <div className="mt-2 flex items-center gap-3">
            <button name="what" value="taught" className="rounded-full bg-gr-primary px-4 py-1.5 text-sm font-semibold text-white">{t("phTeach")}</button>
            <button name="what" value="ignored" className="text-xs font-semibold text-slate-500 underline">{t("phIgnore")}</button>
          </div>
        </form>
      ))}
      <h2 className="mt-4 text-lg font-medium text-gr-primary">{t("phTaught", { n: taught.length })}</h2>
      {taught.map((p) => (
        <form key={p.say} action={adminTeachPhrase} aria-label={p.say} className="flex items-center justify-between gap-3 rounded-2xl border border-gr-line bg-white px-4 py-3 text-sm">
          <input type="hidden" name="say" value={p.say} />
          <span className="text-slate-800">«{p.say}» → «{p.means}»</span>
          <button name="what" value="new" className="text-xs font-semibold text-[#b0413e] underline">{t("qRemove")}</button>
        </form>
      ))}
    </div>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-xl border border-gr-line bg-white p-4">
      <p className="text-2xl font-semibold text-gr-primary">{value}</p>
      <p className="text-xs text-slate-600">{label}</p>
    </div>
  );
}
