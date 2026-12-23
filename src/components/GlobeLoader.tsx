"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { useTexts } from "@/components/I18nProvider";
import { GLOBE_TEXTS } from "@/components/atlas.texts";
import type TravelGlobeType from "@/components/TravelGlobe";

function GlobeLoading() {
  const t = useTexts(GLOBE_TEXTS);
  return <div className="grid aspect-square w-full place-items-center rounded-3xl bg-[#13233c] text-sm text-white/80">{t("loading")}</div>;
}

// Il globo (three.js + confini dei paesi) si scarica solo su questa pagina, non nel resto del sito
const TravelGlobe = dynamic(() => import("@/components/TravelGlobe"), {
  ssr: false,
  loading: GlobeLoading,
});

export default function GlobeLoader(props: ComponentProps<typeof TravelGlobeType>) {
  return <TravelGlobe {...props} />;
}
