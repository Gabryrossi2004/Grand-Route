"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, FileText, Loader2, Mail, Plus, Printer, Trash2, X } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { deleteQuickQuote, saveQuickQuote } from "@/lib/actions/quickQuote";
import type { Letterhead } from "@/lib/letterhead";
import { formatEuro } from "@/lib/price";
import { editLine, isBlankLine, lineTotals, MAX_LINES, MAX_QTY, newLine, quoteTotals, type QuickQuote, type QuoteField, type QuoteLine } from "@/lib/quickQuote";
import AmountBox, { BOX } from "./AmountBox";
import { quoteEmailHref, quoteWordHref } from "@/lib/office/links";
import QuickQuotePrint from "./QuickQuotePrint";
import { QUICK_TEXTS } from "./quickQuote.texts";

// Il preventivo rapido: una tabella che si salva da sola. Al computer ogni voce è una riga; sul telefono il nome sta sopra i suoi numeri.
const GRID = "grid grid-cols-[minmax(0,1fr)_3.25rem_minmax(0,1fr)_minmax(0,1fr)] gap-x-1.5 sm:grid-cols-[minmax(0,1fr)_3.5rem_7rem_5rem_7rem_7.5rem_2.25rem] sm:gap-x-2";
// vista per il cliente, senza netto e commissione
const GRID_CLIENT = "grid grid-cols-1 gap-x-1.5 sm:grid-cols-[minmax(0,1fr)_3.5rem_7.5rem_2.25rem] sm:gap-x-2";
const NAME = "col-span-full sm:col-span-1";
const QTY = "absolute right-11 w-12 sm:static sm:w-auto"; // sul telefono sta accanto al nome
const WAIT = 900;
const START_LINES = 3;

type Status = { kind: "idle" | "saving" | "saved" } | { kind: "error"; message: string; conflict?: boolean };

const blank = () => newLine(crypto.randomUUID());
const isEmpty = (q: QuickQuote) => !q.title.trim() && !q.client_name.trim() && !q.notes.trim() && q.lines.every(isBlankLine);

type AmountCellProps = {
  line: QuoteLine;
  index: number;
  field: QuoteField;
  label: string;
  onEdit: (lineId: string, edit: (l: QuoteLine) => QuoteLine) => void;
  onEnter: (e: KeyboardEvent<HTMLInputElement>, index: number, column: string) => void;
};

function AmountCell({ line, index, field, label, onEdit, onEnter }: AmountCellProps) {
  return (
    <span role="cell">
      <AmountBox
        value={line[field]}
        calculated={line.calc === field}
        label={label}
        cell={`${index}-${field}`}
        decimals={field === "pct" ? 0 : 2}
        className="max-sm:px-1 max-sm:text-xs"
        onChange={(v) => onEdit(line.id, (l) => editLine(l, field, v))}
        onKeyDown={(e) => onEnter(e, index, field)}
      />
    </span>
  );
}

