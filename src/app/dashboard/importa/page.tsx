import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ImportClients from "@/components/import/ImportClients";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(IMPORT_TEXTS)).t("title") };
}

// Importazione da altri programmi: clienti da Excel o CSV
export default async function ImportPage() {
  const { t } = await getProTexts(IMPORT_TEXTS);
  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/dashboard/clients" className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} aria-hidden /> {t("backClients")}
      </Link>
      <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      <p className="mb-6 mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{t("intro")}</p>
      <ImportClients />
    </div>
  );
}
