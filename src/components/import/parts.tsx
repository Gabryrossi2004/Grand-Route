"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { IMPORT_TEXTS } from "@/components/import/import.texts";
import { guessDateOrder, parseDate, type DateOrder, type Table } from "@/lib/import/table";

// Parti comuni alle importazioni di clienti e viaggi: scelta del file, colonne, ordine delle date

export const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-lg bg-gr-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gr-primary-dark disabled:opacity-60";
export const btnGhost = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-gr-cream disabled:opacity-60";
export const card = "rounded-2xl border border-gr-line bg-white p-4 shadow-sm sm:p-6";

export function FileDrop({ busy, label, hint, accept, multiple = false, onFiles }: { busy: boolean; label: string; hint: string; accept: string; multiple?: boolean; onFiles: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const send = (files: FileList | null) => {
    const list = [...(files ?? [])];
    if (inputRef.current) inputRef.current.value = "";
    if (list.length) onFiles(list);
  };
  return (
    <>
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
          send(e.dataTransfer.files);
        }}
        disabled={busy}
        className={`mt-4 flex w-full flex-col items-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-10 text-center transition ${over ? "border-gr-accent bg-gr-cream" : "border-slate-300 bg-slate-50 hover:border-gr-accent hover:bg-gr-cream/60"}`}
      >
        {busy ? <Loader2 size={26} className="animate-spin text-gr-primary" aria-hidden /> : <FileSpreadsheet size={26} className="text-gr-primary" aria-hidden />}
        <span className="text-sm font-semibold text-gr-primary">{label}</span>
        <span className="text-xs text-slate-500">{hint}</span>
      </button>
      <input ref={inputRef} type="file" aria-label={label} accept={accept} multiple={multiple} className="hidden" onChange={(e) => send(e.target.files)} />
    </>
  );
}

type Group = { label: string; fields: { value: string; label: string }[] };

export function ColumnPicker<T extends string>({ table, targets, onChange, groups }: { table: Table; targets: T[]; onChange: (next: T[]) => void; groups: Group[] }) {
  const t = useTexts(IMPORT_TEXTS);
  return (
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
              onChange={(e) => onChange(targets.map((x, i) => (i === c ? (e.target.value as T) : x)))}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:border-gr-accent focus:ring-2 focus:ring-gr-sand ${off ? "border-slate-300 text-slate-500" : "border-gr-accent text-slate-900"}`}
            >
              <option value="ignore">{t("f_ignore")}</option>
              <option value="extra">{t("f_extra")}</option>
              {groups.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.fields.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </li>
        );
      })}
    </ul>
  );
}

export type DateHint = { order: DateOrder; sure: boolean; numeric: boolean; sample: string };

/** Giorno/mese o mese/giorno, ricavato da tutte le colonne con date. */
export function dateHint(table: Table, cols: number[]): DateHint {
  const values = table.rows.flatMap((r) => cols.map((c) => r[c])).filter(Boolean);
  return { ...guessDateOrder(values, "dmy"), sample: values.find((v) => /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/.test(v)) ?? "" };
}

export function DateOrderChoice({ dates, order, onChange }: { dates: DateHint; order: DateOrder; onChange: (o: DateOrder) => void }) {
  const t = useTexts(IMPORT_TEXTS);
  const { locale } = useI18n();
  if (!dates.numeric) return null;
  const converted = dates.sample ? parseDate(dates.sample, order, "birth") : null;
  return (
    <fieldset className={`mt-4 rounded-xl border p-4 ${dates.sure ? "border-gr-line" : "border-amber-300 bg-amber-50"}`}>
      <legend className="px-1 text-sm font-medium text-slate-800">{t("dateOrder")}</legend>
      {!dates.sure && <p className="mb-2 text-sm text-amber-900">{t("dateUnsure")}</p>}
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-700">
        {(["dmy", "mdy"] as const).map((o) => (
          <label key={o} className="flex cursor-pointer items-center gap-2">
            <input type="radio" name="date-order" checked={order === o} onChange={() => onChange(o)} /> {t(o)}
          </label>
        ))}
      </div>
      {converted && (
        <p className="mt-2 text-xs text-slate-600">
          {t("dateExample", { raw: dates.sample, date: new Date(`${converted}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) })}
        </p>
      )}
    </fieldset>
  );
}
