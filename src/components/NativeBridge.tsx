"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isNativeApp } from "@/lib/nativeApp";
import { startNativePush } from "@/lib/nativePushClient";

// Solo dentro le app native: rinnova l'iscrizione alle notifiche e, quando si tocca una notifica, apre la pagina giusta.
// Nel browser non fa nulla.
export default function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!isNativeApp()) return;
    document.documentElement.dataset.nativeApp = "1";
    return startNativePush((url) => router.push(url));
  }, [router]);
  return null;
}
