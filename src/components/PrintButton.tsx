"use client";

export default function PrintButton({ label = "Stampa / Salva come PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden rounded-md bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark"
    >
      {label}
    </button>
  );
}
