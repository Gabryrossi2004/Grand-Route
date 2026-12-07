"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { App } from "@capacitor/app";
import { isNativeApp } from "@/lib/nativeApp";
import { startNativePush } from "@/lib/nativePushClient";
import { connectNativePrint } from "@/lib/nativeShare";

const OUR_HOSTS = /(^|\.)grandroute\.it$/;
const LAUNCH_KEY = "gr-launch-url";

// Un link di Grand Route aperto con l'app (es. un viaggio condiviso, viaggi.grandroute.it/t/…): si va a quella pagina
function openLink(url: string, go: (path: string) => void) {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !OUR_HOSTS.test(u.hostname)) return;
    const path = `${u.pathname}${u.search}${u.hash}`;
    if (path !== `${window.location.pathname}${window.location.search}${window.location.hash}`) go(path);
  } catch {
    /* indirizzo non valido: si resta dove si è */
  }
}

// Solo dentro le app native: notifiche, link che aprono l'app e stampa. Nel browser non fa nulla.
export default function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.dataset.nativeApp = "1";
    connectNativePrint();
    const stopPush = startNativePush((url) => router.push(url));

    const go = (path: string) => router.push(path);
    // app aperta da un link: si segue una volta sola (non a ogni ricarica della pagina)
    void App.getLaunchUrl()
      .then((launch) => {
        if (!launch?.url) return;
        let seen: string | null = null;
        try {
          seen = sessionStorage.getItem(LAUNCH_KEY);
          sessionStorage.setItem(LAUNCH_KEY, launch.url);
        } catch {
          /* niente memoria: pazienza */
        }
        if (seen !== launch.url) openLink(launch.url, go);
      })
      .catch(() => {});
    // app già aperta e link toccato altrove
    const sub = App.addListener("appUrlOpen", ({ url }) => openLink(url, go));

    return () => {
      stopPush();
      void sub.then((s) => s.remove());
    };
  }, [router]);
  return null;
}
