import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ImportClients from "@/components/import/ImportClients";
import ImportTrips from "@/components/import/ImportTrips";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import { IMPORT_TRIPS_TEXTS } from "@/components/import/importTrips.texts";
import { getProTexts } from "@/lib/i18n/server";

export async function generateMetadata() {
  return { title: (await getProTexts(IMPORT_TEXTS)).t("title") };
}

// Importazione da altri programmi: clienti (Excel, CSV) e viaggi (Word, PDF, Excel, CSV, calendario)
export default async function ImportPage({ searchParams }: { searchParams: Promise<{ cosa?: string }> }) {
  const [{ t }, { t: tt }, { cosa }] = await Promise.all([getProTexts(IMPORT_TEXTS), getProTexts(IMPORT_TRIPS_TEXTS), searchParams]);
  const trips = cosa === "viaggi";
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={trips ? "/dashboard/trips" : "/dashboard/clients"} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-gr-primary">
        <ArrowLeft size={14} aria-hidden /> {trips ? tt("backTrips") : t("backClients")}
      </Link>
      <h1 className="text-3xl font-medium tracking-tight text-gr-primary">{t("title")}</h1>
      <p className="mb-5 mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{t("intro")}</p>
      <nav aria-label={t("title")} className="mb-4 inline-flex rounded-full border border-gr-line bg-white p-1 text-sm">
        {([["/dashboard/importa", tt("tabClients"), !trips], ["/dashboard/importa?cosa=viaggi", tt("tabTrips"), trips]] as const).map(([href, label, on]) => (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`rounded-full px-4 py-1.5 font-medium ${on ? "bg-gr-primary text-white" : "text-slate-600 hover:bg-gr-cream"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {trips ? <ImportTrips /> : <ImportClients />}
    </div>
  );
}
