"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, Undo2 } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import { checkClientRows, completeClientRows, importClientRows, refreshClients, undoClientImport } from "@/app/dashboard/importa/actions";
import {
  buildClients,
  CLIENT_FIELDS,
  DATE_FIELDS,
  guessColumns,
  isClientHeader,
  type ClientField,
  type ColumnTarget,
  type Match,
  type ParsedClient,
} from "@/lib/import/clients";
import { guessDateOrder, MAX_IMPORT_ROWS, parseDate, readTableFile, type DateOrder, type Table } from "@/lib/import/table";
import { saveFile } from "@/lib/nativeShare";

type Status = "new" | "same" | "twice" | "maybe" | "shared";
type Item = ParsedClient & { status: Status; match: Match | null; keep: boolean; saved: boolean };

const CHUNK = 200;
const SHOWN = 150;
const GROUPS: { label: "g_person" | "g_address" | "g_docs" | "g_other"; fields: ClientField[] }[] = [
  { label: "g_person", fields: ["full_name", "first_name", "middle_name", "last_name", "email", "phone", "date_of_birth", "place_of_birth", "nationality", "fiscal_code"] },
  { label: "g_address", fields: ["address", "city", "province", "zip", "country"] },
  { label: "g_docs", fields: ["id_card_number", "id_card_expiry", "passport_number", "passport_expiry"] },
  { label: "g_other", fields: ["notes"] },
];
const STATUS_STYLE: Record<Status, string> = {
  new: "bg-emerald-100 text-emerald-800",
  same: "bg-slate-200 text-slate-700",
  twice: "bg-slate-200 text-slate-700",
  maybe: "bg-amber-100 text-amber-900",
  shared: "bg-emerald-100 text-emerald-800",
};

const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-lg bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60";
const btnGhost = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-gr-cream disabled:opacity-60";
const card = "rounded-2xl border border-gr-line bg-white p-4 shadow-sm sm:p-6";

