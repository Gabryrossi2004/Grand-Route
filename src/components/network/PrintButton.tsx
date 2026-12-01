"use client";

import { Printer } from "lucide-react";

// «Stampa o salva PDF»: apre la finestra di stampa del telefono o del computer (da lì si può anche salvare in PDF)
export default function PrintButton({ label = "Stampa / Salva PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#e6d7bb] bg-white px-4 text-sm font-semibold text-[#233c5e] transition hover:bg-[#faf3e6] active:scale-[0.97] print:hidden"
    >
      <Printer size={16} aria-hidden /> {label}
    </button>
  );
}
