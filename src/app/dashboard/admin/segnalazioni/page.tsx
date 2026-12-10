import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { handleReport } from "@/lib/actions/admin";
import { getProTexts } from "@/lib/i18n/server";
import { ADMIN_TEXTS } from "../admin.texts";

type R = {
  id: string; reason: string; note: string | null; created_at: string; handled: boolean; group_name: string | null;
  post_id: string | null; comment_id: string | null; content: string | null; author_name: string | null; reporter_name: string | null;
};
const REASONS = ["offensivo", "spam", "dati_personali", "falso", "altro"] as const;

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "aperte" } = await searchParams;
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_platform_admin");
  if (!isAdmin) notFound();
  const { t, locale } = await getProTexts(ADMIN_TEXTS);
  const reasonLabel = (r: string) => ((REASONS as readonly string[]).includes(r) ? t(`rr_${r}` as "rr_spam") : r);
  const { data, error } = await supabase.rpc("admin_reports", { p_handled: s === "gestite" });
  const rows = (data ?? []) as R[];

  return (
    <div>
      <Link href="/dashboard/admin" className="mb-4 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("back")}
      </Link>
      <h1 className="mb-4 text-3xl font-medium text-gr-primary">{t("rTitle")}</h1>
      <div className="mb-5 flex gap-2">
        {[["aperte", t("rOpen")], ["gestite", t("rHandled")]].map(([k, l]) => (
          <Link key={k} href={`/dashboard/admin/segnalazioni?s=${k}`} className={`rounded-full border px-4 py-1.5 text-sm font-medium ${s === k ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}>
            {l}
          </Link>
        ))}
      </div>
      {error && <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{t("needDb", { n: "0062" })}</p>}
      {!error && rows.length === 0 && <p className="text-slate-500">{t("rEmpty")}</p>}
      <div className="grid gap-3">
        {rows.map((r) => (
          <article key={r.id} className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">
              <strong className="text-gr-primary">{reasonLabel(r.reason)}</strong> · {t("rBy", { who: r.reporter_name ?? "—", group: r.group_name ?? "—" })} ·{" "}
              {new Date(r.created_at).toLocaleDateString(locale)}
            </p>
            <p className="mt-2 text-sm text-slate-600">{t("rAuthor", { who: r.author_name ?? "—", what: r.comment_id ? t("rComment") : t("rPost") })}</p>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-gr-cream p-3 text-sm text-slate-800">{r.content ?? t("rRemoved")}</p>
            {r.note && <p className="mt-2 text-sm italic text-slate-600">{t("rNote", { note: r.note })}</p>}
            <form action={handleReport} className="mt-3 flex flex-wrap gap-2">
              <input type="hidden" name="report_id" value={r.id} />
              {r.handled ? (
                <button name="action" value="riapri" className="rounded-full border border-gr-line px-4 py-2 text-sm font-semibold text-gr-primary">{t("rReopen")}</button>
              ) : (
                <>
                  <button name="action" value="gestita" className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">{t("rMark")}</button>
                  {r.content && <button name="action" value="rimuovi" className="rounded-full bg-[#b0413e] px-4 py-2 text-sm font-semibold text-white">{t("rRemove")}</button>}
                </>
              )}
            </form>
          </article>
        ))}
      </div>
    </div>
  );
}
