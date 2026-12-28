import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import QuickQuoteEditor from "@/components/sales/QuickQuoteEditor";
import { QUICK_TEXTS } from "@/components/sales/quickQuote.texts";
import { getProTexts } from "@/lib/i18n/server";
import { fetchLetterhead } from "@/lib/letterhead";
import { readLines } from "@/lib/quickQuote";
import { createClient } from "@/lib/supabase/server";
import { getTeamContext } from "@/lib/team";

export async function generateMetadata() {
  const { t } = await getProTexts(QUICK_TEXTS);
  return { title: t("title") };
}

export default async function QuickQuotePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nuovo?: string }> }) {
  const [{ id }, { nuovo }, { t }, supabase, team] = await Promise.all([params, searchParams, getProTexts(QUICK_TEXTS), createClient(), getTeamContext()]);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const [{ data, error }, head] = await Promise.all([
    supabase.from("quick_quotes").select("title, client_name, notes, lines, rev").eq("id", id).eq("owner_id", team?.companyId ?? "").maybeSingle(),
    fetchLetterhead(supabase, team?.companyId ?? ""),
  ]);
  if (error) console.error("[preventivo rapido]", error.code, error.message);
  const q = data as { title: string; client_name: string; notes: string; lines: unknown; rev: string } | null;
  if (!q && !error && nuovo !== "1") notFound();

  return (
    <div>
      <Link href="/dashboard/preventivi/rapidi" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-gr-primary">
        <ArrowLeft size={16} aria-hidden /> {t("back")}
      </Link>
      <h1 className="mb-5 text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      {error ? (
        // senza sapere cosa c'è già non si apre una tabella vuota: si rischierebbe di scriverci sopra
        <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{t(error.code === "PGRST205" || error.code === "42P01" ? "notReady" : "loadError")}</p>
      ) : (
        <QuickQuoteEditor
          key={id}
          id={id}
          rev={q?.rev ?? null}
          head={head}
          initial={{ title: q?.title ?? "", client_name: q?.client_name ?? "", notes: q?.notes ?? "", lines: readLines(q?.lines) }}
        />
      )}
    </div>
  );
}