export default function ImportClients() {
  const t = useTexts(IMPORT_TEXTS);
  const { lang, locale } = useI18n();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<null | "read" | "check" | "save" | "undo">(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [file, setFile] = useState("");
  const [table, setTable] = useState<Table | null>(null);
  const [targets, setTargets] = useState<ColumnTarget[]>([]);
  const [order, setOrder] = useState<DateOrder | null>(null); // scelta dell'agente; altrimenti quella ricavata dal file
  const [caps, setCaps] = useState(true);
  const [items, setItems] = useState<Item[] | null>(null);
  const [noName, setNoName] = useState(0);
  const [complete, setComplete] = useState(true);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [result, setResult] = useState<{ added: number; updated: number } | null>(null);
  const [undone, setUndone] = useState<number | null>(null);

  // a ogni passo si riparte dall'alto (dopo che la pagina nuova è comparsa)
  const step = result ? 4 : items ? 3 : table ? 2 : 1;
  useEffect(() => {
    if (step > 1) window.scrollTo({ top: 0 });
  }, [step]);

  const showDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  // giorno/mese o mese/giorno: si ricava da tutte le colonne con date
  const dates = useMemo(() => {
    if (!table) return null;
    const cols = targets.flatMap((f, i) => (DATE_FIELDS.includes(f as ClientField) ? [i] : []));
    const values = table.rows.flatMap((r) => cols.map((c) => r[c])).filter(Boolean);
    const guess = guessDateOrder(values, "dmy");
    const sample = values.find((v) => /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(v)) ?? "";
    return { ...guess, sample };
  }, [table, targets]);
  const dateOrder: DateOrder = order ?? dates?.order ?? "dmy";

  function reset() {
    setTable(null);
    setItems(null);
    setResult(null);
    setUndone(null);
    setSavedIds([]);
    setOrder(null);
    setError(null);
    setProgress(null);
    setOnlyProblems(false);
  }

  async function open(files: FileList | null) {
    const chosen = files?.[0];
    if (!chosen || busy) return;
    reset();
    setBusy("read");
    const res = await readTableFile(chosen, isClientHeader);
    setBusy(null);
    if (inputRef.current) inputRef.current.value = "";
    if ("error" in res) return setError(t(`err_${res.error}`, { n: MAX_IMPORT_ROWS.toLocaleString(locale) }));
    setFile(chosen.name);
    setTable(res);
    setTargets(guessColumns(res));
  }

  async function template() {
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet(t("backClients"));
    const cols: ClientField[] = ["first_name", "last_name", "email", "phone", "date_of_birth", "place_of_birth", "nationality", "fiscal_code", "address", "zip", "city", "province", "country", "id_card_number", "id_card_expiry", "passport_number", "passport_expiry", "notes"];
    ws.columns = cols.map((c) => ({ header: t(`f_${c}`), key: c, width: 20 }));
    ws.getRow(1).font = { bold: true };
    const buf = await wb.xlsx.writeBuffer();
    await saveFile(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), lang === "en" ? "clients-template.xlsx" : "modello-clienti.xlsx");
  }

  const hasName = targets.includes("full_name") || targets.includes("first_name") || targets.includes("last_name");

  async function check() {
    if (!table || !hasName) return;
    setBusy("check");
    setError(null);
    try {
      const built = buildClients(table, targets, { order: dateOrder, caps, labels: { otherPhone: t("otherPhone"), otherEmail: t("otherEmail") } });
      const res = await checkClientRows(
        built.clients.map(({ row }) => ({ name: row.full_name, email: row.email, phone: row.phone, fiscal_code: row.fiscal_code, date_of_birth: row.date_of_birth })),
      );
      if ("error" in res) setError(res.error);
      else {
        setNoName(built.noName);
        setItems(
          built.clients.map((c, i) => {
            const match = res.matches[i];
            const status: Status = !match ? "new" : match.kind === "same" ? (match.ref.startsWith("row:") ? "twice" : "same") : match.kind;
            return { ...c, match, status, keep: status === "new" || status === "shared", saved: false };
          }),
        );
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!items) return;
    setBusy("save");
    setError(null);
    const todo = items.map((item, i) => ({ item, i })).filter(({ item }) => item.keep && !item.saved);
    const fill = complete ? items.filter((i) => i.status === "same" && !i.keep && i.match).map((i) => ({ id: i.match!.ref, row: i.row })) : [];
    const total = todo.length + fill.length;
    let done = 0;
    let updated = 0;
    const ids = [...savedIds];
    let failed: string | null = null;
    try {
      for (let at = 0; at < todo.length && !failed; at += CHUNK) {
        setProgress({ done, total });
        const part = todo.slice(at, at + CHUNK);
        const res = await importClientRows(part.map(({ item }) => item.row));
        if ("error" in res) failed = res.error;
        else {
          ids.push(...res.ids);
          done += part.length;
          const saved = new Set(part.map((p) => p.i));
          setItems((prev) => prev?.map((x, i) => (saved.has(i) ? { ...x, saved: true } : x)) ?? null);
        }
      }
      for (let at = 0; at < fill.length && !failed; at += CHUNK) {
        setProgress({ done, total });
        const part = fill.slice(at, at + CHUNK);
        const res = await completeClientRows(part);
        if ("error" in res) failed = res.error;
        else {
          updated += res.updated;
          done += part.length;
        }
      }
    } catch {
      failed = t("connectionLost");
    }
    setSavedIds(ids);
    setProgress(null);
    setBusy(null);
    if (failed) setError(ids.length > 0 ? `${failed} ${t("partial", { n: ids.length })}` : failed);
    else {
      setResult({ added: ids.length, updated });
    }
    refreshClients().then(() => router.refresh(), () => {});
  }

  async function undo() {
    if (!window.confirm(savedIds.length === 1 ? t("undoAskOne") : t("undoAsk", { n: savedIds.length }))) return;
    setBusy("undo");
    setError(null);
    try {
      const res = await undoClientImport(savedIds);
      if ("error" in res) setError(res.error);
      else {
        setUndone(res.removed);
        router.refresh();
      }
    } catch {
      setError(t("connectionLost"));
    } finally {
      setBusy(null);
    }
  }

  const errorBox = error && (
    <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {error}
    </p>
  );

  // ── Finito ────────────────────────────────────────────────────────────────
  if (result) {
    return (
      <section className={card}>
        <div className="flex items-start gap-3">
          <CheckCircle2 size={26} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
          <div role="status">
            <h2 className="text-xl font-medium text-gr-primary">{undone === null ? t("doneTitle") : undone === 1 ? t("undoneOne") : t("undone", { n: undone })}</h2>
            {undone === null && (
              <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                <p>{result.added === 1 ? t("doneOne") : t("doneN", { n: result.added })}</p>
                {result.updated > 0 && <p>{t("doneUpdated", { n: result.updated })}</p>}
              </div>
            )}
          </div>
        </div>
        {errorBox}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Link href="/dashboard/clients" className={btnPrimary}>
            {t("goClients")}
          </Link>
          <button type="button" onClick={reset} disabled={busy !== null} className={btnGhost}>
            {t("another")}
          </button>
          {undone === null && savedIds.length > 0 && (
            <button type="button" onClick={undo} disabled={busy !== null} className={`${btnGhost} sm:ml-auto`}>
              {busy === "undo" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Undo2 size={16} aria-hidden />} {busy === "undo" ? t("undoing") : t("undo")}
            </button>
          )}
        </div>
      </section>
    );
  }

  // ── 3. Il controllo ───────────────────────────────────────────────────────
  if (items) {
    const count = (s: Status) => items.filter((i) => i.status === s).length;
    const same = count("same");
    const fresh = count("new") + count("shared");
    const chosen = items.filter((i) => i.keep && !i.saved).length;
    const problem = (i: Item) => i.status === "maybe" || i.status === "shared" || i.issues.length > 0;
    const problems = items.filter(problem).length;
    const list = items.map((item, i) => ({ item, i })).filter(({ item }) => !onlyProblems || problem(item));
    const sums: [number, string][] = [
      [fresh, fresh === 1 ? t("sumNewOne") : t("sumNew")],
      [same, t("sumKnown")],
      [count("twice"), count("twice") === 1 ? t("sumTwiceOne") : t("sumTwice")],
      [count("maybe"), t("sumMaybe")],
      [noName, noName === 1 ? t("sumNoNameOne") : t("sumNoName")],
    ];
    const canSave = chosen > 0 || (complete && same > 0);
    return (
      <section className={card}>
        <h2 className="text-xl font-medium text-gr-primary">{t("step3")}</h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {sums.map(([n, label], i) =>
            n > 0 || i === 0 ? (
              <li key={label} className="rounded-full border border-gr-line bg-gr-cream/60 px-3 py-1 text-slate-700">
                <strong className="text-gr-primary">{n.toLocaleString(locale)}</strong> {label}
              </li>
            ) : null,
          )}
        </ul>
        {(count("maybe") > 0 || count("shared") > 0 || items.some((i) => i.issues.length > 0)) && (
          <div className="mt-4 space-y-1.5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {count("maybe") > 0 && <p>{t("maybeHint")}</p>}
            {count("shared") > 0 && <p>{t("sharedHint")}</p>}
            {items.some((i) => i.issues.length > 0) && <p>{t("issuesHint")}</p>}
          </div>
        )}
        {same > 0 && (
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
            <input type="checkbox" checked={complete} onChange={(e) => setComplete(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
            {same === 1 ? t("completeOne") : t("complete", { n: same })}
          </label>
        )}
        {problems > 0 && problems < items.length && (
          <div className="mt-4 inline-flex rounded-full border border-gr-line p-1 text-sm">
            {[false, true].map((v) => (
              <button key={String(v)} type="button" aria-pressed={onlyProblems === v} onClick={() => setOnlyProblems(v)} className={`rounded-full px-3 py-1 font-medium ${onlyProblems === v ? "bg-gr-primary text-white" : "text-slate-600 hover:bg-gr-cream"}`}>
                {v ? `${t("filterProblems")} (${problems})` : t("filterAll")}
              </button>
            ))}
          </div>
        )}

        <ul className="mt-4 divide-y divide-gr-sand-2 overflow-hidden rounded-xl border border-gr-line">
          {list.slice(0, SHOWN).map(({ item, i }) => (
            <li key={i}>
              <label className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 sm:px-4 ${item.keep ? "" : "bg-slate-50"}`}>
                <input
                  type="checkbox"
                  checked={item.keep}
                  disabled={item.saved || busy !== null}
                  onChange={(e) => setItems((prev) => prev?.map((x, j) => (j === i ? { ...x, keep: e.target.checked } : x)) ?? null)}
                  className="mt-1 h-4 w-4 shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`break-words text-sm font-medium ${item.keep ? "text-slate-900" : "text-slate-500"}`}>{item.row.full_name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[item.status]}`}>
                      {item.status === "shared" ? t("st_shared", { name: item.match?.name ?? "" }) : t(`st_${item.status}`)}
                    </span>
                  </span>
                  <span className="mt-0.5 block break-words text-xs text-slate-500">
                    {[item.row.email, item.row.phone, item.row.date_of_birth && showDate(item.row.date_of_birth), item.row.residence_address].filter(Boolean).join(" · ")}
                  </span>
                  {item.issues.length > 0 && (
                    <span className="mt-1 flex items-start gap-1.5 text-xs text-amber-800">
                      <AlertTriangle size={13} className="mt-0.5" aria-hidden /> {t("issues", { list: item.issues.map((x) => t(`f_${x}`)).join(", ") })}
                    </span>
                  )}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {list.length > SHOWN && <p className="mt-2 text-xs text-slate-500">{t("showing", { n: SHOWN })}</p>}

        {errorBox}
        <div className="sticky bottom-0 -mx-4 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gr-line bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <button type="button" onClick={() => setItems(null)} disabled={busy !== null || savedIds.length > 0} className={btnGhost}>
            {t("back")}
          </button>
          <button type="button" onClick={save} disabled={busy !== null || !canSave} className={btnPrimary}>
            {busy === "save" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {progress ? t("saving", { done: progress.done, total: progress.total }) : chosen === 0 ? t("completeOnly") : chosen === 1 ? t("importOne") : t("importN", { n: chosen.toLocaleString(locale) })}
          </button>
        </div>
      </section>
    );
  }

  // ── 2. Le colonne ─────────────────────────────────────────────────────────
  if (table) {
    const recognised = targets.some((f) => f !== "ignore");
    const converted = dates?.sample ? parseDate(dates.sample, dateOrder, "birth") : null;
    return (
      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-medium text-gr-primary">{t("step2")}</h2>
          <button type="button" onClick={reset} disabled={busy !== null} className="text-sm font-medium text-gr-primary underline-offset-2 hover:underline">
            {t("otherFile")}
          </button>
        </div>
        <p className="mt-1 break-words text-sm text-slate-600">{recognised ? t("found", { file, n: table.rows.length.toLocaleString(locale) }) : t("noHeader")}</p>

        <ul className="mt-4 divide-y divide-gr-sand-2 overflow-hidden rounded-xl border border-gr-line">
          {table.headers.map((h, c) => {
            const label = h || t("column", { n: c + 1 });
            const samples = [...new Set(table.rows.map((r) => r[c]).filter(Boolean))].slice(0, 3);
            const off = targets[c] === "ignore";
            return (
              <li key={c} className={`grid gap-2 px-3 py-3 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center sm:px-4 ${off ? "bg-slate-50" : ""}`}>
                <div className="min-w-0">
                  <p className={`break-words text-sm font-medium ${off ? "text-slate-500" : "text-slate-900"}`}>{label}</p>
                  <p className="truncate text-xs text-slate-500">{samples.join(" · ")}</p>
                </div>
                <select
                  value={targets[c]}
                  aria-label={t("goesTo", { col: label })}
                  onChange={(e) => setTargets((prev) => prev.map((x, i) => (i === c ? (e.target.value as ColumnTarget) : x)))}
                  className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand ${off ? "border-slate-300 text-slate-500" : "border-gr-accent text-slate-900"}`}
                >
                  <option value="ignore">{t("f_ignore")}</option>
                  <option value="extra">{t("f_extra")}</option>
                  {GROUPS.map((g) => (
                    <optgroup key={g.label} label={t(g.label)}>
                      {g.fields.map((f) => (
                        <option key={f} value={f}>
                          {t(`f_${f}`)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </li>
            );
          })}
        </ul>

        {dates?.numeric && (
          <fieldset className={`mt-4 rounded-xl border p-4 ${dates.sure ? "border-gr-line" : "border-amber-300 bg-amber-50"}`}>
            <legend className="px-1 text-sm font-medium text-slate-800">{t("dateOrder")}</legend>
            {!dates.sure && <p className="mb-2 text-sm text-amber-900">{t("dateUnsure")}</p>}
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
              {(["dmy", "mdy"] as const).map((o) => (
                <label key={o} className="flex cursor-pointer items-center gap-2">
                  <input type="radio" name="date-order" checked={dateOrder === o} onChange={() => setOrder(o)} /> {t(o)}
                </label>
              ))}
            </div>
            {converted && <p className="mt-2 text-xs text-slate-600">{t("dateExample", { raw: dates.sample, date: showDate(converted) })}</p>}
          </fieldset>
        )}
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm text-slate-700">
          <input type="checkbox" checked={caps} onChange={(e) => setCaps(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0" />
          {t("caps")}
        </label>

        {errorBox}
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {!hasName && <p className="text-sm text-amber-800">{t("needName")}</p>}
          <button type="button" onClick={check} disabled={busy !== null || !hasName} className={btnPrimary}>
            {busy === "check" && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {busy === "check" ? t("checking") : t("check")}
          </button>
        </div>
      </section>
    );
  }

  // ── 1. Il file ────────────────────────────────────────────────────────────
  return (
    <section className={card}>
      <h2 className="text-xl font-medium text-gr-primary">{t("clientsTitle")}</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">{t("howTo")}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          open(e.dataTransfer.files);
        }}
        disabled={busy !== null}
        className={`mt-4 flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-10 text-center transition ${over ? "border-gr-accent bg-gr-cream" : "border-slate-300 bg-slate-50 hover:border-gr-accent hover:bg-gr-cream/60"}`}
      >
        {busy === "read" ? <Loader2 size={26} className="animate-spin text-gr-primary" aria-hidden /> : <FileSpreadsheet size={26} className="text-gr-primary" aria-hidden />}
        <span className="text-sm font-semibold text-gr-primary">{busy === "read" ? t("reading") : t("pick")}</span>
        <span className="text-xs text-slate-500">{t("pickHint", { n: MAX_IMPORT_ROWS.toLocaleString(locale) })}</span>
      </button>
      <input ref={inputRef} type="file" aria-label={t("pick")} accept=".xlsx,.xlsm,.xls,.csv,.tsv,.txt" className="hidden" onChange={(e) => open(e.target.files)} />
      {errorBox}
      <p className="mt-4 text-xs leading-relaxed text-slate-500">{t("privacy")}</p>
      <button type="button" onClick={template} className="mt-3 text-sm font-medium text-gr-primary underline-offset-2 hover:underline">
        {t("template")}
      </button>
    </section>
  );
}

// ogni campo riconosciuto deve comparire nella scelta (controllo dei tipi)
const listed = new Set<string>(GROUPS.flatMap((g) => g.fields));
if (process.env.NODE_ENV !== "production" && CLIENT_FIELDS.some((f) => !listed.has(f))) console.error("[importa] manca un campo nell'elenco");
