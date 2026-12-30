import { FileSpreadsheet } from "lucide-react";
import { excelHref } from "@/lib/office/links";

// Scarica un elenco in Excel. È un collegamento normale e non un <Link>: Next lo caricherebbe in anticipo, e qui preparerebbe il file a vuoto.
export default function ExcelLink({ list, label, className = "rounded-md px-4 py-2" }: { list: Parameters<typeof excelHref>[0]; label: string; className?: string }) {
  return (
    <a href={excelHref(list)} className={`inline-flex items-center gap-1.5 border border-gr-line bg-white text-sm font-medium text-gr-primary hover:bg-gr-cream ${className}`}>
      <FileSpreadsheet size={15} aria-hidden /> {label}
    </a>
  );
}
