"use client";

import { useEffect } from "react";
import { ZEFIRO_ACTION_EVENT, type ZefiroAction } from "@/components/ZefiroFloating";

// La barra di Zefiro porta qui con «?zefiro=trip-translate» (e simili): si avvia lo strumento richiesto, una sola volta.
const ALLOWED: ZefiroAction[] = ["trip-translate", "trip-review", "trip-suggest", "trip-checklist", "trip-describe", "trip-edit", "trip-photos", "trip-hotels"];

export default function ZefiroAutoAction() {
  useEffect(() => {
    const url = new URL(window.location.href);
    const wanted = url.searchParams.get("zefiro") as ZefiroAction | null;
    if (!wanted || !ALLOWED.includes(wanted)) return;
    const timer = window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent<ZefiroAction>(ZEFIRO_ACTION_EVENT, { detail: wanted }));
      url.searchParams.delete("zefiro");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash); // un aggiornamento della pagina non lo riavvia
    }, 250);
    return () => window.clearTimeout(timer);
  }, []);
  return null;
}
