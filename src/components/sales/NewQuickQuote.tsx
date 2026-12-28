"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { QUICK_TEXTS } from "./quickQuote.texts";

// Apre una tabella vuota. Nel database nasce solo quando si scrive qualcosa: aprire e chiudere non lascia preventivi vuoti.
export default function NewQuickQuote() {
  const t = useTexts(QUICK_TEXTS);
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.push(`/dashboard/preventivi/rapidi/${crypto.randomUUID()}?nuovo=1`)}
      className="inline-flex items-center gap-2 rounded-lg bg-gr-primary px-6 py-3 text-base font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark"
    >
      <Plus size={18} aria-hidden /> {t("create")}
    </button>
  );
}
