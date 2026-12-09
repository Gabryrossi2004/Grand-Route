"use client";

import { useState } from "react";
import type { ActivityTemplate, PromptStyle } from "@/lib/types";
import type { AgencyItinerary } from "@/lib/actions/agencyItineraries";
import LibraryGrid from "@/components/LibraryGrid";
import PromptStyleGrid from "@/components/PromptStyleGrid";
import AgencyItineraryList from "@/components/AgencyItineraryList";
import { useTexts } from "@/components/I18nProvider";
import { LIBRARY_TEXTS } from "./library.texts";

type Tab = "blocchi" | "itinerari" | "stili";

export default function LibraryTabs({
  templates,
  styles,
  itineraries,
  itinerariesNotReady,
  trips,
  initialTab = "blocchi",
}: {
  templates: ActivityTemplate[];
  styles: PromptStyle[];
  itineraries: AgencyItinerary[];
  itinerariesNotReady: string | null;
  trips: { id: string; title: string; destination: string | null }[];
  initialTab?: Tab;
}) {
  const t = useTexts(LIBRARY_TEXTS);
  const [tab, setTab] = useState<Tab>(initialTab);
  const tabs: { id: Tab; label: string }[] = [
    { id: "blocchi", label: t("tabBlocks") },
    { id: "itinerari", label: `${t("tabItineraries")}${itineraries.length ? ` (${itineraries.length})` : ""}` },
    { id: "stili", label: t("tabStyles") },
  ];

  return (
    <div>
      <div className="mb-5 flex gap-1 border-b border-gr-line">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm font-medium transition ${
              tab === t.id ? "border-b-2 border-gr-primary text-gr-primary" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "blocchi" && <LibraryGrid templates={templates} />}
      {tab === "itinerari" && <AgencyItineraryList items={itineraries} notReady={itinerariesNotReady} trips={trips} />}
      {tab === "stili" && <PromptStyleGrid styles={styles} />}
    </div>
  );
}
