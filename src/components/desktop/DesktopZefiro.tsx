"use client";

import { useSyncExternalStore } from "react";
import Zefiro from "@/components/Zefiro";
import { useTexts } from "@/components/I18nProvider";
import { desktopBridge, type DesktopBridge } from "./bridge";
import DesktopApp, { type DesktopProps } from "./DesktopApp";
import { DESKTOP_TEXTS } from "./desktop.texts";

const noStore = () => () => {};

// La pagina ha senso solo dentro al programma per Windows: nel browser lo dice e basta
export default function DesktopZefiro(props: DesktopProps) {
  const t = useTexts(DESKTOP_TEXTS);
  // undefined finché la pagina si sta caricando: sul server non si sa se siamo dentro al programma
  const bridge = useSyncExternalStore<DesktopBridge | null | undefined>(noStore, desktopBridge, () => undefined);
  if (bridge === undefined) return null;
  if (bridge === null)
    return (
      <main className="grid min-h-screen place-items-center bg-gr-cream p-6 text-center">
        <div className="max-w-sm">
          <Zefiro size={140} className="mx-auto" />
          <h1 className="mt-4 text-2xl text-gr-primary">{t("browserTitle")}</h1>
          <p className="mt-2 text-sm text-slate-600">{t("browserBody")}</p>
          <a href="/dashboard" className="mt-4 inline-flex rounded-full bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white">{t("openSite")}</a>
        </div>
      </main>
    );
  return <DesktopApp bridge={bridge} {...props} />;
}
