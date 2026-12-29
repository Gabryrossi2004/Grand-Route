"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, ChevronDown, Loader2, Undo2 } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import { IMPORT_TRIPS_TEXTS } from "@/components/import/importTrips.texts";
import { btnGhost, btnPrimary, card, ColumnPicker, dateHint, DateOrderChoice, FileDrop } from "@/components/import/parts";
import { useZefiroFiles } from "@/components/import/useZefiroFiles";
import { undoClientImport } from "@/app/dashboard/importa/actions";
import { checkTripRows, createTripClients, importTripRows, refreshTrips, undoTripImport, type TripCheck } from "@/app/dashboard/importa/tripActions";
import { readDocumentFile } from "@/lib/import/documents";
import { decodeText, isoIfReal, MAX_IMPORT_ROWS, readTableFile, type DateOrder, type Table } from "@/lib/import/table";
import { buildTrips, guessTripColumns, isTripHeader, MAX_TRIPS, moveTrip, parseIcs, parseProgramme, TRIP_DATE_FIELDS, tripColumnsOk, type ImportTrip, type TripField, type TripTarget } from "@/lib/import/trips";

type Item = { trip: ImportTrip; file: string; check: TripCheck; keep: boolean; saved: boolean };
type Problem = { file: string; reason: "doc" | "scan" | "format" | "read" | "empty" | "noDays" | "calendar" | "list" };

