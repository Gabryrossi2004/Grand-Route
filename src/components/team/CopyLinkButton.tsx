"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

export default function CopyLinkButton({ link, label = "Copia il link" }: { link: string; label?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    } catch {
      window.prompt("Copia il link:", link);
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full border border-gr-line bg-white px-3 py-1.5 text-xs font-medium text-gr-primary transition hover:bg-gr-cream"
    >
      <Copy size={13} aria-hidden /> {done ? "Copiato!" : label}
    </button>
  );
}