export default function QuickQuoteEditor({ id, rev, initial, head }: { id: string; rev: string | null; initial: QuickQuote; head: Letterhead }) {
  const t = useTexts(QUICK_TEXTS);
  const { locale } = useI18n();
  const router = useRouter();
  // le righe vuote di partenza hanno un nome fisso: il server e il browser devono disegnare la stessa cosa
  const [quote, setQuote] = useState<QuickQuote>(() => (initial.lines.length ? initial : { ...initial, lines: Array.from({ length: START_LINES }, (_, i) => newLine(`inizio-${i}`)) }));
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [removed, setRemoved] = useState<{ line: QuoteLine; at: number } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [opening, setOpening] = useState(false);
  const [writing, setWriting] = useState<"word" | "email" | null>(null); // salva prima di scaricare il file
  const [focusId, setFocusId] = useState<string | null>(null);
  const [forClient, setForClient] = useState(false); // commissione (e netto) nascosti, sullo schermo e in stampa
  const [withNotes, setWithNotes] = useState(false); // le note sono interne: nella stampa per il cliente vanno solo se lo si chiede

  // ── Salvataggio: uno alla volta, poco dopo l'ultima modifica ──
  const latest = useRef(quote);
  const dirty = useRef(false);
  const saving = useRef(false);
  const running = useRef<Promise<void> | null>(null);
  const stopped = useRef(false); // cambiato altrove o eliminato: non si scrive più
  const isNew = useRef(rev === null);
  const prev = useRef<string[]>(rev ? [rev] : []);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function save(): Promise<void> {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!dirty.current || saving.current || stopped.current) return Promise.resolve();
    return (running.current = write());
  }
  async function write() {
    if (isNew.current && prev.current.length === 0 && isEmpty(latest.current)) {
      dirty.current = false;
      setStatus({ kind: "idle" });
      return;
    }
    dirty.current = false;
    saving.current = true;
    setStatus({ kind: "saving" });
    const next = crypto.randomUUID();
    const result = await saveQuickQuote({ id, rev: next, prev: prev.current, isNew: isNew.current }, latest.current).catch(() => null);
    saving.current = false;
    if (result?.ok) {
      prev.current = [next];
      isNew.current = false;
      if (dirty.current) schedule();
      else setStatus({ kind: "saved" });
    } else if (result && "conflict" in result && result.conflict) {
      stopped.current = true;
      setStatus({ kind: "error", message: result.error, conflict: true });
    } else {
      // senza risposta non si sa se ha salvato: la prossima volta vale anche questo numero
      if (!result) prev.current = [...prev.current, next].slice(-20);
      dirty.current = true;
      setStatus({ kind: "error", message: result?.error ?? t("offline") });
    }
  }
  function schedule() {
    if (stopped.current) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save(), WAIT);
  }
  /** Salva tutto adesso, anche se un salvataggio è già partito. Falso se non ci riesce. */
  async function flush(): Promise<boolean> {
    await running.current;
    await save();
    return !dirty.current && !stopped.current && !isNew.current;
  }
  function change(patch: Partial<QuickQuote>) {
    latest.current = { ...latest.current, ...patch };
    dirty.current = true;
    setQuote(latest.current);
    schedule();
  }

  // Cambiando pagina o scheda si salva subito quello che manca; chiudendo il browser troppo presto si viene avvisati
  const saveNow = useRef(save);
  useEffect(() => {
    saveNow.current = save;
  });
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && void saveNow.current();
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!stopped.current && (dirty.current || saving.current)) {
        void saveNow.current();
        e.preventDefault();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      void saveNow.current();
    };
  }, []);

  // ── Voci ──
  const lines = quote.lines;
  const setLines = (next: QuoteLine[]) => change({ lines: next });
  const updateLine = (lineId: string, edit: (l: QuoteLine) => QuoteLine) => setLines(latest.current.lines.map((l) => (l.id === lineId ? edit(l) : l)));
  function addLine() {
    if (latest.current.lines.length >= MAX_LINES) return;
    const line = blank();
    setLines([...latest.current.lines, line]);
    setFocusId(line.id);
  }
  function removeLine(line: QuoteLine) {
    const at = latest.current.lines.findIndex((l) => l.id === line.id);
    setLines(latest.current.lines.filter((l) => l.id !== line.id));
    setRemoved(isBlankLine(line) ? null : { line, at });
  }
  function undoRemove() {
    if (!removed) return;
    const next = [...latest.current.lines];
    next.splice(removed.at, 0, removed.line);
    setLines(next);
    setRemoved(null);
  }
  // Invio: alla riga sotto, stessa colonna; dall'ultima riga ne aggiunge una
  function onEnter(e: KeyboardEvent<HTMLInputElement>, index: number, column: string) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (index === lines.length - 1) return addLine();
    const below = e.currentTarget.closest('[role="table"]')?.querySelector<HTMLInputElement>(`[data-cell="${index + 1}-${column}"]`);
    below?.focus();
    below?.select();
  }

  async function onDelete() {
    if (!window.confirm(t("confirmDelete"))) return;
    setDeleting(true);
    stopped.current = true;
    const result = await deleteQuickQuote(id).catch(() => null);
    if (result?.ok) return router.push("/dashboard/preventivi/rapidi");
    stopped.current = false;
    setDeleting(false);
    setStatus({ kind: "error", message: result?.error ?? t("offline") });
  }

  // Il viaggio si crea dalla pagina Nuovo viaggio, che rilegge il preventivo dal database: prima si salva
  async function toTrip() {
    setOpening(true);
    if (await flush()) return router.push(`/dashboard/trips/new?preventivo=${id}`);
    setOpening(false);
  }

  // Anche il Word si fa dal preventivo salvato; esce come lo si vede adesso: intero o per il cliente
  async function toWord() {
    setWriting("word");
    if (await flush()) window.location.assign(quoteWordHref(id, forClient ? { notes: withNotes } : { internal: true }));
    setWriting(null);
  }
  // L'email invece è per il cliente: mai netto e commissione, le note solo se le si sta mostrando nella sua versione
  async function toEmail() {
    setWriting("email");
    if (await flush()) window.location.assign(quoteEmailHref(id, { notes: forClient && withNotes }));
    setWriting(null);
  }

  const totals = quoteTotals(lines);
  const euro = (v: number) => formatEuro(v, locale);
  const percent = (v: number) => `${v.toLocaleString(locale, { maximumFractionDigits: 2 })}%`;
  const grid = forClient ? GRID_CLIENT : GRID;
  const tone = (v: number) => (v < 0 ? "text-red-700" : "text-gr-primary");

  return (
    <div className="max-w-5xl">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">
          {t("name")}
          <input value={quote.title} maxLength={200} placeholder={t("namePh")} onChange={(e) => change({ title: e.target.value })} className={`${BOX} mt-1 font-normal`} />
        </label>
        <label className="text-sm font-medium text-slate-700">
          {t("client")}
          <input value={quote.client_name} maxLength={200} placeholder={t("clientPh")} onChange={(e) => change({ client_name: e.target.value })} className={`${BOX} mt-1 font-normal`} />
        </label>
      </div>

      <div className="mb-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        {forClient && <p className="min-w-0 flex-1 basis-72 text-xs text-slate-600">{t("hiddenHint")}</p>}
        <button type="button" aria-pressed={forClient} onClick={() => setForClient((v) => !v)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
          {forClient ? <Eye size={16} aria-hidden /> : <EyeOff size={16} aria-hidden />} {t(forClient ? "fullView" : "hideCommission")}
        </button>
      </div>

      <div role="table" aria-label={t("tableLabel")} className="overflow-hidden rounded-2xl border border-gr-line bg-white">
        <div role="row" className={`${grid} relative border-b border-gr-line bg-gr-cream px-3 py-2.5 text-xs font-semibold text-gr-primary sm:px-4`}>
          <span role="columnheader" className={NAME}>{t("item")}</span>
          <span role="columnheader" className={`${QTY} top-2.5 text-right sm:pr-2`}>{t("qty")}</span>
          {forClient ? (
            <span role="columnheader" className="text-right sm:pr-2">{t("price")}</span>
          ) : (
            <>
              <span role="columnheader" className="text-right sm:pr-2">{t("net")}</span>
              <span role="columnheader" aria-label={t("pct")} className="text-right sm:pr-2">
                <span className="sm:hidden">%</span>
                <span className="hidden sm:inline">{t("pct")}</span>
              </span>
              <span role="columnheader" className="text-right sm:pr-2">{t("gross")}</span>
              <span role="columnheader" className="text-right">
                <span className="sm:hidden">{t("commissionShort")}</span>
                <span className="hidden sm:inline">{t("commission")}</span>
              </span>
            </>
          )}
          <span aria-hidden className="hidden sm:block" />
        </div>

        {lines.map((line, i) => {
          const n = i + 1;
          const all = lineTotals(line);
          const comm = all.commission;
          const cell = { line, index: i, onEdit: updateLine, onEnter };
          return (
            <div role="row" key={line.id} className={`${grid} relative items-center gap-y-1.5 border-b border-gr-line px-3 py-2.5 sm:px-4 sm:py-1.5`}>
              <span role="cell" className={`${NAME} pr-[5.75rem] sm:pr-0`}>
                <input
                  aria-label={t("itemN", { n })}
                  data-cell={`${i}-label`}
                  value={line.label}
                  maxLength={500}
                  placeholder={i === 0 ? t("itemPh") : undefined}
                  autoFocus={line.id === focusId}
                  onChange={(e) => updateLine(line.id, (l) => ({ ...l, label: e.target.value }))}
                  onKeyDown={(e) => onEnter(e, i, "label")}
                  className={BOX}
                />
              </span>
              <span role="cell" className={`${QTY} top-2.5`}>
                <AmountBox
                  value={line.qty}
                  whole={MAX_QTY}
                  label={t("qtyN", { n })}
                  cell={`${i}-qty`}
                  decimals={0}
                  onChange={(v) => updateLine(line.id, (l) => ({ ...l, qty: v ?? 1 }))}
                  onKeyDown={(e) => onEnter(e, i, "qty")}
                />
              </span>
              {!forClient && <AmountCell {...cell} field="net" label={t("netN", { n })} />}
              {!forClient && <AmountCell {...cell} field="pct" label={t("pctN", { n })} />}
              <AmountCell {...cell} field="gross" label={t(forClient ? "priceN" : "grossN", { n })} />
              {!forClient && <span role="cell" className={`min-w-0 break-words text-right text-xs tabular-nums sm:text-sm ${comm === null ? "text-slate-400" : tone(comm)}`}>{comm === null ? "–" : euro(comm)}</span>}
              <span role="cell" className="absolute right-2 top-3 text-right sm:static">
                <button type="button" aria-label={t("removeN", { n })} title={t("removeN", { n })} onClick={() => removeLine(line)} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-gr-cream hover:text-red-700">
                  <X size={16} aria-hidden />
                </button>
              </span>
              {line.qty > 1 && (forClient ? all.gross !== null : comm !== null) && (
                <span role="cell" className="col-span-full text-xs tabular-nums text-slate-600">
                  {forClient ? t("lineTotalClient", { n: line.qty, gross: euro(all.gross ?? 0) }) : t("lineTotal", { n: line.qty, net: euro(all.net ?? 0), gross: euro(all.gross ?? 0) })}
                </span>
              )}
            </div>
          );
        })}

        <div role="row" className={`${grid} gap-y-1 bg-gr-cream px-3 py-3 text-xs font-semibold tabular-nums text-gr-primary sm:px-4 sm:text-sm`}>
          <span role="cell" className={`${NAME} text-sm`}>{t("total")}</span>
          <span aria-hidden className="hidden sm:block" />
          {!forClient && <span role="cell" className="min-w-0 break-words text-right sm:pr-2">{euro(totals.net)}</span>}
          {!forClient && <span role="cell" className="text-right sm:pr-2">{totals.pct === null ? "–" : percent(totals.pct)}</span>}
          <span role="cell" className="min-w-0 break-words text-right sm:pr-2">{euro(totals.gross)}</span>
          {!forClient && <span role="cell" className={`min-w-0 break-words text-right ${tone(totals.commission)}`}>{euro(totals.commission)}</span>}
          <span aria-hidden className="hidden sm:block" />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" onClick={addLine} disabled={lines.length >= MAX_LINES} className="inline-flex items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream disabled:opacity-60">
          <Plus size={16} aria-hidden /> {t("add")}
        </button>
        {removed && (
          <p role="status" className="text-sm text-slate-600">
            {t("removed")}{" "}
            <button type="button" onClick={undoRemove} className="font-medium text-gr-primary underline">{t("undo")}</button>
          </p>
        )}
      </div>
      {!forClient && totals.incomplete > 0 && <p className="mt-2 text-sm text-amber-800">{t(totals.incomplete === 1 ? "incomplete_one" : "incomplete_other", { n: totals.incomplete })}</p>}
      {!forClient && <p className="mt-2 max-w-3xl text-xs text-slate-600">{t("help")} {t("hideHelp")}</p>}

      {forClient && quote.notes.trim() && (
        <label className="mt-5 flex w-fit items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={withNotes} onChange={(e) => setWithNotes(e.target.checked)} /> {t("showNotes")}
        </label>
      )}
      {(!forClient || withNotes) && (
        <label className="mt-5 block text-sm font-medium text-slate-700">
          {t("notes")}
          <textarea value={quote.notes} maxLength={10000} rows={5} placeholder={t("notesPh")} onChange={(e) => change({ notes: e.target.value })} className={`${BOX} mt-1 font-normal`} />
        </label>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div aria-live="polite" className="min-w-0 text-sm text-slate-600">
          {status.kind === "idle" && t("autosave")}
          {status.kind === "saving" && <span className="inline-flex items-center gap-1.5"><Loader2 size={14} className="animate-spin" aria-hidden /> {t("saving")}</span>}
          {status.kind === "saved" && <span className="inline-flex items-center gap-1.5 text-green-800"><Check size={14} aria-hidden /> {t("saved")}</span>}
          {status.kind === "error" && (
            <span className="text-red-700">
              {status.message}{" "}
              <button type="button" onClick={() => (status.conflict ? window.location.reload() : void save())} className="font-medium underline">{t(status.conflict ? "reload" : "retry")}</button>
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onDelete} disabled={deleting} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60">
            <Trash2 size={15} aria-hidden /> {t("remove")}
          </button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
            <Printer size={16} aria-hidden /> {t("print")}
          </button>
          <button type="button" onClick={toWord} disabled={writing !== null || deleting || lines.every(isBlankLine)} className="inline-flex items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream disabled:opacity-60">
            {writing === "word" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <FileText size={16} aria-hidden />} {t("word")}
          </button>
          <button type="button" onClick={toEmail} title={t("emailHint")} disabled={writing !== null || deleting || lines.every(isBlankLine)} className="inline-flex items-center gap-1.5 rounded-lg border border-gr-line bg-white px-4 py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream disabled:opacity-60">
            {writing === "email" ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Mail size={16} aria-hidden />} {t("email")}
          </button>
          <button type="button" onClick={toTrip} disabled={opening || deleting || lines.every(isBlankLine)} className="inline-flex items-center gap-1.5 rounded-lg bg-gr-primary px-4 py-2 text-sm font-medium text-white hover:bg-gr-primary-dark disabled:opacity-60">
            {t("toTrip")} {opening ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <ArrowRight size={16} aria-hidden />}
          </button>
        </div>
      </div>
      <QuickQuotePrint quote={quote} head={head} forClient={forClient} withNotes={withNotes} />
    </div>
  );
}
