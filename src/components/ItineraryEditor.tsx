"use client";

import DocumentVisibilityToggle from "@/components/DocumentVisibilityToggle";
import { memo, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { isExternalPhoto, thumbOf } from "@/lib/photoSrc";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useDndMonitor,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronsDown,
  ChevronsUp,
  ChevronUp,
  Copy,
  FileText,
  GripVertical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import type { Activity, ActivityPhoto, ActivityTemplate, TripDay, TripDocument } from "@/lib/types";
import { activityTypeLabel, activityTypes, detailFieldLabel, labelIn, visibleDetailEntries } from "@/lib/activityTypes";
import { fill, type TFn } from "@/lib/i18n/texts";
import { richTextClassName, toSafeHtml } from "@/lib/richText";
import { sanitizeHtml } from "@/lib/sanitize";
import DropzoneUpload from "@/components/DropzoneUpload";
import UploadForm from "@/components/UploadForm";
import ActivityForm from "@/components/ActivityForm";
import MiniDatePicker from "@/components/MiniDatePicker";
import Modal from "@/components/Modal";
import {
  addActivity,
  addDay,
  deleteActivityPhoto,
  deleteDocument,
  duplicateActivity,
  moveActivity,
  moveActivityToDay,
  rebaseTripDates,
  reorderActivities,
  saveActivityToLibrary,
  moveDayContent,
  updateActivity,
  updateDayTitle,
  renameActivity,
  saveDayBlock,
  uploadActivityPhoto,
  uploadDocument,
} from "@/app/dashboard/trips/[id]/actions";
import DateField from "@/components/DateField";
import SubmitButton from "@/components/SubmitButton";
import {
  deleteActivityNow,
  deleteDayNow,
  restoreActivity,
  restoreDay,
  type ActivitySnapshot,
  type DaySnapshot,
} from "@/lib/actions/itineraryDelete";
import RichTextEditor from "@/components/LazyRichTextEditor";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { ITINERARY_TEXTS } from "./ItineraryEditor.texts";

type ActivityWithPhotos = Activity & { activity_photos: ActivityPhoto[] };
type DayWithActivities = TripDay & { activities: ActivityWithPhotos[] };
type ActivityDocument = TripDocument & { signedUrl: string | null };
type UndoToast = {
  key: string;
  kind: "day" | "activity";
  id: string;
  label: string;
  state: "deleting" | "ready" | "undoing" | "error";
  snapshot?: ActivitySnapshot | DaySnapshot;
  undoRequested?: boolean;
  message?: string;
};

// Le attività si trascinano con un solo sistema (mouse, dito e tastiera):
// sopra un giorno dell'elenco a sinistra → si sposta in quel giorno; sopra un'altra attività → si riordina.
// "dock:" = la barra dei giorni che compare in basso durante il trascinamento (sempre a portata, anche con la pagina scorsa)
const DAY_DROP = "day:";
const DOCK_DROP = "dock:";
const isDayDrop = (id: unknown) => String(id).startsWith(DAY_DROP) || String(id).startsWith(DOCK_DROP);
const dayIdOfDrop = (id: unknown) => String(id).replace(/^(day|dock):/, "");
const collision: CollisionDetection = (args) => {
  const days = args.droppableContainers.filter((c) => isDayDrop(c.id));
  const overDay = pointerWithin({ ...args, droppableContainers: days });
  if (overDay.length) return overDay;
  return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => !isDayDrop(c.id)) });
};

function DockChip({ id, label, active }: { id: string; label: string; active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `${DOCK_DROP}${id}` });
  return (
    <div
      ref={setNodeRef}
      className={`shrink-0 whitespace-nowrap rounded-lg border-2 px-3 py-2 text-sm font-medium transition-colors ${
        isOver ? "border-sky-500 bg-sky-100 text-sky-900" : active ? "border-slate-300 bg-slate-100 text-slate-500" : "border-slate-200 bg-white text-slate-700"
      }`}
    >
      {label}
    </div>
  );
}

type MoveNote = { key: number; title: string; day: string; state: "moving" | "done" | "error"; message?: string };

// Lo stesso spostamento che fa il server (moveDayContent): il contenuto (attività, titolo, note) va nella nuova
// posizione e quelli in mezzo scalano; ogni posizione tiene il suo id, la sua data e il suo numero.
function withDayMove(list: DayWithActivities[], move: { from: string; to: string } | null): DayWithActivities[] {
  if (!move) return list;
  const from = list.findIndex((d) => d.id === move.from);
  const to = list.findIndex((d) => d.id === move.to);
  if (from < 0 || to < 0 || from === to) return list;
  const contents = list.map(({ title, notes, activities }) => ({ title, notes, activities }));
  const [moved] = contents.splice(from, 1);
  contents.splice(to, 0, moved);
  return list.map((day, i) => ({ ...day, ...contents[i] }));
}

function dayLabel(
  day: DayWithActivities,
  index: number,
  long: boolean,
  t: TFn<typeof ITINERARY_TEXTS>,
  locale: string,
) {
  if (!day.day_date) return fill(t("dayN"), { n: index + 1 });
  return new Date(day.day_date).toLocaleDateString(locale, {
    weekday: long ? "long" : "short",
    day: "numeric",
    month: long ? "long" : "short",
  });
}

