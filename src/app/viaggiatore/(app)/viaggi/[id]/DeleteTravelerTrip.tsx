"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { useTexts } from "@/components/I18nProvider";
import { deleteTravelerTrip } from "../../../actions";
import { DELETE_TRIP_TEXTS } from "./DeleteTravelerTrip.texts";

export default function DeleteTravelerTrip({ tripId }: { tripId: string }) {
  const t = useTexts(DELETE_TRIP_TEXTS);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="text-right">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm(t("confirm"))) return;
          start(async () => {
            const res = await deleteTravelerTrip(tripId);
            if (res?.error) setError(res.error);
          });
        }}
        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
      >
        <Trash2 size={13} /> {pending ? t("deleting") : t("remove")}
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
