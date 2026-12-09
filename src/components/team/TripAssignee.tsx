"use client";

import { useState, useTransition } from "react";
import { UserRound } from "lucide-react";
import { assignTrip } from "@/lib/actions/tripAssign";
import { useTexts } from "@/components/I18nProvider";
import { TRIP_FORMS_TEXTS } from "@/components/tripForms.texts";

// Chi del team segue questo viaggio
export default function TripAssignee({
  tripId,
  assignedTo,
  people,
  currentUserId,
}: {
  tripId: string;
  assignedTo: string | null;
  people: { id: string; name: string }[];
  currentUserId: string;
}) {
  const t = useTexts(TRIP_FORMS_TEXTS);
  const [value, setValue] = useState(assignedTo ?? "");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function save(next: string) {
    const before = value;
    setValue(next);
    setError(null);
    start(async () => {
      const res = await assignTrip(tripId, next || null);
      if ("error" in res) {
        setValue(before);
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex w-fit max-w-full flex-wrap items-center gap-2 rounded-2xl border border-gr-line bg-white px-4 py-2.5 text-sm shadow-sm">
      <UserRound size={16} className="text-gr-accent-strong" aria-hidden />
      <label htmlFor="trip-assignee" className="font-medium text-gr-primary">
        {t("followedBy")}
      </label>
      <select
        id="trip-assignee"
        value={value}
        disabled={pending}
        onChange={(e) => save(e.target.value)}
        className="rounded-full border border-gr-line bg-gr-cream px-3 py-1 text-sm text-gr-primary outline-none focus:border-gr-accent disabled:opacity-60"
      >
        <option value="">{t("nobody")}</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
            {p.id === currentUserId ? t("youSuffix") : ""}
          </option>
        ))}
      </select>
      {value !== currentUserId && (
        <button type="button" disabled={pending} onClick={() => save(currentUserId)} className="text-xs font-medium text-gr-primary hover:underline disabled:opacity-60">
          {t("illHandle")}
        </button>
      )}
      {error && <span className="w-full text-xs text-red-700">{error}</span>}
    </div>
  );
}
