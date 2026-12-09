"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import type { Trip } from "@/lib/types";
import Modal from "@/components/Modal";
import { deleteTrip } from "@/app/dashboard/trips/[id]/actions";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { TRIPS_TEXTS } from "@/app/dashboard/trips/trips.texts";

function dayCount(trip: Trip) {
  // I giorni veri dell'itinerario contano più delle date: valgono anche senza date
  if (trip.day_count && trip.day_count > 0) return trip.day_count;
  if (!trip.start_date || !trip.end_date) return null;
  const diff = Math.round((new Date(trip.end_date).getTime() - new Date(trip.start_date).getTime()) / 86400000) + 1;
  return diff > 0 ? diff : null;
}

function formatDateRange(trip: Trip, locale: string, tbc: string) {
  if (!trip.start_date) return tbc;
  const start = new Date(trip.start_date).toLocaleDateString(locale);
  if (!trip.end_date) return start;
  const end = new Date(trip.end_date).toLocaleDateString(locale);
  return `${start} – ${end}`;
}

const LONG_PRESS_MS = 550;

export default function TripCard({ trip, variantCount, assignee }: { trip: Trip; variantCount?: number; assignee?: string | null }) {
  const t = useTexts(TRIPS_TEXTS);
  const { locale } = useI18n();
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);

  const [deleteState, confirmDelete, deleting] = useActionState(async () => {
    const result = await deleteTrip(trip.id);
    return result ?? null;
  }, null);

  function openMenuAt(x: number, y: number) {
    setMenuPos({ x, y });
  }

  function startLongPress(e: React.TouchEvent) {
    const touch = e.touches[0];
    longPressTimer.current = setTimeout(() => {
      suppressClick.current = true;
      openMenuAt(touch.clientX, touch.clientY);
    }, LONG_PRESS_MS);
  }

  function cancelLongPress() {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }

  return (
    <>
      <Link
        href={`/dashboard/trips/${trip.id}`}
        onClick={(e) => {
          if (suppressClick.current) {
            e.preventDefault();
            suppressClick.current = false;
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          openMenuAt(e.clientX, e.clientY);
        }}
        onTouchStart={startLongPress}
        onTouchEnd={cancelLongPress}
        onTouchMove={cancelLongPress}
        className="group block overflow-hidden rounded-2xl border border-gr-line bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-gr-line hover:shadow-lg hover:shadow-slate-200/60"
      >
        <div className="relative h-36 overflow-hidden bg-gradient-to-br from-gr-sand to-gr-accent-pale">
          {trip.cover_image_url && (
            <Image
              src={trip.cover_image_url}
              alt=""
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              className="object-cover transition duration-300 group-hover:scale-[1.03]"
            />
          )}
          {dayCount(trip) && (
            <span className="absolute bottom-0 left-0 rounded-tr-xl bg-gr-primary px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white">
              {t(dayCount(trip) === 1 ? "day_one" : "day_other", { n: dayCount(trip) ?? 0 })}
            </span>
          )}
        </div>
        <div className="p-4">
          <div className="mb-1 flex items-center justify-between gap-2">
            <h3 className="text-lg font-medium text-gr-primary">{trip.title}</h3>
            {trip.is_published && (
              <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                {t("publishedOne")}
              </span>
            )}
          </div>
          {trip.destination && <p className="text-sm text-slate-500">{trip.destination}</p>}
          {assignee && <p className="mt-1 text-xs font-medium text-gr-accent-strong">{t("followedBy", { name: assignee })}</p>}
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {formatDateRange(trip, locale, t("datesTbc"))}
              {trip.code && <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] tracking-wider text-slate-600">{trip.code}</span>}
            </p>
            {variantCount != null && variantCount > 1 && (
              <span className="shrink-0 rounded-full bg-gr-sand px-2 py-0.5 text-[10px] font-semibold text-gr-muted">
                {t("variants", { n: variantCount })}
              </span>
            )}
          </div>
        </div>
      </Link>

      {menuPos && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuPos(null)} onContextMenu={(e) => e.preventDefault()} />
          <div
            style={{ top: menuPos.y, left: menuPos.x }}
            className="fixed z-50 min-w-[180px] rounded-lg border border-gr-line bg-white py-1 shadow-xl"
          >
            <button
              type="button"
              onClick={() => {
                setMenuPos(null);
                setConfirmOpen(true);
              }}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 size={15} /> {t("deleteTrip")}
            </button>
          </div>
        </>
      )}

      {confirmOpen && (
        <Modal title={t("deleteTitle")} onClose={() => setConfirmOpen(false)}>
          <p className="text-sm text-slate-600">
            {t("deleteA")}<strong>&quot;{trip.title}&quot;</strong>{t("deleteB")}
          </p>
          {deleteState?.error && (
            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{deleteState.error}</p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              {t("cancel")}
            </button>
            <form action={confirmDelete}>
              <button
                type="submit"
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? t("deleting") : t("confirmDelete")}
              </button>
            </form>
          </div>
        </Modal>
      )}
    </>
  );
}
