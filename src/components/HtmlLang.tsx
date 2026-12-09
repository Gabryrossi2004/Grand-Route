"use client";

import { useEffect } from "react";

// Mette la lingua del gestionale sull'<html> (lettori di schermo, sillabazione, traduttori del browser);
// uscendo dal gestionale torna quella di prima.
export default function HtmlLang({ lang }: { lang: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const before = root.lang;
    root.lang = lang;
    return () => {
      root.lang = before;
    };
  }, [lang]);
  return null;
}
