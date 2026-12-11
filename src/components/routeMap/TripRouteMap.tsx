"use client";

import { useEffect, useRef, useState } from "react";
import { useTexts } from "@/components/I18nProvider";
import { getTripRoute } from "@/lib/actions/tripRoute";
import type { RouteStop } from "@/lib/destinationInfo";
import { ROUTE_MAP_TEXTS } from "./TripRouteMap.texts";

// Mappa interattiva del percorso: tappe numerate nell'ordine dei giorni, unite da una linea.
// Si apre con un tasto: solo allora si cercano le località e si scarica la libreria della mappa.
export default function TripRouteMap({ tripId, destination, color = "#233c5e" }: { tripId: string; destination: string | null; color?: string }) {
  const t = useTexts(ROUTE_MAP_TEXTS);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "empty" | "failed">("idle");
  const [stops, setStops] = useState<RouteStop[]>([]);
  const box = useRef<HTMLDivElement>(null);

  const dayLabel = (s: RouteStop) => (s.firstDay === s.lastDay ? t("dayOne", { n: s.firstDay }) : t("dayRange", { from: s.firstDay, to: s.lastDay }));

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (state === "ready" || state === "loading") return;
    setState("loading");
    try {
      const route = await getTripRoute(tripId, destination);
      setStops(route);
      setState(route.length ? "ready" : "empty");
    } catch {
      setState("failed");
    }
  }

  useEffect(() => {
    if (!open || state !== "ready" || !box.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    import("./leafletRouteMap")
      .then(({ drawRouteMap }) => {
        if (cancelled || !box.current) return;
        cleanup = drawRouteMap(box.current, stops, { color, credits: t("credits"), label: dayLabel });
      })
      .catch(() => setState("failed"));
    return () => {
      cancelled = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- si ridisegna solo quando cambiano tappe o apertura
  }, [open, state, stops, color]);

  return (
    <section className="print:hidden">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
          <path d="M9 4v14M15 6v14" />
        </svg>
        {open ? t("close") : t("open")}
      </button>
      {open && (
        <div className="mt-3">
          {state === "loading" && <p className="text-sm text-slate-500">{t("loading")}</p>}
          {state === "empty" && <p className="text-sm text-slate-500">{t("empty")}</p>}
          {state === "failed" && <p className="text-sm text-red-600">{t("failed")}</p>}
          {state === "ready" && (
            <>
              <div ref={box} className="h-80 w-full overflow-hidden rounded-xl border border-slate-200 sm:h-96" />
              <ol className="mt-3 flex flex-wrap gap-2 text-sm">
                {stops.map((s, i) => (
                  <li key={`${s.place}-${s.firstDay}`} className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold text-white" style={{ background: color }}>
                      {i + 1}
                    </span>
                    <span className="font-medium">{s.place}</span>
                    <span className="text-slate-500">{dayLabel(s)}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-xs text-slate-500">{t("hint")}</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