const MAX_FILES = 20;
const SHOWN = 100;
const CHUNK = 20;
const CHUNK_CHARS = 1_500_000;
const LIST_FILE = /\.(xlsx|xlsm|xls|csv|tsv)$/i;
const GROUPS: { label: "g_trip" | "g_client" | "g_service"; fields: TripField[] }[] = [
  { label: "g_trip", fields: ["title", "destination", "start", "end", "price", "code", "notes"] },
  { label: "g_client", fields: ["client", "client_first", "client_last", "email"] },
  { label: "g_service", fields: ["s_date", "s_day", "s_time", "s_type", "s_title", "s_location", "s_end", "s_supplier", "s_confirm", "s_notes"] },
];
const INPUT = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";
const ask = ({ title, start, client, email }: ImportTrip) => ({ title, start, client, email });
const plain = (html: string) => html.replace(/<\/(?:p|li)>/g, "\n").replace(/<li>/g, "• ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();

export default function ImportTrips() {
  const t = useTexts(IMPORT_TRIPS_TEXTS);
  const tc = useTexts(IMPORT_TEXTS);
  const { lang, locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState<null | "read" | "check" | "save" | "undo">(null);
  const [error, setError] = useState<string | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [file, setFile] = useState("");
  const [table, setTable] = useState<Table | null>(null);
  const [targets, setTargets] = useState<TripTarget[]>([]);
  const [order, setOrder] = useState<DateOrder | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [skipped, setSkipped] = useState(0);
  const [addClients, setAddClients] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [newClients, setNewClients] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [undone, setUndone] = useState<number | null>(null);

  const step = done ? 4 : items ? 3 : table ? 2 : 1;
  useEffect(() => {
    if (step > 1) window.scrollTo({ top: 0 });
  }, [step]);

  const dates = useMemo(() => (table ? dateHint(table, targets.flatMap((f, i) => (TRIP_DATE_FIELDS.includes(f as TripField) ? [i] : []))) : null), [table, targets]);
  const dateOrder: DateOrder = order ?? dates?.order ?? "dmy";

  function reset() {
    setTable(null);
    setItems(null);
    setSkipped(0);
    setProblems([]);
    setError(null);
    setOrder(null);
    setProgress(null);
    setSavedIds([]);
    setNewClients([]);
    setDone(false);
    setUndone(null);
  }

  /** Confronta con rubrica e viaggi già salvati, poi mostra l'anteprima. */
  async function preview(trips: { trip: ImportTrip; file: string }[]) {
    if (trips.length > MAX_TRIPS) return setError(t("e_manyTrips", { n: MAX_TRIPS.toLocaleString(locale) }));
    const res = await checkTripRows(trips.map((x) => ask(x.trip)));
    if ("error" in res) return setError(res.error);
    setItems(trips.map((x, i) => ({ ...x, check: res.checks[i], keep: !res.checks[i].duplicate, saved: false })));
  }

  async function open(files: File[]) {
    if (busy) return;
    reset();
    if (files.length > MAX_FILES) return setError(t("e_tooMany", { n: MAX_FILES }));
    setBusy("read");
    try {
      if (files.length === 1 && LIST_FILE.test(files[0].name)) {
        const res = await readTableFile(files[0], isTripHeader);
        if ("error" in res) return setError(tc(`err_${res.error}`, { n: MAX_IMPORT_ROWS.toLocaleString(locale) }));
        setFile(files[0].name);
        setTargets(guessTripColumns(res));
        setTable(res);
        return;
      }
      const found: { trip: ImportTrip; file: string }[] = [];
      const bad: Problem[] = [];
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Rome" });
      for (const [i, f] of files.entries()) {
        setProgress({ done: i + 1, total: files.length });
        const miss = (reason: Problem["reason"]) => bad.push({ file: f.name, reason });
        if (LIST_FILE.test(f.name)) miss("list");
        else if (/\.ics$/i.test(f.name)) {
          const trip = parseIcs(decodeText(await f.arrayBuffer()), f.name, lang);
          if (trip === null) miss("empty");
          else if (trip === "calendar") miss("calendar");
          else found.push({ trip, file: f.name });
        } else {
          const doc = await readDocumentFile(f);
          if ("error" in doc) miss(doc.error);
          else {
            const trip = parseProgramme(doc, f.name, { today, lang });
            if (trip) found.push({ trip, file: f.name });
            else miss("noDays");
          }
        }
      }
      setProblems(bad);
      if (found.length) await preview(found);
    } catch (e) {
      console.error("[importa viaggi]", e);
      setError(tc("connectionLost"));
    } finally {
      setProgress(null);
      setBusy(null);
    }
  }

  useZefiroFiles((files) => void open(files));

  async function check() {
    if (!table || busy) return;
    setBusy("check");
    setError(null);
    try {
      const built = buildTrips(table, targets, {
        order: dateOrder,
        lang,
        fileName: file,
        labels: { code: t("l_code"), others: t("l_others"), undated: t("l_undated"), confirm: t("l_confirm"), supplier: t("l_supplier"), tripOf: t("l_tripOf", { name: "{name}" }) },
      });
      setSkipped(built.skipped);
      if (built.trips.length === 0) setError(t("e_noTrips"));
      else await preview(built.trips.map((trip) => ({ trip, file })));
    } catch {
      setError(tc("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  const change = (i: number, trip: ImportTrip) => setItems((prev) => prev?.map((x, j) => (j === i ? { ...x, trip } : x)) ?? null);

  /** Dopo una correzione si ricontrolla quel viaggio (cliente e doppioni). */
  async function recheck(i: number, trip: ImportTrip) {
    try {
      const res = await checkTripRows([ask(trip)]);
      if (!("error" in res)) setItems((prev) => prev?.map((x, j) => (j === i ? { ...x, check: res.checks[0], keep: Boolean(x.check.duplicate) === Boolean(res.checks[0].duplicate) ? x.keep : !res.checks[0].duplicate } : x)) ?? null);
    } catch {
      // il controllo si ripete comunque al salvataggio
    }
  }

  async function save() {
    if (!items || busy) return;
    setBusy("save");
    setError(null);
    const todo = items.map((item, i) => ({ item, i })).filter(({ item }) => item.keep && !item.saved);
    const ids = [...savedIds];
    let failed: string | null = null;
    let count = 0;
    setProgress({ done: 0, total: todo.length });
    try {
      // prima i clienti che mancano, una volta sola; poi i viaggi, a gruppi
      const link = new Map<number, string>();
      for (const { item, i } of todo) if (item.check.client.kind === "known") link.set(i, item.check.client.id);
      const missing = addClients ? todo.filter(({ item }) => item.check.client.kind === "new" && item.trip.client) : [];
      if (missing.length) {
        const res = await createTripClients(missing.map(({ item }) => ({ name: item.trip.client!, email: item.trip.email })));
        if ("error" in res) failed = res.error;
        else {
          setNewClients((prev) => [...prev, ...res.created]);
          res.found.forEach((id, k) => id && link.set(missing[k].i, id));
        }
      }
      for (let at = 0; at < todo.length && !failed; ) {
        const part: typeof todo = [];
        let chars = 0;
        while (at < todo.length && part.length < CHUNK && (part.length === 0 || chars < CHUNK_CHARS)) {
          chars += JSON.stringify(todo[at].item.trip).length;
          part.push(todo[at++]);
        }
        const res = await importTripRows(part.map(({ item, i }) => ({ trip: item.trip, clientId: link.get(i) ?? null })));
        if ("error" in res) failed = res.error;
        else {
          ids.push(...res.ids);
          count += part.length;
          setProgress({ done: count, total: todo.length });
          const saved = new Set(part.map((p) => p.i));
          setItems((prev) => prev?.map((x, i) => (saved.has(i) ? { ...x, saved: true } : x)) ?? null);
        }
      }
    } catch {
      failed = tc("connectionLost");
    }
    setSavedIds(ids);
    setProgress(null);
    setBusy(null);
    if (failed) setError(ids.length ? `${failed} ${t("partial", { n: ids.length })}` : failed);
    else setDone(true);
    refreshTrips().then(() => router.refresh(), () => {});
  }

  async function undo() {
    if (!window.confirm(savedIds.length === 1 ? t("undoAskOne") : t("undoAsk", { n: savedIds.length }))) return;
    setBusy("undo");
    setError(null);
    try {
      const res = await undoTripImport(savedIds);
      if ("error" in res) return setError(res.error);
      if (newClients.length) {
        const people = await undoClientImport(newClients);
        if ("error" in people) return setError(people.error);
      }
      setUndone(res.removed);
      router.refresh();
    } catch {
      setError(tc("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  const errorBox = error && (
    <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {error}
    </p>
  );
  const problemBox = problems.length > 0 && (
    <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
      <ul className="space-y-1">
        {problems.map((p, i) => (
          <li key={i} className="break-words">
            «{p.file}» {t(`e_${p.reason}`)}
          </li>
        ))}
      </ul>
      {items && <p className="mt-1">{t("readRest")}</p>}
    </div>
  );

  // ── Finito ────────────────────────────────────────────────────────────────
  if (done) {
    return (
      <section className={card}>
        <div className="flex items-start gap-3">
          <CheckCircle2 size={26} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
          <div role="status">
            <h2 className="text-xl font-medium text-gr-primary">{undone === null ? tc("doneTitle") : undone === 1 ? t("undoneOne") : t("undone", { n: undone })}</h2>
            {undone === null && (
              <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                <p>{savedIds.length === 1 ? t("doneOne") : t("doneN", { n: savedIds.length.toLocaleString(locale) })}</p>
                {newClients.length > 0 && <p>{t("doneClients", { n: newClients.length.toLocaleString(locale) })}</p>}
                <p>{t("donePrivate")}</p>
              </div>
            )}
          </div>
        </div>
        {errorBox}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link href={undone === null && savedIds.length === 1 ? `/dashboard/trips/${savedIds[0]}` : "/dashboard/trips"} className={btnPrimary}>
            {undone === null && savedIds.length === 1 ? t("openTrip") : t("goTrips")}
          </Link>
          <button type="button" onClick={reset} disabled={busy !== null} className={btnGhost}>
            {t("another")}
          </button>
          {undone === null && savedIds.length > 0 && (
            <button type="button" onClick={undo} disabled={busy !== null} className={`${btnGhost} sm:ml-auto`}>
              {busy === "undo" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Undo2 size={16} aria-hidden />} {busy === "undo" ? tc("undoing") : tc("undo")}
            </button>
          )}
        </div>
      </section>
    );
  }

  // ── Il controllo ──────────────────────────────────────────────────────────
  if (items) {
    const chosen = items.filter((i) => i.keep && !i.saved);
    const duplicates = items.filter((i) => i.check.duplicate).length;
    const warned = items.filter((i) => i.trip.warnings.length > 0).length;
    const missing = new Set(chosen.filter((i) => i.check.client.kind === "new" && i.trip.client).map((i) => i.trip.client!.toLowerCase())).size;
    const sums: [number, string][] = [
      [chosen.length, t("sumNew")],
      [duplicates, t("sumDuplicate")],
      [warned, t("sumWarn")],
      [skipped, t("sumSkipped")],
    ];
    return (
      <section className={card}>
        <h2 className="text-xl font-medium text-gr-primary">{table ? tc("step3") : tc("step3").replace("3", "2")}</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {sums.map(([n, label], i) =>
            n > 0 || i === 0 ? (
              <li key={label} className="rounded-full border border-gr-line bg-gr-cream/60 px-3 py-1 text-slate-700">
                <strong className="text-gr-primary">{n.toLocaleString(locale)}</strong> {label}
              </li>
            ) : null,
          )}
        </ul>
        {problemBox}
        {duplicates > 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{t("dupHint")}</p>}
        {chosen.some((i) => i.check.client.kind === "known" && i.check.client.account) && <p className="mt-4 rounded-xl bg-gr-cream px-4 py-3 text-sm text-slate-700">{t("accountHint")}</p>}
        {missing > 0 && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
            <input type="checkbox" checked={addClients} onChange={(e) => setAddClients(e.target.checked)} disabled={busy !== null} className="mt-0.5 h-4 w-4 shrink-0" />
            {t("createClients", { n: missing.toLocaleString(locale) })}
          </label>
        )}
        <ul className="mt-4 divide-y divide-gr-sand-2 overflow-hidden rounded-xl border border-gr-line">
          {items.slice(0, SHOWN).map((item, i) => (
            <TripRow
              key={i}
              item={item}
              first={items.length === 1}
              disabled={busy !== null || item.saved}
              onKeep={(keep) => setItems((prev) => prev?.map((x, j) => (j === i ? { ...x, keep } : x)) ?? null)}
              onChange={(trip) => change(i, trip)}
              onDone={(trip) => recheck(i, trip)}
            />
          ))}
        </ul>
        {items.length > SHOWN && <p className="mt-2 text-xs text-slate-500">{t("showing", { n: SHOWN })}</p>}

        {errorBox}
        <div className="sticky bottom-0 -mx-4 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gr-line bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <button type="button" onClick={() => (table ? setItems(null) : reset())} disabled={busy !== null || savedIds.length > 0} className={btnGhost}>
            {tc("back")}
          </button>
          <button type="button" onClick={save} disabled={busy !== null || chosen.length === 0} className={btnPrimary}>
            {busy === "save" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {progress ? tc("saving", { done: progress.done, total: progress.total }) : chosen.length === 1 ? t("importOne") : t("importN", { n: chosen.length.toLocaleString(locale) })}
          </button>
        </div>
      </section>
    );
  }

  // ── Le colonne (solo elenchi) ─────────────────────────────────────────────
  if (table) {
    const ok = tripColumnsOk(targets);
    return (
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-medium text-gr-primary">{tc("step2")}</h2>
          <button type="button" onClick={reset} disabled={busy !== null} className="text-sm font-medium text-gr-primary underline-offset-2 hover:underline">
            {tc("otherFile")}
          </button>
        </div>
        <p className="mt-1 break-words text-sm text-slate-600">{targets.some((f) => f !== "ignore") ? tc("found", { file, n: table.rows.length.toLocaleString(locale) }) : tc("noHeader")}</p>
        <ColumnPicker table={table} targets={targets} onChange={setTargets} groups={GROUPS.map((g) => ({ label: t(g.label), fields: g.fields.map((f) => ({ value: f, label: t(`f_${f}`) })) }))} />
        {dates && <DateOrderChoice dates={dates} order={dateOrder} onChange={setOrder} />}
        {errorBox}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {!ok && <p className="text-sm text-amber-800">{t("needTrip")}</p>}
          <button type="button" onClick={check} disabled={busy !== null || !ok} className={btnPrimary}>
            {busy === "check" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {busy === "check" ? t("checking") : t("check")}
          </button>
        </div>
      </section>
    );
  }

  // ── I file ────────────────────────────────────────────────────────────────
  return (
    <section className={card}>
      <h2 className="text-xl font-medium text-gr-primary">{t("tripsTitle")}</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
        <li>{t("howDocs")}</li>
        <li>{t("howLists")}</li>
        <li>{t("howIcs")}</li>
      </ul>
      <FileDrop
        busy={busy !== null}
        multiple
        label={busy === "read" ? (progress && progress.total > 1 ? t("readingN", progress) : tc("reading")) : t("pick")}
        hint={t("pickHint", { n: MAX_FILES })}
        accept=".docx,.doc,.pdf,.txt,.ics,.xlsx,.xlsm,.xls,.csv,.tsv"
        onFiles={open}
      />
      {errorBox}
      {problemBox}
      <p className="mt-4 text-xs leading-relaxed text-slate-500">{t("privacy")}</p>
    </section>
  );
}

function TripRow({ item, first, disabled, onKeep, onChange, onDone }: { item: Item; first: boolean; disabled: boolean; onKeep: (keep: boolean) => void; onChange: (trip: ImportTrip) => void; onDone: (trip: ImportTrip) => void }) {
  const t = useTexts(IMPORT_TRIPS_TEXTS);
  const { locale } = useI18n();
  const [open, setOpen] = useState(first);
  const { trip, check, keep } = item;
  const show = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const status = check.duplicate ?? "new";
  const length = trip.days.length;
  const info = [
    trip.start ? (trip.end && trip.end !== trip.start ? `${show(trip.start)} – ${show(trip.end)}` : show(trip.start)) : t("noDates"),
    length === 1 ? t("daysOne") : length > 1 ? t("daysN", { n: length }) : null,
    trip.destination,
    trip.client ?? (check.client.kind === "known" ? check.client.name : null),
  ];
  const client = check.client.kind === "known" ? t("clientKnown", { name: check.client.name }) : check.client.kind === "new" ? t("clientNew") : check.client.kind === "many" ? t("clientMany") : t("noClient");
  const field = (name: "title" | "destination" | "client") => (
    <label className="block text-xs font-medium text-slate-600">
      {t(name)}
      <input
        value={trip[name] ?? ""}
        disabled={disabled}
        maxLength={200}
        onChange={(e) => onChange({ ...trip, [name]: name === "title" ? e.target.value : e.target.value || null })}
        onBlur={() => onDone(trip)}
        className={`mt-1 ${INPUT} font-normal`}
      />
    </label>
  );
  return (
    <li className={keep ? "" : "bg-slate-50"}>
      <div className="flex items-start gap-3 px-3 py-3 sm:px-4">
        <input type="checkbox" aria-label={trip.title} checked={keep} disabled={disabled} onChange={(e) => onKeep(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`break-words text-sm font-medium ${keep ? "text-slate-900" : "text-slate-500"}`}>{trip.title || item.file}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status === "new" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>{t(`st_${status}`)}</span>
          </p>
          <p className="mt-0.5 break-words text-xs text-slate-500">{info.filter(Boolean).join(" · ")}</p>
          {trip.warnings.map((w) => (
            <p key={w} className="mt-1 flex items-start gap-1.5 text-xs text-amber-800">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" aria-hidden /> {t(`w_${w}`)}
            </p>
          ))}
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-gr-primary underline-offset-2 hover:underline">
            <ChevronDown size={14} className={`transition ${open ? "rotate-180" : ""}`} aria-hidden /> {open ? t("close") : t("open")}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-gr-sand-2 bg-gr-cream/40 px-3 py-4 sm:px-4 sm:pl-11">
          <div className="grid gap-3 sm:grid-cols-2">
            {field("title")}
            {field("destination")}
            <StartField trip={trip} disabled={disabled} onChange={onChange} onDone={onDone} />
            <div>
              {field("client")}
              <p className="mt-1 text-xs text-slate-500">{client}</p>
            </div>
          </div>
          {trip.price && (
            <p className="mt-3 text-sm text-slate-700">
              {t("price")}: <strong>{trip.price.toLocaleString(locale, { style: "currency", currency: "EUR" })}</strong>
            </p>
          )}
          {length > 0 && (
            <ol className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border border-gr-line bg-white p-3 sm:p-4">
              {trip.days.map((d, n) => (
                <li key={n} className="text-sm">
                  <p className="font-medium text-gr-primary">
                    {t("dayN", { n: n + 1 })}
                    {d.title ? ` · ${d.title}` : ""}
                  </p>
                  {d.html && <p className="mt-0.5 whitespace-pre-line break-words text-xs leading-relaxed text-slate-600">{plain(d.html)}</p>}
                  {d.activities.map((a, k) => (
                    <p key={k} className="mt-0.5 break-words text-xs leading-relaxed text-slate-600">
                      {a.time && <strong>{a.time} </strong>}
                      {[a.title, a.location].filter(Boolean).join(" · ")}
                    </p>
                  ))}
                  {!d.html && d.activities.length === 0 && !d.title && <p className="text-xs text-slate-400">{t("emptyDay")}</p>}
                </li>
              ))}
            </ol>
          )}
          {(["includes", "excludes", "notes"] as const).map((k) =>
            trip[k] ? (
              <details key={k} className="mt-3 text-sm text-slate-700">
                <summary className="cursor-pointer font-medium text-gr-primary">{t(k)}</summary>
                <p className="mt-1 max-h-60 overflow-y-auto whitespace-pre-line break-words text-xs leading-relaxed">{trip[k]}</p>
              </details>
            ) : null,
          )}
        </div>
      )}
    </li>
  );
}

/** La data si applica quando è completa e vera: mentre si scrive l'anno il viaggio non salta nel 0002. */
function StartField({ trip, disabled, onChange, onDone }: { trip: ImportTrip; disabled: boolean; onChange: (trip: ImportTrip) => void; onDone: (trip: ImportTrip) => void }) {
  const t = useTexts(IMPORT_TRIPS_TEXTS);
  const [value, setValue] = useState(trip.start ?? "");
  const [y, m, d] = value.split("-").map(Number);
  const real = value === "" || (y >= 2000 && y < 2100 && isoIfReal(y, m, d) !== null);
  return (
    <label className="block text-xs font-medium text-slate-600">
      {t("start")}
      <input
        type="date"
        value={value}
        disabled={disabled}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (!real || value === (trip.start ?? "")) return;
          const next = moveTrip(trip, value || null);
          onChange(next);
          onDone(next);
        }}
        className={`mt-1 ${INPUT} font-normal`}
      />
      {!real && <span className="mt-1 block text-red-700">{t("badStart")}</span>}
    </label>
  );
}
