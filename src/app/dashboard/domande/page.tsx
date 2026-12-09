import { createClient } from "@/lib/supabase/server";
import HelpAsk from "@/components/help/HelpAsk";
import { getProTexts } from "@/lib/i18n/server";
import { HELP_TEXTS } from "@/components/help/help.texts";

type Q = {
  id: string;
  kind: "domanda" | "idea";
  question: string;
  zefiro_answer: string | null;
  status: "zefiro" | "in_attesa" | "risposta" | "chiusa";
  admin_answer: string | null;
  answered_at: string | null;
  seen_at: string | null;
  created_at: string;
};

const fmt = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "long", timeZone: "Europe/Rome" });

// Le domande fatte a Zefiro e le risposte del team di Grand Route
export async function generateMetadata() {
  const { t } = await getProTexts(HELP_TEXTS);
  return { title: t("metaTitle") };
}

export default async function MyQuestions() {
  const { t, locale } = await getProTexts(HELP_TEXTS);
  const date = (iso: string) => fmt(iso, locale);
  const supabase = await createClient();
  const { data, error } = await supabase.from("help_questions").select("id, kind, question, zefiro_answer, status, admin_answer, answered_at, seen_at, created_at").order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as Q[];
  // aprendo la pagina, le risposte nuove diventano lette
  if (!error && rows.some((q) => q.status === "risposta" && !q.seen_at)) await supabase.rpc("help_mark_seen");

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm font-medium text-gr-muted">{t("account")}</p>
      <h1 className="mt-1 text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      <p className="mt-2 text-base text-slate-600">
        {t("intro")}
      </p>

      <div className="mt-5 grid gap-3">
        <HelpAsk collapsed={false} context="le mie domande" />
        <HelpAsk mode="idea" context="le mie domande" />
      </div>

      {error ? (
        <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needsDb")}</p>
      ) : rows.length > 0 ? (
        <ul className="mt-8 grid gap-3">
          {rows.map((q) => (
            <li key={q.id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[15px] font-medium text-slate-900">{q.question}</p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    q.status === "risposta"
                      ? !q.seen_at
                        ? "bg-gr-primary text-white"
                        : "bg-emerald-50 text-emerald-700"
                      : q.status === "in_attesa"
                        ? "bg-gr-sand text-gr-muted"
                        : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {q.status === "risposta" ? (!q.seen_at ? t("st_new") : t("st_team")) : q.status === "in_attesa" ? (q.kind === "idea" ? t("st_ideaSent") : t("st_toTeam")) : q.status === "chiusa" ? t("st_closed") : t("st_zefiro")}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{date(q.created_at)}</p>
              {q.zefiro_answer && q.status !== "in_attesa" && !q.admin_answer && <p className="mt-2 whitespace-pre-line rounded-xl bg-gr-cream p-3 text-sm text-slate-700">{q.zefiro_answer}</p>}
              {q.admin_answer && (
                <div className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
                  <p className="mb-0.5 text-xs font-semibold">{t("teamName")}{q.answered_at ? ` · ${date(q.answered_at)}` : ""}</p>
                  <p className="whitespace-pre-line">{q.admin_answer}</p>
                </div>
              )}
              {q.status === "in_attesa" && q.kind === "domanda" && <p className="mt-2 text-sm text-slate-500">{t("willReply")}</p>}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
