"use client";

import { useEffect } from "react";

// Colori scelti dall'agenzia (Impostazioni → Colori dell'agenzia, vedi src/lib/palettes.ts).
// Il layout li mette già sul contenitore del gestionale (niente sfarfallio al caricamento); qui li copiamo
// anche su <html>, così li prendono pure le finestre che si aprono sopra la pagina (galleria foto,
// calendario, benvenuto di Zefiro). All'uscita dal gestionale si tolgono.
export default function PaletteVars({ vars }: { vars: Record<string, string> | null }) {
  const key = vars ? JSON.stringify(vars) : "";
  useEffect(() => {
    if (!key) return;
    const entries = Object.entries(JSON.parse(key) as Record<string, string>);
    const root = document.documentElement;
    for (const [k, v] of entries) root.style.setProperty(k, v);
    return () => {
      for (const [k] of entries) root.style.removeProperty(k);
    };
  }, [key]);
  return null;
}
