"use client";

import { useRef, useState } from "react";
import { Check, IdCard, LoaderCircle } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { useZefiroFiles } from "@/components/import/useZefiroFiles";
import { nationalityName } from "@/lib/idDocument/countries";
import type { IdData } from "@/lib/idDocument/read";
import { DOCUMENT_READER_TEXTS } from "./documentReader.texts";

type Label = Parameters<ReturnType<typeof useI18n>["t"]>[0];
type Row = { field: string; label: string; value: string; shown: string; sure: boolean; before: string; used: boolean };
type State = { step: "idle" | "busy" } | { step: "error"; text: "notFound" | "badFormat" | "badPdf" | "noStart" } | { step: "done"; rows: Row[]; missing: string[]; front: boolean };

/** Dalla foto del documento ai campi della scheda. Riempie i campi vuoti; quelli già scritti li cambia solo l'agente. */
export default function DocumentReader({ onFill }: { onFill: (values: Record<string, string>) => void }) {
  const t = useTexts(DOCUMENT_READER_TEXTS);
  const { t: common, lang, locale } = useI18n();
  const [state, setState] = useState<State>({ step: "idle" });
  const [over, setOver] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const turn = useRef(0);

  function toRows(data: IdData): { rows: Row[]; missing: string[] } {
    const form = box.current?.closest("form");
    const now = form ? new FormData(form) : new FormData();
    const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
    const own = data.passport ? "passport" : "id_card";
    const fields: { field: string; label: string; value: string | null; sure: boolean; kind?: "date" | "sex"; need?: boolean }[] = [
      { field: "full_name", label: t("name"), value: data.fullName, sure: false, need: true },
      { field: "date_of_birth", label: common("details.birthDate"), value: data.birth, sure: data.sure.birth, kind: "date", need: true },
      { field: "place_of_birth", label: common("details.birthPlace"), value: data.birthPlace, sure: false, need: data.passport },
      { field: "gender", label: common("details.gender"), value: data.sex, sure: true, kind: "sex" },
      { field: "nationality", label: common("details.nationality"), value: nationalityName(data.nationality, lang), sure: true, need: true },
      { field: "fiscal_code", label: common("details.fiscalCode"), value: data.fiscalCode, sure: true },
      { field: "residence_address", label: common("details.address"), value: data.address, sure: false },
      { field: `${own}_number`, label: common((data.passport ? "details.passportNumber" : "details.idNumber") as Label), value: data.number, sure: data.sure.number, need: true },
      { field: `${own}_issue_date`, label: common((data.passport ? "details.passportIssue" : "details.idIssue") as Label), value: data.issued, sure: false, kind: "date", need: data.passport },
      { field: `${own}_expiry`, label: common((data.passport ? "details.passportExpiry" : "details.idExpiry") as Label), value: data.expiry, sure: data.sure.expiry, kind: "date", need: true },
    ];
    const show = (value: string, kind?: "date" | "sex") => (kind === "date" ? day(value) : kind === "sex" ? common(value === "F" ? "details.genderF" : "details.genderM") : value);
    const same = (a: string, b: string) => a.replace(/\s+/g, " ").trim().toLowerCase() === b.replace(/\s+/g, " ").trim().toLowerCase();
    const rows = fields.flatMap(({ field, label, value, sure, kind }): Row[] => {
      if (!value) return [];
      const old = String(now.get(field) ?? "").trim();
      return [{ field, label, value, shown: show(value, kind), sure, before: old && !same(old, value) ? show(old, kind) : "", used: false }];
    });
    return { rows, missing: fields.filter((f) => f.need && !f.value).map((f) => f.label.toLowerCase()) };
  }

  async function read(files: File[]) {
    if (!files.length) return;
    const mine = ++turn.current;
    setState({ step: "busy" });
    try {
      const { readFiles } = await import("@/lib/idDocument/browser");
      const data = await readFiles(files);
      if (mine !== turn.current) return;
      if (!data) return setState({ step: "error", text: "notFound" });
      const { rows, missing } = toRows(data);
      onFill(Object.fromEntries(rows.filter((r) => !r.before).map((r) => [r.field, r.value])));
      setState({ step: "done", rows, missing, front: !data.passport && !data.issued });
    } catch (error) {
      if (mine !== turn.current) return;
      const why = error instanceof Error && "why" in error ? error.why : "start";
      setState({ step: "error", text: why === "format" ? "badFormat" : why === "pages" ? "badPdf" : "noStart" });
    }
  }
  useZefiroFiles((files) => void read(files));

  function use(row: Row) {
    onFill({ [row.field]: row.value });
    setState((s) => (s.step === "done" ? { ...s, rows: s.rows.map((r) => (r.field === row.field ? { ...r, used: true } : r)) } : s));
  }

  const busy = state.step === "busy";
  return (
    <div
      ref={box}
      role="group"
      aria-label={t("title")}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!busy) void read([...e.dataTransfer.files]);
      }}
      className={`rounded-lg border border-dashed p-4 ${over ? "border-gr-accent bg-gr-cream" : "border-gr-line bg-gr-cream/50"}`}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-gr-primary">
        <IdCard size={18} className="shrink-0 text-gr-accent-strong" aria-hidden /> {over ? t("drop") : t("title")}
      </p>
      {state.step !== "done" && <p className="mt-1 text-xs leading-relaxed text-slate-600">{t("intro")}</p>}
      <div aria-live="polite">
        {busy && (
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-700">
            <LoaderCircle size={16} className="shrink-0 animate-spin text-gr-accent-strong" aria-hidden />
            <span>{t("reading")} <span className="text-xs text-slate-500">{t("readingFirst")}</span></span>
          </p>
        )}
        {state.step === "error" && <p role="alert" className="mt-3 text-sm text-red-700">{t(state.text)}</p>}
        {state.step === "done" && (
          <>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{t("done")}</p>
            <dl className="mt-3 divide-y divide-gr-sand text-sm">
              {state.rows.map((r) => (
                <div key={r.field} className="py-1.5 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-3">
                  <dt className="text-xs leading-5 text-slate-500">{r.label}</dt>
                  <dd className="min-w-0 break-words text-slate-900">
                    {r.shown}
                    {!r.sure && <span className="ml-2 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">{t("toCheck")}</span>}
                    {r.before && !r.used && (
                      <span className="mt-1 block text-xs text-slate-600">
                        {t("kept", { value: r.before })}{" "}
                        <button type="button" onClick={() => use(r)} className="font-medium text-gr-accent-strong underline underline-offset-2">{t("use")}</button>
                      </span>
                    )}
                    {r.used && <span className="ml-2 inline-flex items-center gap-1 text-xs text-green-700"><Check size={13} aria-hidden /> {t("used")}</span>}
                  </dd>
                </div>
              ))}
            </dl>
            {state.missing.length > 0 && <p className="mt-2 text-xs text-slate-600">{t("missing", { list: state.missing.join(", ") })}</p>}
            {state.front && <p className="mt-2 text-xs text-slate-600">{t("otherSide")}</p>}
          </>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept="image/*,.pdf"
        aria-label={t("choose")}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          void read(files);
        }}
      />
      {!busy && (
        <button type="button" onClick={() => input.current?.click()} className="mt-3 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
          {state.step === "done" ? t("again") : t("choose")}
        </button>
      )}
    </div>
  );
}
