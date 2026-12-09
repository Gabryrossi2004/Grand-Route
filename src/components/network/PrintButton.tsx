"use client";

import { Printer } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { PARTNER_UI_TEXTS } from "@/components/network/collab.texts";

// «Stampa o salva PDF»: apre la finestra di stampa del telefono o del computer (da lì si può anche salvare in PDF)
export default function PrintButton({ label }: { label?: string }) {
  const t = useTexts(PARTNER_UI_TEXTS);
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gr-line bg-white px-4 text-sm font-semibold text-gr-primary transition hover:bg-gr-cream active:scale-[0.97] print:hidden"
    >
      <Printer size={16} aria-hidden /> {label ?? t("print")}
    </button>
  );
}
