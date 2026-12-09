"use client";

import { Printer } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { ORDERS_TEXTS } from "./orders.texts";

export default function PrintButton() {
  const t = useTexts(ORDERS_TEXTS);
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white print:hidden">
      <Printer size={16} /> {t("printPdf")}
    </button>
  );
}
