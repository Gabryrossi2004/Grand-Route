"use client";

import { useState, useTransition } from "react";
import { BookmarkPlus, CalendarPlus, Loader2, Pencil, Trash2 } from "lucide-react";
import SaveAsProposalDialog from "@/components/SaveAsProposalDialog";
import {
  createTripFromAgencyItinerary,
  deleteAgencyItinerary,
  updateAgencyItinerary,
  type AgencyItinerary,
} from "@/lib/actions/agencyItineraries";
import { useI18n, useTexts } from "@/components/I18nProvider";
import Bold from "@/lib/i18n/Bold";
import { LIBRARY_TEXTS } from "./library.texts";

const inputClass = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-gr-accent";

// Scheda «Itinerari» della Libreria: gli itinerari dell'agenzia, divisi per paese/regione
export default function AgencyItineraryList({
  items,
  notReady,
  trips,
}: {
  items: AgencyItinerary[];
  notReady: string | null;
  trips: { id: string; title: string; destination: string | null }[];
}) {
  const t = useTexts(LIBRARY_TEXTS);
  const { lang } = useI18n();
  const [picking, setPicking] = useState(false);
  const [tripId, setTripId] = useState("");
  const [dialogTrip, setDialogTrip] = useState<{ id: string; title: string; destination: string | null } | null>(null);

  const groups = new Map<string, { label: string; items: AgencyItinerary[] }>();
  for (const it of items) {
    const id = `${it.kind}:${it.place_key}`;
    if (!groups.has(id)) groups.set(id, { label: it.place_label, items: [] });
    groups.get(id)!.items.push(it);
  }
  const sorted = [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, lang));

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-gr-line bg-gr-cream/60 p-4 text-sm text-slate-700">
        <p>
          <Bold text={t("itinIntro")} />
        </p>
        {notReady ? (
          <p className="mt-2 font-medium text-amber-700">{notReady}</p>
        ) : !picking ? (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="mt-3 flex items-center gap-1.5 rounded-md bg-gr-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-gr-primary-dark"
          >
            <BookmarkPlus size={15} /> {t("addFromTrip")}
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select value={tripId} onChange={(e) => setTripId(e.target.value)} className={`${inputClass} max-w-md bg-white`}>
              <option value="">{t("chooseTrip")}</option>
              {trips.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.title}
                  {tr.destination ? ` · ${tr.destination}` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!tripId}
              onClick={() => setDialogTrip(trips.find((t) => t.id === tripId) ?? null)}
              className="rounded-md bg-gr-primary px-3 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50"
            >
              {t("continue")}
            </button>
            <button type="button" onClick={() => setPicking(false)} className="rounded-md px-3 py-2 text-sm text-slate-500 hover:bg-white">
              {t("cancel")}
            </button>
            {trips.length === 0 && <p className="w-full text-xs text-slate-500">{t("noTrips")}</p>}
          </div>
        )}
      </div>

      {!notReady && items.length === 0 && <p className="text-sm text-slate-500">{t("noItins")}</p>}

      {sorted.map((g) => (
        <section key={g.label}>
          <h3 className="mb-2 font-[family-name:var(--font-display)] text-lg font-semibold text-gr-primary">{g.label}</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {g.items.map((it) => (
              <ItineraryCard key={it.id} it={it} />
            ))}
          </div>
        </section>
      ))}

      {dialogTrip && (
        <SaveAsProposalDialog
          tripId={dialogTrip.id}
          tripTitle={dialogTrip.title}
          destination={dialogTrip.destination}
          countries={[]}
          onClose={() => {
            setDialogTrip(null);
            setPicking(false);
            setTripId("");
          }}
        />
      )}
    </div>
  );
}

function ItineraryCard({ it }: { it: AgencyItinerary }) {
  const t = useTexts(LIBRARY_TEXTS);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(it.title);
  const [description, setDescription] = useState(it.description ?? "");
  const [route, setRoute] = useState(it.route ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [creating, startCreate] = useTransition();
  const days = [...it.program.days].sort((a, b) => a.day_index - b.day_index);

  if (editing) {
    return (
      <article className="flex flex-col gap-2 rounded-2xl border border-gr-accent bg-white p-4">
        <input value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
        <input value={route} maxLength={600} onChange={(e) => setRoute(e.target.value)} className={inputClass} placeholder={t("route")} />
        <textarea value={description} rows={3} maxLength={2000} onChange={(e) => setDescription(e.target.value)} className={inputClass} placeholder={t("description")} />
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setEditing(false)} className="rounded-md px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-50">
            {t("cancel")}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await updateAgencyItinerary({ id: it.id, title, description, route });
                if (!res.ok) setError(res.error);
                else setEditing(false);
              })
            }
            className="rounded-md bg-gr-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60"
          >
            {pending ? t("savingShort") : t("save")}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-1 rounded-2xl border border-gr-line bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-gr-primary-ink">{it.title}</h4>
        <span className="shrink-0 rounded-full bg-gr-primary px-2.5 py-0.5 text-xs font-bold text-white">{t("days", { n: it.days })}</span>
      </div>
      {it.route && <p className="text-sm font-medium text-gr-accent-text">{it.route}</p>}
      {it.description && <p className="text-sm text-slate-600">{it.description}</p>}
      <details className="mt-1">
        <summary className="cursor-pointer text-xs font-medium text-emerald-700">{t("seeDays")}</summary>
        <ol className="mt-1.5 flex max-h-56 flex-col gap-1 overflow-y-auto text-xs text-slate-700">
          {days.map((d, i) => (
            <li key={i}>
              <span className="font-semibold">{t("dayN", { n: i + 1 })}</span>
              {d.title ? ` · ${d.title}` : ""}
              <span className="block text-slate-500">{d.activities.map((a) => a.title).join(" · ")}</span>
            </li>
          ))}
        </ol>
      </details>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={creating}
          onClick={() =>
            startCreate(async () => {
              setError(null);
              const res = await createTripFromAgencyItinerary(it.id);
              if (res?.error) setError(res.error);
            })
          }
          className="flex items-center gap-1.5 rounded-full border border-gr-primary px-3 py-1 text-xs font-semibold text-gr-primary hover:bg-gr-primary hover:text-white disabled:opacity-60"
        >
          {creating ? <Loader2 size={13} className="animate-spin" /> : <CalendarPlus size={13} />}
          {creating ? t("creatingTrip") : t("createTrip")}
        </button>
        <button type="button" onClick={() => setEditing(true)} className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100">
          <Pencil size={12} /> {t("edit")}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(t("confirmDelete", { title: it.title }))) return;
            start(async () => {
              const res = await deleteAgencyItinerary(it.id);
              if (!res.ok) setError(res.error);
            });
          }}
          className="flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          <Trash2 size={12} /> {t("delete")}
        </button>
      </div>
    </article>
  );
}