export default function ItineraryEditor({
  tripId,
  days,
  templates,
  documentsByActivity,
  mode = "activities",
  initialDay = 1,
  scrollOnOpen = false,
}: {
  tripId: string;
  days: DayWithActivities[];
  templates: ActivityTemplate[];
  documentsByActivity: Record<string, ActivityDocument[]>;
  mode?: "activities" | "days";
  // giorno da aprire per primo (1 = il primo): arriva dalla barra di Zefiro («giorno 3 del Giappone»)
  initialDay?: number;
  scrollOnOpen?: boolean;
}) {
  const t = useTexts(ITINERARY_TEXTS);
  const { locale } = useI18n();
  const [selectedDayId, setSelectedDayId] = useState<string | null>((days[initialDay - 1] ?? days[0])?.id ?? null);
  const todayStr = new Date().toISOString().slice(0, 10);
  // arrivati dalla barra di Zefiro: l'itinerario è già a vista sul giorno chiesto
  useEffect(() => {
    if (scrollOnOpen) document.getElementById("itinerario")?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [draggedDayId, setDraggedDayId] = useState<string | null>(null);
  const [dragOverDayId, setDragOverDayId] = useState<string | null>(null);
  // Giorno appena spostato: il nuovo ordine si vede SUBITO, finché il server non manda l'itinerario aggiornato
  const [dayMove, setDayMove] = useState<{ days: DayWithActivities[]; from: string; to: string } | null>(null);
  const dayMoving = useRef(false);
  const [activeActivityId, setActiveActivityId] = useState<string | null>(null);
  // Attività appena spostate: spariscono subito dal giorno di partenza, finché il server non manda l'itinerario aggiornato
  const [movedFrom, setMovedFrom] = useState<{ days: DayWithActivities[]; map: Map<string, string> }>({ days, map: new Map() });
  const [moveNote, setMoveNote] = useState<MoveNote | null>(null);
  const moveSeq = useRef(0);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // Eliminazioni (giorni e attività): avvengono SUBITO sul server e il «Annulla» le ripristina.
  // Lo stato vive qui, a livello di itinerario, così non si perde cambiando giorno.
  const [hiddenDayIds, setHiddenDayIds] = useState<Set<string>>(new Set());
  const [hiddenActivityIds, setHiddenActivityIds] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<UndoToast[]>([]);
  const toastsRef = useRef<UndoToast[]>([]);
  useEffect(() => {
    toastsRef.current = toasts;
  }, [toasts]);
  const undoWanted = useRef<Set<string>>(new Set());
  const toastSeq = useRef(0);

  const unhide = (kind: "day" | "activity", id: string) =>
    (kind === "day" ? setHiddenDayIds : setHiddenActivityIds)((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  const patchToast = (key: string, patch: Partial<UndoToast>) =>
    setToasts((prev) => prev.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  const dropToast = (key: string) => setToasts((prev) => prev.filter((t) => t.key !== key));

  // Il messaggio sparisce da solo dopo qualche secondo (se nel frattempo non si sta annullando)
  function scheduleDismiss(key: string, ms = 8000) {
    setTimeout(() => {
      const t = toastsRef.current.find((x) => x.key === key);
      if (t && t.state !== "undoing") dropToast(key);
    }, ms);
  }

  async function runUndo(toast: UndoToast) {
    if (!toast.snapshot) return;
    patchToast(toast.key, { state: "undoing" });
    try {
      const result =
        toast.kind === "day"
          ? await restoreDay(tripId, toast.snapshot as DaySnapshot)
          : await restoreActivity(tripId, toast.snapshot as ActivitySnapshot);
      if ("error" in result) {
        patchToast(toast.key, { state: "error", message: result.error });
        scheduleDismiss(toast.key, 6000);
        return;
      }
      unhide(toast.kind, toast.id);
      dropToast(toast.key);
    } catch {
      patchToast(toast.key, { state: "error", message: t("connLostReload") });
      scheduleDismiss(toast.key, 6000);
    }
  }

  async function removeItem(kind: "day" | "activity", id: string, label: string) {
    toastSeq.current += 1;
    const key = `${kind}:${id}:${toastSeq.current}`;
    (kind === "day" ? setHiddenDayIds : setHiddenActivityIds)((prev) => new Set(prev).add(id));
    setToasts((prev) => [...prev, { key, kind, id, label, state: "deleting" }]);
    try {
      const result = kind === "day" ? await deleteDayNow(tripId, id) : await deleteActivityNow(tripId, id);
      if ("error" in result) {
        unhide(kind, id);
        patchToast(key, { state: "error", message: result.error });
        scheduleDismiss(key, 6000);
        return;
      }
      const ready: UndoToast = { key, kind, id, label, state: "ready", snapshot: result.snapshot };
      if (undoWanted.current.has(key)) {
        undoWanted.current.delete(key);
        await runUndo(ready);
        return;
      }
      patchToast(key, { state: "ready", snapshot: result.snapshot });
      scheduleDismiss(key);
    } catch {
      unhide(kind, id);
      patchToast(key, { state: "error", message: t("connLostNothingDeleted") });
      scheduleDismiss(key, 6000);
    }
  }

  function requestUndo(key: string) {
    const toast = toastsRef.current.find((t) => t.key === key);
    if (!toast) return;
    if (toast.state === "ready") void runUndo(toast);
    else if (toast.state === "deleting") {
      undoWanted.current.add(key);
      patchToast(key, { undoRequested: true });
    }
  }

  const visibleDays = withDayMove(
    days.filter((day) => !hiddenDayIds.has(day.id)),
    dayMove && dayMove.days === days ? dayMove : null,
  );
  const draggedIndex = draggedDayId ? visibleDays.findIndex((d) => d.id === draggedDayId) : -1;
  const selectedDay = visibleDays.find((day) => day.id === selectedDayId) ?? visibleDays[0] ?? null;

  // nascoste perché appena spostate (valgono solo finché l'itinerario del server è quello di prima)
  const movedAway = movedFrom.days === days ? movedFrom.map : new Map<string, string>();
  const dayOfActivity = (activityId: string) => days.find((d) => d.activities.some((a) => a.id === activityId));
  const activeActivity = activeActivityId ? dayOfActivity(activeActivityId)?.activities.find((a) => a.id === activeActivityId) ?? null : null;
  const sourceDayId = activeActivityId ? dayOfActivity(activeActivityId)?.id ?? null : null;

  async function moveToDay(activity: ActivityWithPhotos, fromDayId: string, targetDayId: string) {
    if (fromDayId === targetDayId) return;
    const index = visibleDays.findIndex((d) => d.id === targetDayId);
    const target = visibleDays[index];
    if (!target) return;
    const key = ++moveSeq.current;
    const label = dayLabel(target, index, false, t, locale);
    setMovedFrom((prev) => ({ days, map: new Map(prev.days === days ? prev.map : []).set(activity.id, fromDayId) }));
    setMoveNote({ key, title: activity.title, day: label, state: "moving" });
    try {
      const result = await moveActivityToDay(tripId, activity.id, targetDayId);
      if ("error" in result) throw new Error(result.error);
      setMoveNote((n) => (n?.key === key ? { ...n, state: "done" } : n));
    } catch (error) {
      setMovedFrom((prev) => {
        const map = new Map(prev.map);
        map.delete(activity.id);
        return { days: prev.days, map };
      });
      setMoveNote((n) => (n?.key === key ? { ...n, state: "error", message: (error as Error).message || t("connLostReload") } : n));
    }
    setTimeout(() => setMoveNote((n) => (n?.key === key ? null : n)), 5000);
  }

  function handleActivityDragEnd(event: DragEndEvent) {
    setActiveActivityId(null);
    const overId = event.over ? String(event.over.id) : "";
    if (!isDayDrop(overId)) return; // riordino dentro il giorno: lo gestisce il pannello del giorno
    const activityId = String(event.active.id);
    const from = dayOfActivity(activityId);
    const activity = from?.activities.find((a) => a.id === activityId);
    if (from && activity) void moveToDay(activity, from.id, dayIdOfDrop(overId));
  }

  async function handleDropDay(targetDayId: string) {
    const fromId = draggedDayId;
    setDraggedDayId(null);
    setDragOverDayId(null);
    if (!fromId || fromId === targetDayId || dayMoving.current) return;
    dayMoving.current = true;
    setDayMove({ days, from: fromId, to: targetDayId });
    // il giorno che si stava guardando segue il suo contenuto nella nuova posizione
    const from = visibleDays.findIndex((d) => d.id === fromId);
    const to = visibleDays.findIndex((d) => d.id === targetDayId);
    const sel = selectedDay ? visibleDays.findIndex((d) => d.id === selectedDay.id) : -1;
    const newSel =
      sel === from ? to : from < to && sel > from && sel <= to ? sel - 1 : from > to && sel >= to && sel < from ? sel + 1 : sel;
    if (newSel >= 0 && newSel !== sel) setSelectedDayId(visibleDays[newSel].id);
    const key = ++moveSeq.current;
    try {
      const result = await moveDayContent(tripId, fromId, targetDayId);
      if ("error" in result) throw new Error(result.error);
    } catch (error) {
      setDayMove(null);
      setMoveNote({ key, title: "", day: "", state: "error", message: (error as Error).message || t("connLostReload") });
      setTimeout(() => setMoveNote((n) => (n?.key === key ? null : n)), 5000);
    } finally {
      dayMoving.current = false;
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => setActiveActivityId(String(e.active.id))}
      onDragEnd={handleActivityDragEnd}
      onDragCancel={() => setActiveActivityId(null)}
    >
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <aside className="grid shrink-0 grid-cols-2 gap-2 sm:sticky sm:top-20 sm:max-h-[calc(100vh-6rem)] sm:w-56 sm:self-start sm:flex sm:flex-col sm:overflow-y-auto">
        <div className="col-span-2 flex flex-col gap-3 rounded-lg border border-dashed border-slate-300 bg-white p-3">
          <StartDateControl tripId={tripId} firstDate={visibleDays[0]?.day_date ?? null} hasDays={visibleDays.length > 0} />
          <form action={addDay.bind(null, tripId)}>
            <SubmitButton
              pendingLabel={t("adding")}
              className="w-full rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {t("addDay")}
            </SubmitButton>
          </form>
        </div>

        {visibleDays.map((day, index) => (
          <DaySidebarItem
            key={day.id}
            day={day}
            index={index}
            tripId={tripId}
            isActive={day.id === selectedDay?.id}
            isToday={day.day_date === todayStr}
            isDragged={draggedDayId === day.id}
            insertMark={
              dragOverDayId === day.id && draggedIndex >= 0 && draggedIndex !== index
                ? { side: draggedIndex < index ? "after" : "before", n: draggedIndex + 1 }
                : null
            }
            activityDragFrom={activeActivityId ? sourceDayId : null}
            onSelect={() => setSelectedDayId(day.id)}
            onDragStart={() => setDraggedDayId(day.id)}
            onDragEnter={() => {
              if (draggedDayId) setDragOverDayId(draggedDayId !== day.id ? day.id : null);
            }}
            onDragEnd={() => {
              setDraggedDayId(null);
              setDragOverDayId(null);
            }}
            onDrop={() => void handleDropDay(day.id)}
          />
        ))}
      </aside>

      <div className="min-w-0 flex-1">
        {selectedDay ? (
          <DayPanel
            key={selectedDay.id}
            day={selectedDay}
            tripId={tripId}
            templates={templates}
            documentsByActivity={documentsByActivity}
            mode={mode}
            hiddenActivityIds={hiddenActivityIds}
            movedAway={movedAway}
            moveTargets={visibleDays.map((d, i) => ({ id: d.id, label: dayLabel(d, i, false, t, locale) }))}
            onMoveToDay={(activity, targetDayId) => void moveToDay(activity, selectedDay.id, targetDayId)}
            onDeleteActivity={(activity) => removeItem("activity", activity.id, activity.title)}
            onDeleteDay={() => {
              const index = visibleDays.findIndex((d) => d.id === selectedDay.id);
              void removeItem("day", selectedDay.id, dayLabel(selectedDay, index, true, t, locale));
            }}
          />
        ) : (
          <p className="text-sm text-slate-500">{t("addFirstDay")}</p>
        )}
      </div>

      {/* Barra dei giorni: sempre montata (così è già misurata all'inizio del trascinamento) ma visibile solo mentre si trascina */}
      <div
        aria-hidden={!activeActivityId}
        className={`fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 transition-opacity ${activeActivityId ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <div className="flex max-w-full items-center gap-2 overflow-x-auto rounded-xl bg-slate-900/90 p-2 shadow-xl">
          <span className="shrink-0 px-1 text-xs font-medium text-slate-300">{t("dropHere")}</span>
          {visibleDays.map((d, i) => (
            <DockChip key={d.id} id={d.id} label={dayLabel(d, i, false, t, locale)} active={d.id === sourceDayId} />
          ))}
        </div>
      </div>

      {/* La scheda che segue il dito o il mouse: leggera, così il trascinamento resta fluido */}
      <DragOverlay dropAnimation={null}>
        {activeActivity ? <ActivityDragPreview activity={activeActivity} /> : null}
      </DragOverlay>

      {moveNote && (
        <div className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg" aria-live="polite">
          {moveNote.state === "error"
            ? moveNote.message
            : fill(t(moveNote.state === "moving" ? "moving" : "movedTo"), { title: moveNote.title, day: moveNote.day })}
        </div>
      )}

      {toasts.length > 0 && (
        <div className="fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.key} className="flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
              <span className="min-w-0 flex-1 truncate">
                {toast.state === "error"
                  ? toast.message
                  : toast.state === "undoing" || toast.undoRequested
                    ? fill(t("restoring"), { label: toast.label })
                    : fill(t(toast.kind === "day" ? "dayDeleted" : "activityDeleted"), { label: toast.label })}
              </span>
              {(toast.state === "deleting" || toast.state === "ready") && !toast.undoRequested && (
                <button type="button" onClick={() => requestUndo(toast.key)} className="shrink-0 font-semibold text-gr-accent-soft hover:text-gr-line">
                  {t("undo")}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
    </DndContext>
  );
}

function ActivityDragPreview({ activity }: { activity: ActivityWithPhotos }) {
  const meta = activityTypes[activity.activity_type];
  const Icon = meta.icon;
  return (
    <div style={{ borderLeftColor: meta.color, backgroundColor: meta.bg }} className="flex max-w-sm cursor-grabbing items-center gap-2 rounded-xl border-l-[5px] px-2 py-1.5 shadow-xl ring-1 ring-black/5">
      <span style={{ backgroundColor: meta.color }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white">
        <Icon size={15} strokeWidth={1.75} />
      </span>
      <span className="truncate font-medium text-slate-900">
        {activity.start_time && <span className="mr-1.5 text-sm text-slate-500">{activity.start_time.slice(0, 5)}</span>}
        {activity.title}
      </span>
    </div>
  );
}

function DaySidebarItem({
  day,
  index,
  tripId,
  isActive,
  isToday,
  isDragged,
  insertMark,
  activityDragFrom,
  onSelect,
  onDragStart,
  onDragEnter,
  onDragEnd,
  onDrop,
}: {
  day: DayWithActivities;
  index: number;
  tripId: string;
  isActive: boolean;
  isToday: boolean;
  isDragged: boolean;
  // mentre si trascina un altro giorno su questo: dove finirà (sopra o sotto) e quale giorno è
  insertMark: { side: "before" | "after"; n: number } | null;
  // giorno di partenza dell'attività che si sta trascinando (null se non se ne trascina nessuna)
  activityDragFrom: string | null;
  onSelect: () => void;
  onDragStart: () => void;
  onDragEnter: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
}) {
  const t = useTexts(ITINERARY_TEXTS);
  const { lang, locale } = useI18n();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(day.title ?? "");
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingTitle) titleInputRef.current?.focus();
  }, [isEditingTitle]);

  function saveTitle() {
    setIsEditingTitle(false);
    if (titleInput.trim() !== (day.title ?? "")) {
      updateDayTitle(tripId, day.id, titleInput);
    }
  }

  const types = Array.from(new Set(day.activities.map((a) => a.activity_type)));
  const { setNodeRef, isOver } = useDroppable({ id: `${DAY_DROP}${day.id}` });
  const canReceive = activityDragFrom !== null && activityDragFrom !== day.id;

  return (
    <div
      ref={setNodeRef}
      role="button"
      tabIndex={0}
      draggable
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onSelect();
      }}
      onDoubleClick={() => setIsEditingTitle(true)}
      onDragStart={onDragStart}
      onDragEnter={onDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDragEnd={onDragEnd}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      title={t("dragMoveDay")}
      className={`relative cursor-grab rounded-lg border px-3 py-2 text-left transition active:cursor-grabbing ${
        isDragged ? "opacity-40 " : ""
      }${
        canReceive && isOver
          ? "border-gr-accent bg-gr-sand ring-2 ring-gr-accent-soft"
          : canReceive
            ? "border-dashed border-gr-accent bg-white"
          : isActive
            ? "border-[#d3b589] bg-gr-cream"
            : "border-gr-line bg-white hover:bg-slate-50"
      }`}
    >
      {insertMark && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-10 flex items-center ${insertMark.side === "before" ? "-top-[7px]" : "-bottom-[7px]"}`}
          aria-hidden
        >
          <span className="h-3 w-3 shrink-0 rounded-full border-2 border-gr-primary bg-white" />
          <span className="h-1 flex-1 rounded-full bg-gr-primary" />
          <span className="absolute right-1 -translate-y-1/2 top-1/2 rounded-full bg-gr-primary px-2 py-0.5 text-[10px] font-semibold text-white shadow">
            {fill(t("dayGoesHere"), { n: insertMark.n })}
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 text-xs uppercase text-slate-500">
          <GripVertical size={12} className="text-slate-300" />
          {fill(t("dayN"), { n: index + 1 })}
        </p>
        {canReceive && isOver && <span className="text-[10px] font-semibold text-gr-primary">{t("dropHere")}</span>}
        {isToday && (
          <span className="rounded-full bg-gr-primary px-2 py-0.5 text-[10px] font-semibold text-white">
            {t("today")}
          </span>
        )}
      </div>
      <p className="text-sm font-medium capitalize text-slate-900">{dayLabel(day, index, true, t, locale)}</p>
      {isEditingTitle ? (
        <input
          ref={titleInputRef}
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          onBlur={saveTitle}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              saveTitle();
            }
            if (e.key === "Escape") {
              setTitleInput(day.title ?? "");
              setIsEditingTitle(false);
            }
          }}
          placeholder={t("dayTitlePh")}
          className="mt-1 w-full rounded border border-gr-accent-soft px-1.5 py-0.5 text-xs outline-none"
        />
      ) : (
        day.title && <p className="mt-0.5 truncate text-xs italic text-slate-500">{day.title}</p>
      )}
      {types.length > 0 && (
        <div className="mt-1 flex gap-1">
          {types.map((type) => (
            <span
              key={type}
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activityTypes[type].color }}
              title={activityTypeLabel(type, lang)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DayPanel({
  day,
  tripId,
  templates,
  documentsByActivity,
  mode,
  hiddenActivityIds,
  movedAway,
  moveTargets,
  onMoveToDay,
  onDeleteActivity,
  onDeleteDay,
}: {
  day: DayWithActivities;
  tripId: string;
  templates: ActivityTemplate[];
  documentsByActivity: Record<string, ActivityDocument[]>;
  mode: "activities" | "days";
  hiddenActivityIds: Set<string>;
  movedAway: Map<string, string>;
  moveTargets: { id: string; label: string }[];
  onMoveToDay: (activity: ActivityWithPhotos, targetDayId: string) => void;
  onDeleteActivity: (activity: ActivityWithPhotos) => void;
  onDeleteDay: () => void;
}) {
  const t = useTexts(ITINERARY_TEXTS);
  const { locale } = useI18n();
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [isAddingActivity, setIsAddingActivity] = useState(false);
  const [isEditingStartDate, setIsEditingStartDate] = useState(false);
  const [isEditingDayTitle, setIsEditingDayTitle] = useState(false);
  const [dayTitleInput, setDayTitleInput] = useState(day.title ?? "");
  const dayTitleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingDayTitle) dayTitleInputRef.current?.focus();
  }, [isEditingDayTitle]);

  function saveDayTitle() {
    setIsEditingDayTitle(false);
    if (dayTitleInput.trim() !== (day.title ?? "")) {
      updateDayTitle(tripId, day.id, dayTitleInput);
    }
  }

  const sortedActivities = [...day.activities].sort((a, b) => a.activity_order - b.activity_order);
  const serverOrderKey = sortedActivities.map((a) => a.id).join(",");
  const [orderIds, setOrderIds] = useState<string[]>(sortedActivities.map((a) => a.id));
  const lastServerOrderKey = useRef(serverOrderKey);

  // Da telefono le schede aperte di default rendono la pagina lunghissima da
  // scorrere: partiamo con tutte le attività già esistenti chiuse (solo la
  // prima volta), lasciando intatto il comportamento desktop.
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      // dati che esistono solo nel browser: si leggono dopo il primo disegno per non avere differenze con la pagina del server
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsedIds(new Set(sortedActivities.map((activity) => activity.id)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (lastServerOrderKey.current !== serverOrderKey) {
      setOrderIds(sortedActivities.map((a) => a.id));
      lastServerOrderKey.current = serverOrderKey;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverOrderKey]);

  const allExpanded = sortedActivities.length > 0 && sortedActivities.every((a) => !collapsedIds.has(a.id));

  function toggleAllExpanded() {
    setCollapsedIds(allExpanded ? new Set(sortedActivities.map((a) => a.id)) : new Set());
  }

  const activityById = new Map(sortedActivities.map((activity) => [activity.id, activity]));
  const orderedActivities = orderIds
    .filter((id) => !hiddenActivityIds.has(id) && movedAway.get(id) !== day.id)
    .map((id) => activityById.get(id))
    .filter((activity): activity is ActivityWithPhotos => Boolean(activity));

  // Orari duplicati nello stesso giorno (non sappiamo le durate, ma almeno
  // segnaliamo quando due attività iniziano esattamente alla stessa ora).
  const startTimeCounts = new Map<string, number>();
  for (const activity of orderedActivities) {
    if (!activity.start_time) continue;
    const key = activity.start_time.slice(0, 5);
    startTimeCounts.set(key, (startTimeCounts.get(key) ?? 0) + 1);
  }

  function toggleCollapsed(activityId: string) {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(activityId)) {
        next.delete(activityId);
      } else {
        next.add(activityId);
      }
      return next;
    });
  }

  // Riordino dentro il giorno (lo spostamento su un altro giorno lo gestisce l'itinerario)
  useDndMonitor({ onDragEnd: handleDragEnd });
  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id || isDayDrop(over.id)) return;

    const oldIndex = orderIds.indexOf(String(active.id));
    const newIndex = orderIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const newOrder = arrayMove(orderIds, oldIndex, newIndex);
    setOrderIds(newOrder);
    lastServerOrderKey.current = newOrder.join(",");
    reorderActivities(tripId, newOrder);
  }

  return (
    <div className="rounded-xl border border-gr-line bg-white p-3 sm:p-5">
      <div className="mb-3 flex flex-col gap-2 rounded-lg bg-white/95 py-1 backdrop-blur sm:sticky sm:top-4 sm:z-10 sm:flex-row sm:items-center sm:justify-between">
        <h3 className="font-medium capitalize text-slate-900">
          {day.day_order === 0 ? (
            <span className="relative inline-block">
              <span
                role="button"
                tabIndex={0}
                onDoubleClick={() => setIsEditingStartDate(true)}
                title={t("dblClickStartDate")}
                className="cursor-pointer rounded hover:bg-gr-cream"
              >
                {dayLabel(day, 0, true, t, locale)}
              </span>
              {isEditingStartDate && (
                <MiniDatePicker
                  initialDate={day.day_date}
                  onCancel={() => setIsEditingStartDate(false)}
                  onConfirm={(iso) => {
                    const fd = new FormData();
                    fd.set("new_first_date", iso);
                    rebaseTripDates(tripId, fd);
                    setIsEditingStartDate(false);
                  }}
                />
              )}
            </span>
          ) : (
            dayLabel(day, 0, true, t, locale)
          )}
          {" "}
          {isEditingDayTitle ? (
            <input
              ref={dayTitleInputRef}
              type="text"
              value={dayTitleInput}
              onChange={(e) => setDayTitleInput(e.target.value)}
              onBlur={saveDayTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveDayTitle();
                }
                if (e.key === "Escape") {
                  setDayTitleInput(day.title ?? "");
                  setIsEditingDayTitle(false);
                }
              }}
              placeholder={t("dayTitlePh")}
              className="ml-1 rounded border border-gr-accent-soft px-1.5 py-0.5 text-sm font-normal normal-case outline-none"
            />
          ) : (
            <span
              role="button"
              tabIndex={0}
              onClick={() => setIsEditingDayTitle(true)}
              title={t("clickEditDayTitle")}
              className="cursor-pointer rounded font-normal normal-case text-slate-500 hover:bg-gr-cream"
            >
              {day.title ? `— ${day.title}` : t("addTitle")}
            </span>
          )}
        </h3>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {mode === "activities" && sortedActivities.length > 1 && (
            <button
              type="button"
              onClick={toggleAllExpanded}
              className="flex min-h-10 items-center gap-1 rounded-md px-2 text-sm text-slate-500 hover:underline sm:min-h-0 sm:px-0 sm:text-xs"
            >
              {allExpanded ? (
                <>
                  <ChevronsUp size={12} /> {t("collapseAll")}
                </>
              ) : (
                <>
                  <ChevronsDown size={12} /> {t("expandAll")}
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onDeleteDay}
            className="flex min-h-10 items-center gap-1 rounded-md px-2 text-sm text-red-500 hover:underline sm:min-h-0 sm:px-0 sm:text-xs"
          >
            <Trash2 size={12} /> {t("deleteDay")}
          </button>
          {mode === "activities" && (
            <button
              type="button"
              onClick={() => setIsAddingActivity(true)}
              className="order-first flex min-h-11 w-full items-center justify-center gap-1 rounded-md bg-gr-primary px-3 py-1.5 text-sm font-medium text-white hover:bg-gr-primary-dark sm:order-none sm:min-h-0 sm:w-auto"
            >
              <Plus size={15} /> {t("activity")}
            </button>
          )}
        </div>
      </div>

      {mode === "days" ? (
        <DayBlockEditor tripId={tripId} dayId={day.id} initialHtml={sortedActivities[0]?.description ?? ""} />
      ) : (
        <SortableContext items={orderIds} strategy={verticalListSortingStrategy}>
          <ul className="mb-2 flex flex-col gap-3">
            {orderedActivities.map((activity, index) => (
              <SortableActivityRow
                key={activity.id}
                activity={activity}
                index={index}
                total={orderedActivities.length}
                tripId={tripId}
                dayId={day.id}
                dayDate={day.day_date}
                templates={templates}
                documents={documentsByActivity[activity.id] ?? []}
                hasTimeClash={Boolean(activity.start_time && (startTimeCounts.get(activity.start_time.slice(0, 5)) ?? 0) > 1)}
                isEditing={editingActivityId === activity.id}
                isExpanded={!collapsedIds.has(activity.id)}
                onToggleExpand={() => toggleCollapsed(activity.id)}
                onEdit={() => setEditingActivityId(activity.id)}
                onCancelEdit={() => setEditingActivityId(null)}
                onDelete={() => onDeleteActivity(activity)}
                moveTargets={moveTargets.filter((d) => d.id !== day.id)}
                onMoveToDay={(targetDayId) => onMoveToDay(activity, targetDayId)}
              />
            ))}
          </ul>
        </SortableContext>
      )}
      {mode === "activities" && orderedActivities.length === 0 && <p className="mb-2 text-sm text-slate-500">{t("noActivities")}</p>}

      {isAddingActivity && (
        <Modal title={t("newActivity")} onClose={() => setIsAddingActivity(false)}>
          <ActivityForm
            action={addActivity.bind(null, tripId, day.id)}
            templates={templates}
            onSubmitted={() => setIsAddingActivity(false)}
            dayDate={day.day_date}
          />
        </Modal>
      )}

    </div>
  );
}

type RowProps = {
  activity: ActivityWithPhotos;
  index: number;
  total: number;
  tripId: string;
  dayId: string;
  dayDate: string | null;
  templates: ActivityTemplate[];
  documents: ActivityDocument[];
  hasTimeClash: boolean;
  isEditing: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  moveTargets: { id: string; label: string }[];
  onMoveToDay: (targetDayId: string) => void;
};

// Il guscio: è l'unico pezzo che si ridisegna a ogni movimento del trascinamento (posizione e ombra).
// Il contenuto pesante (testo, foto, documenti) sta in ActivityRowBody, che non si ridisegna se non cambia nulla.
function SortableActivityRow(props: RowProps) {
  const { activity, isEditing, onEdit, onCancelEdit, tripId, dayDate, templates, documents } = props;
  const t = useTexts(ITINERARY_TEXTS);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: activity.id,
    disabled: isEditing,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  // Tastiera solo dalla maniglia (Invio sul titolo deve aprire/chiudere la scheda, non trascinarla)
  const { onKeyDown: dragKeyDown, ...pointerListeners } = listeners ?? {};
  const meta = activityTypes[activity.activity_type];

  return (
    <>
      {isEditing && (
        <Modal title={fill(t("editTitle"), { title: activity.title })} onClose={onCancelEdit} wide>
          <ActivityForm
            action={updateActivity.bind(null, tripId, activity.id)}
            templates={templates}
            initialActivity={activity}
            onCancel={onCancelEdit}
            tripId={tripId}
            photos={activity.activity_photos}
            documents={documents}
            dayDate={dayDate}
          />
        </Modal>
      )}
      <li
        ref={setNodeRef}
        onDoubleClick={onEdit}
        title={t("dragMoveActivity")}
        style={{ ...style, borderLeftColor: meta.color }}
        className="group overflow-hidden rounded-xl border-l-[5px] bg-white shadow-sm transition-shadow hover:shadow-md"
      >
        <ActivityRowBody {...props} attributes={attributes} pointerListeners={pointerListeners} dragKeyDown={dragKeyDown} />
      </li>
    </>
  );
}

// Titolo dell'attività: un clic apre o chiude i dettagli, il doppio clic lo modifica (scelta di Gabriele 18/12).
// Il campo va a capo e mostra sempre tutto il titolo. Invio o clic fuori salva, Esc annulla.
function ActivityTitle({ tripId, activityId, title, hint, onToggle }: { tripId: string; activityId: string; title: string; hint: string; onToggle: () => void }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(title);
  const [shown, setShown] = useState(title);
  const [lastTitle, setLastTitle] = useState(title);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // il titolo è cambiato da un'altra parte (finestra di modifica, Zefiro): si riallinea
  if (title !== lastTitle) {
    setLastTitle(title);
    setShown(title);
    if (!editing) setValue(title);
  }

  // il campo cresce con il testo: il titolo si legge sempre per intero
  function fit() {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }
  useEffect(() => {
    if (editing) {
      fit();
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);
  useEffect(() => () => {
    if (clickTimer.current) clearTimeout(clickTimer.current);
  }, []);

  async function save() {
    setEditing(false);
    const clean = value.trim();
    if (!clean || clean === shown) {
      setValue(shown);
      return;
    }
    const before = shown;
    setShown(clean);
    const r = await renameActivity(tripId, activityId, clean).catch(() => ({ error: "x" }));
    if ("error" in r) {
      setShown(before);
      setValue(before);
    }
  }

  if (editing)
    return (
      <textarea
        ref={inputRef}
        value={value}
        rows={1}
        maxLength={200}
        onChange={(e) => {
          setValue(e.target.value.replace(/\n/g, " "));
          fit();
        }}
        onBlur={save}
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") {
            setValue(shown);
            setEditing(false);
          }
        }}
        className="block w-full min-w-0 resize-none overflow-hidden select-text rounded border border-gr-accent-soft bg-white px-1.5 py-0.5 text-base font-normal leading-snug outline-none"
      />
    );
  return (
    <span
      role="button"
      tabIndex={0}
      title={hint}
      onClick={(e) => {
        e.stopPropagation();
        // si aspetta un attimo: se arriva il secondo clic è un doppio clic (modifica), non un'apertura
        if (clickTimer.current) clearTimeout(clickTimer.current);
        clickTimer.current = setTimeout(onToggle, 250);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (clickTimer.current) clearTimeout(clickTimer.current);
        setEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") setEditing(true);
      }}
      className="cursor-pointer rounded hover:bg-white/70"
    >
      {shown}
    </span>
  );
}

type RowBodyProps = RowProps & {
  attributes: ReturnType<typeof useSortable>["attributes"];
  pointerListeners: Record<string, unknown>;
  dragKeyDown: unknown;
};

const ActivityRowBody = memo(function ActivityRowBody({
  activity,
  index,
  total,
  tripId,
  dayId,
  documents,
  hasTimeClash,
  isExpanded,
  onToggleExpand,
  onEdit,
  onDelete,
  moveTargets,
  onMoveToDay,
  attributes,
  pointerListeners,
  dragKeyDown,
}: RowBodyProps) {
  const t = useTexts(ITINERARY_TEXTS);
  const { lang } = useI18n();
  // Il testo ripulito si calcola una volta sola, non a ogni movimento del trascinamento
  const descriptionHtml = useMemo(() => (activity.description ? sanitizeHtml(toSafeHtml(activity.description)) : ""), [activity.description]);
  const meta = activityTypes[activity.activity_type];
  const Icon = meta.icon;
  const detailEntries = visibleDetailEntries(activity.details);

  return (
    <>
      {/* Si trascina dalla barra colorata: col mouse basta spostarsi, col dito si tiene premuto un attimo */}
      <div style={{ backgroundColor: meta.bg }} className="flex select-none items-center gap-1 px-1" {...pointerListeners}>
        <button
          type="button"
          {...attributes}
          onKeyDown={dragKeyDown as React.KeyboardEventHandler<HTMLButtonElement> | undefined}
          aria-label={t("dragReorder")}
          className="shrink-0 cursor-grab touch-none p-2 text-slate-400 opacity-60 sm:p-1 sm:text-slate-300 sm:opacity-0 transition-opacity hover:text-slate-500 focus:opacity-100 group-hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical size={16} />
        </button>
        <button type="button" onClick={onToggleExpand} aria-label={t("toggleDetails")} className="shrink-0 py-1.5">
          <span
            style={{ backgroundColor: meta.color, boxShadow: `0 2px 8px -1px ${meta.color}66` }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
          >
            <Icon size={17} strokeWidth={1.75} />
          </span>
        </button>
        <div className="flex min-w-0 flex-1 items-baseline py-1.5 pl-1 font-[family-name:var(--font-display)] text-lg font-medium text-slate-900">
          {activity.start_time && (
            <span className="mr-2 shrink-0 font-[family-name:var(--font-sans)] text-[15px] text-slate-500">
              {activity.start_time.slice(0, 5)}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <ActivityTitle tripId={tripId} activityId={activity.id} title={activity.title} hint={t("clickEditActivityTitle")} onToggle={onToggleExpand} />
            {hasTimeClash && (
              <span title={t("timeClash")} className="ml-1.5 inline-block align-middle">
                <AlertTriangle size={13} className="text-amber-500" />
              </span>
            )}
          </span>
        </div>
        <button type="button" onClick={onToggleExpand} aria-label={t("toggleDetails")} className="shrink-0 self-stretch px-2">
          <ChevronDown
            size={16}
            className={`text-slate-500 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-black/5 px-3 pb-3 pt-3 sm:pl-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
            <div className="min-w-0 flex-1">
              <span
                style={{ color: meta.color, backgroundColor: "white" }}
                className="mb-1 inline-block rounded-full px-2 py-0.5 text-[13px] font-semibold shadow-sm"
              >
                {activityTypeLabel(activity.activity_type, lang)}
              </span>
              {activity.location && <p className="text-xs text-slate-500">{activity.location}</p>}
              {activity.description && (
                <div
                  className={richTextClassName + " mt-1"}
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              )}
              {detailEntries.length > 0 && (
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  {detailEntries.map(([key, value]) => (
                    <div key={key} className="flex gap-1">
                      <dt className="font-medium">{detailFieldLabel(activity.activity_type, key, lang)}:</dt>
                      <dd>{labelIn(String(value), lang)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-black/5 pt-2 sm:ml-auto sm:w-auto sm:shrink-0 sm:flex-col sm:flex-nowrap sm:items-end sm:gap-1 sm:border-0 sm:pt-0">
              <div className="flex items-center gap-1 sm:flex-wrap sm:justify-end">
                <form action={saveActivityToLibrary.bind(null, tripId, activity.id)}>
                  <button
                    type="submit"
                    title={t("saveToLibrary")}
                    className="rounded-md p-3 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 active:scale-90 sm:p-2"
                  >
                    <BookmarkPlus size={18} />
                  </button>
                </form>
                <form action={duplicateActivity.bind(null, tripId, dayId, activity.id)}>
                  <button
                    type="submit"
                    title={t("duplicate")}
                    className="rounded-md p-3 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 active:scale-90 sm:p-2"
                  >
                    <Copy size={18} />
                  </button>
                </form>
                <button
                  type="button"
                  onClick={onEdit}
                  title={t("edit")}
                  className="rounded-md p-3 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 active:scale-90 sm:p-2"
                >
                  <Pencil size={18} />
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  title={t("delete")}
                  className="rounded-md p-3 text-red-500 transition hover:bg-red-50 active:scale-90 sm:p-2"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              <div className="ml-auto flex gap-1 sm:ml-0">
                {moveTargets.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => e.target.value && onMoveToDay(e.target.value)}
                    aria-label={t("moveToDay")}
                    title={t("moveToDay")}
                    className="max-w-[9rem] rounded-md border border-slate-300 bg-white px-2 text-sm text-slate-600 sm:py-1 sm:text-xs"
                  >
                    <option value="">{t("moveToDayShort")}</option>
                    {moveTargets.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                )}
                <form action={moveActivity.bind(null, tripId, dayId, activity.id, "up")}>
                  <button
                    type="submit"
                    disabled={index === 0}
                    title={t("moveUp")}
                    className="rounded-md border border-slate-300 p-3 text-slate-500 transition hover:bg-slate-100 active:scale-90 disabled:opacity-30 disabled:active:scale-100 sm:p-1.5"
                  >
                    <ChevronUp size={16} />
                  </button>
                </form>
                <form action={moveActivity.bind(null, tripId, dayId, activity.id, "down")}>
                  <button
                    type="submit"
                    disabled={index === total - 1}
                    title={t("moveDown")}
                    className="rounded-md border border-slate-300 p-3 text-slate-500 transition hover:bg-slate-100 active:scale-90 disabled:opacity-30 disabled:active:scale-100 sm:p-1.5"
                  >
                    <ChevronDown size={16} />
                  </button>
                </form>
              </div>
            </div>
          </div>

          {activity.activity_photos && activity.activity_photos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {activity.activity_photos.map((photo) => (
                <div key={photo.id} className="group relative h-24 w-24" title={photo.credit ? photo.credit.replace(/^(.*) · Unsplash$/, "$1 / Unsplash") : undefined}>
                  <div className="relative h-full w-full overflow-hidden rounded-md">
                    <Image
                      src={isExternalPhoto(photo.url) ? thumbOf(photo.url, 330) : photo.url}
                      unoptimized={isExternalPhoto(photo.url)}
                      alt=""
                      fill
                      sizes="6rem"
                      className="object-cover"
                    />
                  </div>
                  <form action={deleteActivityPhoto.bind(null, tripId, photo.id, photo.file_path)}>
                    <button
                      type="submit"
                      className="absolute -right-1.5 -top-1.5 hidden h-6 w-6 rounded-full bg-red-600 text-sm text-white group-hover:block"
                    >
                      ×
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}

          {documents.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {documents.map((document) => (
                <li key={document.id} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1">
                  <span className="flex min-w-0 items-center gap-1.5 text-xs text-slate-700">
                    <FileText size={13} className="shrink-0 text-slate-500" />
                    {document.signedUrl ? (
                      <a
                        href={document.signedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate font-medium text-gr-primary hover:underline"
                      >
                        {document.file_name}
                      </a>
                    ) : (
                      <span className="truncate">{document.file_name}</span>
                    )}
                  </span>
                  <DocumentVisibilityToggle tripId={tripId} documentId={document.id} initial={Boolean(document.visible_to_client)} />
                  <form action={deleteDocument.bind(null, tripId, document.id, document.file_path)}>
                    <button
                      type="submit"
                      title={t("deleteDocument")}
                      className="shrink-0 rounded-md p-1.5 text-red-500 transition hover:bg-red-50 active:scale-90"
                    >
                      <Trash2 size={15} />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 grid max-w-xl gap-2 sm:grid-cols-2">
            <UploadForm action={uploadActivityPhoto.bind(null, tripId, activity.id)}>
              <DropzoneUpload name="photo" accept="image/*" label={t("uploadPhoto")} compressImages />
            </UploadForm>
            <UploadForm action={uploadDocument.bind(null, tripId, activity.id)}>
              <DropzoneUpload name="file" label={t("uploadDocument")} />
            </UploadForm>
          </div>
        </div>
      )}
    </>
  );
});

// Data di partenza dell'itinerario: scegliendola, tutte le altre date si calcolano da sole.
function StartDateControl({ tripId, firstDate, hasDays }: { tripId: string; firstDate: string | null; hasDays: boolean }) {
  const t = useTexts(ITINERARY_TEXTS);
  const [value, setValue] = useState(firstDate ?? "");
  const [shownFor, setShownFor] = useState(firstDate);
  const [pending, startTransition] = useTransition();

  // Se le date cambiano dal server (per esempio dopo il salvataggio) il campo le segue
  if (shownFor !== firstDate) {
    setShownFor(firstDate);
    setValue(firstDate ?? "");
  }

  if (!hasDays) return null;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor="start_day_date" className="text-xs font-medium text-slate-600">
        {t("startDate")}
      </label>
      <DateField
        id="start_day_date"
        name="start_day_date"
        value={value}
        onChange={(next) => {
          setValue(next);
          if (!next) return;
          const fd = new FormData();
          fd.set("new_first_date", next);
          startTransition(async () => {
            await rebaseTripDates(tripId, fd);
          });
        }}
        className="rounded-md border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-gr-accent"
      />
      <p className="text-[11px] leading-snug text-slate-500">
        {pending ? t("updatingDates") : t("datesAuto")}
      </p>
    </div>
  );
}


// Itinerario "per giornata intera": un solo blocco di testo per il giorno, con tutte le attività
// elencate. Si salva da solo poco dopo l'ultima modifica.
function DayBlockEditor({ tripId, dayId, initialHtml }: { tripId: string; dayId: string; initialHtml: string }) {
  const t = useTexts(ITINERARY_TEXTS);
  const [html, setHtml] = useState(initialHtml);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(initialHtml);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  function onChange(next: string) {
    setHtml(next);
    latest.current = next;
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const result = await saveDayBlock(tripId, dayId, latest.current).catch(() => ({ error: "x" }));
      setStatus("error" in result ? "error" : "saved");
    }, 900);
  }

  return (
    <div className="mb-2">
      <RichTextEditor value={html} onChange={onChange} placeholder={t("dayBlockPh")} />
      <p className="mt-1 h-4 text-xs text-slate-500" aria-live="polite">
        {status === "saving" && t("savingShort")}
        {status === "saved" && t("saved")}
        {status === "error" && <span className="text-red-600">{t("saveError")}</span>}
      </p>
    </div>
  );
}
