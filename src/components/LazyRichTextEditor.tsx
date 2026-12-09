"use client";

import dynamic from "next/dynamic";
import { useTexts } from "@/components/I18nProvider";
import { EDITOR_BITS_TEXTS } from "./editorBits.texts";

function EditorLoading() {
  const t = useTexts(EDITOR_BITS_TEXTS);
  return <div className="h-28 animate-pulse rounded-md border border-slate-200 bg-slate-50" role="status" aria-label={t("loadingEditor")} />;
}

// L'editor di testo (circa 440 KB) si scarica solo quando serve davvero: aprendo un viaggio senza modificarlo non pesa sulla pagina.
const LazyRichTextEditor = dynamic(() => import("@/components/RichTextEditor"), {
  ssr: false,
  loading: () => <EditorLoading />,
});

export default LazyRichTextEditor;
