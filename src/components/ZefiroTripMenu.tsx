"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, ClipboardCheck, Hotel, Images, Languages, ListPlus, ListTodo, PencilLine, TextCursorInput, Wand2 } from "lucide-react";
import AssistantIcon from "@/components/AssistantIcon";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { triggerZefiroAction, type ZefiroAction } from "@/components/ZefiroFloating";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

// Le stesse azioni del personaggio, a portata di clic nell'intestazione dell'itinerario
// (utili anche se Zefiro è nascosto).
export default function ZefiroTripMenu({ hasContent }: { hasContent: boolean }) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const run = (action: ZefiroAction) => {
    setOpen(false);
    triggerZefiroAction(action);
  };
  const item = "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-gr-sand-2";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-gr-accent/60 bg-gr-cream/90 px-3.5 py-2 text-sm font-semibold text-gr-primary transition hover:bg-gr-sand"
      >
        <AssistantIcon size={18} />
        {ASSISTANT_NAME}
        <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-gr-line bg-gr-cream p-1.5 shadow-lg">
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-generate")}>
            <Wand2 size={16} className="shrink-0" />
            <span>
              {hasContent ? t("generateMore") : t("generate")}
              <span className="block text-[11px] font-normal text-slate-500">{t("madeWithAi")}</span>
            </span>
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-proposals")}>
            <BookOpen size={16} className="shrink-0 text-emerald-700" />
            <span>
              {t("proposals")}
              <span className="block text-[11px] font-normal text-slate-500">{t("proposalsHint")}</span>
            </span>
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-edit")}>
            <PencilLine size={16} /> {t("edit")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-suggest")}>
            <ListPlus size={16} /> {t("suggest")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-describe")}>
            <TextCursorInput size={16} /> {t("describe")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-photos")}>
            <Images size={16} /> {t("photos")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-hotels")}>
            <Hotel size={16} /> {t("hotels")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-checklist")}>
            <ListTodo size={16} /> {t("checklist")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-review")}>
            <ClipboardCheck size={16} /> {t("review")}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run("trip-translate")}>
            <Languages size={16} /> {t("translate")}
          </button>
        </div>
      )}
    </div>
  );
}
