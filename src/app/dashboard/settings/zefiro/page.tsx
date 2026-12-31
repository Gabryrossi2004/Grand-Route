import { getProTexts } from "@/lib/i18n/server";
import { ARCHIVE_TEXTS } from "../settings.texts";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import AskMappamondo from "@/components/AskMappamondo";
import { loadArchive } from "@/lib/actions/zefiroArchive";
import { companyIdOf } from "@/lib/team";
import { createClient, getCachedUser } from "@/lib/supabase/server";
import { listKept } from "@/lib/webKept";
import KeptAnswers from "./KeptAnswers";
import ZefiroArchiveEditor from "./ZefiroArchiveEditor";

export async function generateMetadata() {
  const { t } = await getProTexts(ARCHIVE_TEXTS);
  return { title: t("title") };
}

const SOURCES = ["viaggio", "paese", "faq", "memoria", "mappamondo"] as const;

export default async function ZefiroArchivePage() {
  const user = await getCachedUser();
  const [data, kept] = await Promise.all([loadArchive(), user ? companyIdOf(user.id).then(async (owner) => listKept(await createClient(), owner)) : []]);
  const { t } = await getProTexts(ARCHIVE_TEXTS);
  const total = data.month.free + data.month.ai;
  const pct = total ? Math.round((data.month.free / total) * 100) : 0;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/settings" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} /> {t("settings")}
      </Link>
      <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      <p className="mt-1 text-sm text-slate-600">
        {t("intro")}
      </p>

      {!data.ready && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          {t("dbUpdate")}
        </p>
      )}

      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-gr-line bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-gr-accent-text">{t("monthFree")}</p>
          <p className="text-3xl font-semibold text-[#2f8a4f]">{data.month.free}</p>
        </div>
        <div className="rounded-2xl border border-gr-line bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-gr-accent-text">{t("withAi")}</p>
          <p className="text-3xl font-semibold text-gr-primary">{data.month.ai}</p>
        </div>
        <div className="rounded-2xl border border-gr-line bg-white p-4">
          <p className="text-xs uppercase tracking-wide text-gr-accent-text">{t("freeAnswers")}</p>
          <p className="text-3xl font-semibold text-gr-primary">{pct}%</p>
        </div>
      </section>
      {Object.keys(data.month.bySource).length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          {t("freeLabel")}{" "}
          {Object.entries(data.month.bySource)
            .map(([k, v]) => `${v} ${(SOURCES as readonly string[]).includes(k) ? t(`src_${k as (typeof SOURCES)[number]}`) : k}`)
            .join(" · ")}
        </p>
      )}

      <div className="mt-6">
        <AskMappamondo />
      </div>

      <KeptAnswers list={kept} />
      <ZefiroArchiveEditor ready={data.ready} faqs={data.faqs} memory={data.memory} />
    </div>
  );
}
