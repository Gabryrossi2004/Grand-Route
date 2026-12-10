"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Briefcase, Check, Copy, CornerDownLeft, Mail, Phone, Plane, Search, Sparkles, User, X } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { confirmZefiroAction, runZefiroCommand, type Choice, type CommandResult, type ListRow, type PersonCard } from "@/app/dashboard/zefiroCommandActions";
import { parseCommand, type ContactField } from "@/lib/zefiroCommand";
import { fill } from "@/lib/i18n/texts";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";

const FIELD_KEY = {
  phone: "fieldPhone", email: "fieldEmail", address: "fieldAddress", birth: "fieldBirth",
  fiscal: "fieldFiscal", passport: "fieldPassport", idcard: "fieldIdcard", notes: "fieldNotes",
} as const;

const TRIP_ID = /\/dashboard\/trips\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i;

function CopyButton({ value }: { value: string }) {
  const t = useTexts(ZCMD_TEXTS);
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1 rounded-md border border-gr-line px-2 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream"
    >
      {done ? <Check size={12} aria-hidden /> : <Copy size={12} aria-hidden />}
      {done ? t("copied") : t("copy")}
    </button>
  );
}

function PersonResult({ person, onGo }: { person: PersonCard; onGo: (href: string) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const fields = Object.keys(person.values) as ContactField[];
  return (
    <div className="rounded-xl border border-gr-line bg-white p-3">
      <div className="flex items-center gap-2">
        {person.type === "client" ? <User size={14} className="shrink-0 text-gr-accent-strong" aria-hidden /> : <Briefcase size={14} className="shrink-0 text-gr-accent-strong" aria-hidden />}
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-gr-primary">{person.name}</p>
        <span className="shrink-0 rounded-full bg-gr-cream px-2 py-0.5 text-[10px] font-medium text-slate-500">{t(person.type)}</span>
      </div>
      <dl className="mt-2 space-y-2">
        {fields.map((f) => {
          let value = person.values[f] ?? null;
          if (value && f === "birth") value = new Date(`${value}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
          return (
            <div key={f}>
              <dt className="text-[11px] text-slate-500">{t(FIELD_KEY[f])}</dt>
              <dd className="flex flex-wrap items-center gap-2">
                {value ? (
                  <>
                    <span className="break-all text-sm font-medium text-slate-900">{value}</span>
                    <span className="flex gap-1">
                      {f === "phone" && (
                        <a href={`tel:${value.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 rounded-md border border-gr-line px-2 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream">
                          <Phone size={12} aria-hidden /> {t("call")}
                        </a>
                      )}
                      {f === "email" && (
                        <a href={`mailto:${value}`} className="inline-flex items-center gap-1 rounded-md border border-gr-line px-2 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream">
                          <Mail size={12} aria-hidden /> {t("write")}
                        </a>
                      )}
                      <CopyButton value={value} />
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-slate-400">{t("notOnFile")}</span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <button type="button" onClick={() => onGo(person.href)} className="mt-2 text-xs font-medium text-gr-accent-strong hover:underline">
        {t("openRecord")} →
      </button>
    </div>
  );
}

function ChoiceRow({ choice, onGo }: { choice: Choice; onGo: (href: string) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const Icon = choice.type === "trip" ? Plane : choice.type === "client" ? User : Briefcase;
  const date = choice.date ? new Date(`${choice.date}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : null;
  return (
    <button type="button" onClick={() => onGo(choice.href)} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-gr-cream">
      <Icon size={15} className="shrink-0 text-gr-accent-strong" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-slate-900">{choice.label}</span>
        <span className="block truncate text-[11px] text-slate-500">{[t(choice.type), choice.sub, date].filter(Boolean).join(" · ")}</span>
      </span>
    </button>
  );
}

// La stellina: avvisa che la risposta è stata scritta con l'AI
function AiStar({ label }: { label?: string }) {
  const t = useTexts(ZCMD_TEXTS);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gr-accent/15 px-2 py-0.5 text-[10px] font-semibold text-gr-accent-strong" title={t("aiBadge")}>
      <Sparkles size={11} aria-hidden /> {label ?? t("aiBadge")}
    </span>
  );
}

function RowList({ rows, onGo }: { rows: ListRow[]; onGo: (href: string) => void }) {
  return (
    <ul className="divide-y divide-gr-line/70 overflow-hidden rounded-xl border border-gr-line bg-white">
      {rows.map((row, index) => {
        const body = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-slate-900">{row.label}</span>
              {row.sub && <span className="block truncate text-[11px] text-slate-500">{row.sub}</span>}
            </span>
            {row.tag && (
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${row.tone === "ok" ? "bg-emerald-100 text-emerald-800" : "bg-gr-cream text-slate-600"}`}>{row.tag}</span>
            )}
          </>
        );
        const tone = row.tone === "alert" ? "border-l-2 border-l-red-400" : "";
        return (
          <li key={`${row.label}-${index}`} className={tone}>
            {row.href ? (
              <button type="button" onClick={() => onGo(row.href!)} className="flex w-full items-center gap-2 px-2.5 py-2 text-left hover:bg-gr-cream">
                {body}
              </button>
            ) : (
              <div className="flex items-center gap-2 px-2.5 py-2">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ConfirmCard({ result, onDone, onCancel }: { result: Extract<CommandResult, { kind: "confirm" }>; onDone: (next: CommandResult) => void; onCancel: () => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const [working, setWorking] = useState(false);
  return (
    <div className="rounded-xl border border-gr-accent/40 bg-white p-3">
      <p className="text-sm font-semibold text-gr-primary">{result.title}</p>
      {result.lines.length > 0 && (
        <ul className="mt-1.5 space-y-0.5">
          {result.lines.map((line, index) => (
            <li key={index} className="text-xs text-slate-600">{line}</li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={working}
          onClick={() => {
            setWorking(true);
            void confirmZefiroAction(result.payload).then(onDone, () => onDone({ kind: "none", reason: "error", message: t("errAction") }));
          }}
          className="rounded-lg bg-gr-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-gr-primary-dark disabled:opacity-50"
        >
          {working ? t("working") : result.confirmLabel}
        </button>
        <button type="button" disabled={working} onClick={onCancel} className="rounded-lg border border-gr-line px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-gr-cream disabled:opacity-50">
          {t("cancel")}
        </button>
      </div>
    </div>
  );
}

// La barra di Zefiro: si scrive cosa si vuole fare e ci porta lì o risponde. Nessuna AI: costo zero.
export default function ZefiroCommandBar({
  pathname,
  onGo,
  onActiveChange,
  inputRef,
  onAskHow,
}: {
  pathname: string;
  onGo: (href: string) => void;
  onActiveChange: (active: boolean) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onAskHow: () => void;
}) {
  const t = useTexts(ZCMD_TEXTS);
  const [text, setText] = useState("");
  const [result, setResult] = useState<CommandResult | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const [openingAi, setOpeningAi] = useState(false);
  const [pending, startTransition] = useTransition();
  const [aiPending, setAiPending] = useState(false);
  const alive = useRef(true);
  const onActiveChangeRef = useRef(onActiveChange);
  useEffect(
    () => () => {
      alive.current = false;
      onActiveChangeRef.current(false); // la barra si chiude: il menu torna a mostrare le sue voci
    },
    [],
  );

  const active = text.trim().length > 0 || result !== null || pending || opening !== null;
  useEffect(() => {
    onActiveChange(active);
  }, [active, onActiveChange]);

  function reset() {
    setText("");
    setResult(null);
    setOpening(null);
    setOpeningAi(false);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value || pending) return;
    setResult(null);
    const intent = parseCommand(value);
    if (intent.kind === "empty") {
      setResult({ kind: "none", reason: "noMatch" });
      return;
    }
    // le pagine si aprono subito, senza interrogare il server
    if (intent.kind === "page") {
      setOpening("");
      onGo(intent.href);
      return;
    }
    // una frase libera potrebbe finire all'AI: si avvisa subito con la stellina (la ricerca normale parte comunque per prima)
    setAiPending(intent.kind === "ai" || intent.kind === "help" || (intent.kind === "search" && value.split(/\s+/).length >= 4));
    startTransition(async () => {
      const found = await runZefiroCommand(value, TRIP_ID.exec(pathname)?.[1] ?? null);
      if (!alive.current) return;
      setAiPending(false);
      if (found.kind === "go") {
        setOpening(found.label);
        setOpeningAi(!!found.ai);
        onGo(found.href);
      } else setResult(found);
    });
  }

  const go = (href: string) => {
    setOpening("");
    onGo(href);
  };

  return (
    <div>
      <form onSubmit={submit} role="search" className="flex items-center gap-1.5 rounded-xl border border-gr-line bg-white px-2.5 py-1.5 focus-within:border-gr-accent focus-within:ring-2 focus-within:ring-gr-accent/30">
        <Search size={15} className="shrink-0 text-slate-400" aria-hidden />
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (result) setResult(null);
          }}
          placeholder={t("placeholder")}
          aria-label={t("inputAria")}
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={200}
          className="min-w-0 flex-1 appearance-none border-0 bg-transparent p-0 py-1 text-base text-slate-900 shadow-none outline-none ring-0 placeholder:text-slate-400 focus:border-0 focus:shadow-none focus:outline-none focus:ring-0 sm:text-sm"
        />
        {text && (
          <button type="button" onClick={() => { reset(); inputRef.current?.focus(); }} aria-label={t("clear")} className="rounded p-1 text-slate-400 hover:text-slate-700">
            <X size={14} aria-hidden />
          </button>
        )}
        <button type="submit" aria-label={t("go")} disabled={!text.trim() || pending} className="rounded-lg bg-gr-primary p-1.5 text-white hover:bg-gr-primary-dark disabled:opacity-40">
          <CornerDownLeft size={14} aria-hidden />
        </button>
      </form>

      {!active && <p className="mt-1.5 px-1 text-[11px] leading-snug text-slate-500">{t("examples")}</p>}

      <div aria-live="polite" className="mt-2 space-y-2 empty:hidden">
        {pending && (
          <p className="flex items-center gap-1.5 px-1 text-sm text-slate-500">
            {aiPending && <Sparkles size={14} className="animate-pulse text-gr-accent-strong" aria-hidden />}
            {aiPending ? t("aiThinking") : t("looking")}
          </p>
        )}
        {opening !== null && !pending && (
          <p className="flex items-center gap-1.5 px-1 text-sm text-slate-500">
            {openingAi && <Sparkles size={14} className="text-gr-accent-strong" aria-hidden />}
            {opening ? (openingAi ? opening : fill(t("openingNamed"), { label: opening })) : t("opening")}
          </p>
        )}

        {result?.kind === "people" && result.approx && <p className="px-1 text-xs font-medium text-slate-500">{t("maybe")}</p>}
        {result?.kind === "people" && result.people.map((person) => <PersonResult key={`${person.type}-${person.id}`} person={person} onGo={go} />)}

        {result?.kind === "choices" && (
          <div>
            <p className="px-1 pb-1 text-xs font-medium text-slate-500">{result.approx ? t("maybe") : result.day ? fill(t("pickOneDay"), { n: result.day }) : t("results")}</p>
            {result.items.map((choice) => <ChoiceRow key={choice.href} choice={choice} onGo={go} />)}
          </div>
        )}

        {result?.kind === "list" && (
          <div>
            <p className="px-1 pb-1 text-xs font-medium text-slate-500">{result.title}</p>
            {result.rows.length ? (
              <>
                <RowList rows={result.rows} onGo={go} />
                {!!result.more && <p className="px-1 pt-1 text-[11px] text-slate-500">{fill(t("moreRows"), { n: result.more })}</p>}
              </>
            ) : (
              <p className="rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">{result.empty ?? t("emptyList")}</p>
            )}
          </div>
        )}

        {result?.kind === "answer" && (
          <div className="space-y-2">
            {result.ai && (
              <div className="px-1">
                <AiStar />
              </div>
            )}
            <p className="whitespace-pre-line rounded-xl bg-gr-cream px-3 py-2.5 text-sm leading-relaxed text-slate-800">{result.text}</p>
            {result.rows && result.rows.length > 0 && <RowList rows={result.rows} onGo={go} />}
            {result.href && (
              <button type="button" onClick={() => go(result.href!)} className="px-1 text-xs font-medium text-gr-accent-strong hover:underline">
                {t("openTrip")} →
              </button>
            )}
          </div>
        )}

        {result?.kind === "confirm" && <ConfirmCard result={result} onDone={(next) => setResult(next)} onCancel={reset} />}

        {result?.kind === "done" && (
          <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
            <p className="flex items-center gap-1.5"><Check size={14} aria-hidden /> {result.text}</p>
            {result.href && (
              <button type="button" onClick={() => go(result.href!)} className="mt-1 text-xs font-medium underline">
                {t("openRecord")} →
              </button>
            )}
          </div>
        )}

        {result?.kind === "copy" && (
          <div className="rounded-xl border border-gr-line bg-white p-3">
            <p className="text-sm font-semibold text-gr-primary">{result.label}</p>
            <p className="mt-1 break-all text-xs text-slate-600">{result.path}</p>
            {result.note && <p className="mt-1.5 text-xs text-amber-700">{result.note}</p>}
            <div className="mt-2">
              <CopyButton value={result.path} />
            </div>
          </div>
        )}

        {result?.kind === "none" && (
          <div className="rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">
            <p>
              {result.reason === "noTrip" && (parseCommand(text).kind === "trip" && !(parseCommand(text) as { tripQuery: string }).tripQuery ? t("noTripHere") : t("noTrip"))}
              {result.reason === "noPerson" && t("noPerson")}
              {result.reason === "noMatch" && (result.message ?? t("noMatch"))}
              {result.reason === "dayOutOfRange" && (result.days ? fill(t("daysOnly"), { days: result.days }) : t("noDay"))}
              {result.reason === "error" && (result.message ?? t("error"))}
              {result.reason === "aiLimit" && (result.message ?? t("aiLimit"))}
              {result.reason === "aiOff" && t("aiOff")}
              {result.reason === "signedOut" && t("signedOut")}
            </p>
            {(result.reason === "noMatch" || result.reason === "noTrip") && (
              <button type="button" onClick={onAskHow} className="mt-1.5 text-xs font-medium text-gr-accent-strong hover:underline">
                {t("askHow")} →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
