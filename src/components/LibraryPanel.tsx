"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Library } from "lucide-react";
import type { ActivityTemplate } from "@/lib/types";
import LibraryGrid from "@/components/LibraryGrid";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

export default function LibraryPanel({ templates }: { templates: ActivityTemplate[] }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t("openLibrary")}
        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-gr-line bg-white px-4 py-3 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 sm:sticky sm:top-20 sm:w-auto sm:flex-col sm:items-center sm:gap-2.5 sm:self-start sm:px-2.5 sm:py-5"
      >
        <ChevronLeft size={18} className="hidden sm:block" />
        <Library size={20} />
        <span className="text-sm font-medium sm:[writing-mode:vertical-rl]">{t("library")}</span>
      </button>
    );
  }

  return (
    <div className="flex max-h-[70vh] w-full shrink-0 flex-col overflow-y-auto rounded-xl border border-gr-line bg-white p-4 shadow-sm sm:sticky sm:top-20 sm:max-h-[calc(100vh-6rem)] sm:w-80 sm:self-start">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 font-medium text-slate-900">
          <Library size={16} /> {t("library")}
        </h3>
        <button
          type="button"
          onClick={() => setOpen(false)}
          title={t("closeLibrary")}
          className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronRight size={16} />
        </button>
      </div>
      <p className="mb-3 text-xs text-slate-500">
        {t("libraryIntro")}
      </p>
      <LibraryGrid templates={templates} compact />
    </div>
  );
}
