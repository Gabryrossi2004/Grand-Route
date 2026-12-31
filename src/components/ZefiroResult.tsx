"use client";

import { useState } from "react";
import { Briefcase, Check, ChevronDown, Copy, ExternalLink, FileDown, Mail, Phone, Plane, Send, Sparkles, User } from "lucide-react";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { confirmZefiroAction, type Choice, type CommandResult, type ListRow, type PersonCard } from "@/app/dashboard/zefiroCommandActions";
import { parseCommand, type ContactField } from "@/lib/zefiroCommand";
import type { MailDraft } from "@/lib/zefiroTypes";
import { addresses, mailtoHref } from "@/lib/zefiroMail";
import { fill } from "@/lib/i18n/texts";
import { desktopBridge } from "./desktop/bridge";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";
import { sendGmail } from "@/lib/actions/gmail";
import { learnMail } from "./zefiroLearning";
import RecentSearches from "./RecentSearches";
import ZefiroWeb from "./ZefiroWeb";
import { mailStyleOf } from "@/lib/zefiroLearn";

// Le risposte di Zefiro: le stesse nella barra del gestionale e in Zefiro sul computer

const FIELD_KEY = {
  phone: "fieldPhone", email: "fieldEmail", address: "fieldAddress", birth: "fieldBirth",
  fiscal: "fieldFiscal", passport: "fieldPassport", idcard: "fieldIdcard", notes: "fieldNotes",
} as const;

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
            {row.href?.startsWith("https://") ? (
              <a href={row.href} target="_blank" rel="noopener noreferrer" className="flex w-full items-center gap-2 px-2.5 py-2 text-left hover:bg-gr-cream">
                {body}
                <ExternalLink size={13} className="shrink-0 text-gr-accent-strong" aria-hidden />
              </a>
            ) : row.href ? (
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

// Le modifiche vivono nella risposta e non qui: sul computer il riquadro si chiude cliccando altrove, e il testo non deve perdersi
function MailCard({ mail, onChange, onCancel }: { mail: MailDraft; onChange: (next: CommandResult) => void; onCancel: () => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const outlook = desktopBridge()?.sendMail;
  const to = addresses(mail.to);
  const ready = to !== null && mail.text.trim() !== "" && !mail.sending;
  const edit = (change: Partial<MailDraft>) => onChange({ kind: "mail", mail: { ...mail, ...change } });
  const field = "mt-0.5 block w-full rounded-lg border border-gr-line bg-white px-2.5 py-1.5 text-sm font-normal text-slate-900 outline-none focus:border-gr-accent disabled:opacity-60";
  const label = "block text-xs font-medium text-slate-600";
  const button = "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold";
  const main = `${button} bg-gr-primary text-white hover:bg-gr-primary-dark disabled:opacity-50`;
  const other = `${button} border border-gr-line text-gr-primary hover:bg-gr-cream disabled:opacity-50`;
  const canOpen = ready && !outlook;

  async function sendFromGmail() {
    if (!to) return;
    edit({ sending: true, problem: undefined });
    const who = to.join(", ");
    const answer = await sendGmail({ to, subject: mail.subject.trim(), text: mail.text }).catch(() => "unsure" as const);
    if (answer === "sent") return onChange({ kind: "done", text: `${t("mailSentGmail", { to: who })}${await learn()}` });
    if (answer === "unsure") return onChange({ kind: "answer", text: t("mailGmailUnsure", { to: who }) });
    // non è partita di sicuro: il testo resta qui, pronto da riprovare
    edit({ sending: false, gmail: answer === "relink" ? "" : mail.gmail, problem: answer === "signedOut" ? "signedOut" : answer });
  }

  async function send() {
    if (!to || !outlook) return;
    edit({ sending: true });
    const who = to.join(", ");
    // se il programma non risponde non si sa se è partita: meglio dirlo che rischiare di mandarla due volte
    const answer = await outlook({ to, subject: mail.subject.trim(), text: mail.text }).catch(() => "unsure" as const);
    if (answer === "no") window.open(mailtoHref(to, mail.subject.trim(), mail.text));
    const learned = await learn();
    if (answer === "sent") return onChange({ kind: "done", text: `${t("mailSent", { to: who })}${learned}` });
    onChange({ kind: "answer", text: `${t(answer === "queued" ? "mailQueued" : answer === "unsure" ? "mailUnsure" : "mailNoOutlook", { to: who })}${learned}` });
  }
  // il saluto e la chiusura corretti da chi scrive valgono per la prossima email; il testo non esce da qui
  async function learn() {
    if (!mail.drafted) return "";
    return (await learnMail(mail.drafted.lang, mailStyleOf(mail.drafted.text, mail.text))) ? ` ${t("mailLearned")}` : "";
  }

  return (
    <div className="space-y-2 rounded-xl border border-gr-accent/40 bg-white p-3">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-gr-primary"><Mail size={14} className="shrink-0 text-gr-accent-strong" aria-hidden /> {t("mailTitle")}</p>
      {mail.people && (
        <div role="group" aria-label={t("mailWhich")}>
          <p className="text-xs text-slate-600">{t("mailWhich")}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {mail.people.map((p) => (
              <button key={`${p.name}${p.email}`} type="button" aria-pressed={mail.to === p.email} disabled={mail.sending} onClick={() => edit({ to: p.email })} className={`rounded-lg border px-2 py-1 text-left text-xs ${mail.to === p.email ? "border-gr-primary bg-gr-cream" : "border-gr-line hover:bg-gr-cream"}`}>
                <span className="block font-medium text-gr-primary">{p.name}</span>
                <span className="block break-all text-slate-500">{p.email}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {mail.unknown && !to && <p className="text-xs text-amber-700">{t("mailUnknown", { who: mail.unknown })}</p>}
      <label className={label}>
        {t("mailTo")}
        <input type="text" inputMode="email" value={mail.to} disabled={mail.sending} onChange={(e) => edit({ to: e.target.value })} className={field} />
      </label>
      {mail.to.trim() !== "" && !to && <p className="text-xs text-red-700">{t("mailBadTo")}</p>}
      <label className={label}>
        {t("mailSubject")}
        <input type="text" value={mail.subject} maxLength={200} disabled={mail.sending} onChange={(e) => edit({ subject: e.target.value })} className={field} />
      </label>
      <label className={label}>
        {t("mailText")}
        <textarea value={mail.text} rows={8} maxLength={20_000} disabled={mail.sending} onChange={(e) => edit({ text: e.target.value })} className={`${field} leading-relaxed`} />
      </label>
      {mail.gmail && <p className="break-all text-[11px] text-slate-500">{t("mailFrom", { address: mail.gmail })}</p>}
      {mail.problem && <p role="alert" className="text-xs text-red-700">{t(mail.problem === "signedOut" ? "signedOut" : mail.problem === "relink" ? "mailGmailRelink" : mail.problem === "limit" ? "mailGmailLimit" : "mailGmailNo")}</p>}
      <div className="flex flex-wrap gap-2 pt-1">
        {mail.gmail && (
          <button type="button" disabled={!ready} onClick={() => void sendFromGmail()} className={main}>
            <Send size={13} aria-hidden /> {t(mail.sending ? "mailSending" : "mailSendGmail")}
          </button>
        )}
        {outlook ? (
          <button type="button" disabled={!ready} onClick={() => void send()} className={mail.gmail ? other : main}>
            <Send size={13} aria-hidden /> {t(mail.gmail ? "mailSendOutlook" : mail.sending ? "mailSending" : "mailSend")}
          </button>
        ) : (
          <a
            href={canOpen ? mailtoHref(to, mail.subject.trim(), mail.text) : undefined}
            aria-disabled={!canOpen}
            target="_blank"
            rel="noreferrer"
            onClick={() => ready && setTimeout(() => void learn().then((learned) => onChange({ kind: "answer", text: `${t("mailOpened")}${learned}` })), 0)}
            className={!ready ? `${button} cursor-not-allowed bg-slate-200 text-slate-600` : mail.gmail ? other : main}
          >
            <Mail size={13} aria-hidden /> {t("mailOpen")}
          </a>
        )}
        <button type="button" disabled={mail.sending} onClick={onCancel} className="rounded-lg border border-gr-line px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-gr-cream disabled:opacity-50">{t("cancel")}</button>
      </div>
      {mail.gmail === "" && <a href="/dashboard/settings/personalizza#gmail" target="_blank" rel="noreferrer" className="inline-block text-xs font-medium text-gr-accent-strong hover:underline">{t("mailLinkGmail")} →</a>}
    </div>
  );
}

export default function ZefiroResult({
  result,
  text,
  onGo,
  onChange,
  onCancel,
  onAskHow,
}: {
  result: CommandResult;
  /** la domanda a cui risponde */
  text: string;
  onGo: (href: string) => void;
  onChange: (next: CommandResult) => void;
  onCancel: () => void;
  onAskHow: () => void;
}) {
  const t = useTexts(ZCMD_TEXTS);
  const tryWeb = text.trim().length >= 3 && (
    <button type="button" onClick={() => onChange({ kind: "web", q: text.trim().slice(0, 300) })} className="mt-1.5 flex items-center gap-1 text-xs font-medium text-gr-accent-strong hover:underline">
      <Sparkles size={12} aria-hidden /> {t("webTry")}
    </button>
  );
  return (
    <>
      {result.kind === "people" && result.approx && <p className="px-1 text-xs font-medium text-slate-500">{t("maybe")}</p>}
      {result.kind === "people" && result.people.map((person) => <PersonResult key={`${person.type}-${person.id}`} person={person} onGo={onGo} />)}

      {result.kind === "choices" && (
        <div>
          <p className="px-1 pb-1 text-xs font-medium text-slate-500">{result.approx ? t("maybe") : result.day ? fill(t("pickOneDay"), { n: result.day }) : t("results")}</p>
          {result.items.map((choice) => <ChoiceRow key={choice.href} choice={choice} onGo={onGo} />)}
        </div>
      )}

      {result.kind === "list" && (
        <div>
          <p className="px-1 pb-1 text-xs font-medium text-slate-500">{result.title}</p>
          {result.rows.length ? (
            <>
              <RowList rows={result.rows} onGo={onGo} />
              {!!result.more && <p className="px-1 pt-1 text-[11px] text-slate-500">{fill(t("moreRows"), { n: result.more })}</p>}
            </>
          ) : (
            <p className="rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">{result.empty ?? t("emptyList")}</p>
          )}
        </div>
      )}

      {result.kind === "answer" && (
        <div className="space-y-2">
          {result.ai && (
            <div className="px-1">
              <AiStar />
            </div>
          )}
          <p className="whitespace-pre-line rounded-xl bg-gr-cream px-3 py-2.5 text-sm leading-relaxed text-slate-800">{result.text}</p>
          {result.copy && (
            <div className="rounded-xl border border-gr-line bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-gr-primary">{t("copyTitle")}</p>
                <CopyButton value={result.copy} />
              </div>
              <p className="mt-2 max-h-64 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-slate-700">{result.copy}</p>
              {result.copy.includes("[") && <p className="mt-2 text-xs text-slate-500">{t("copyBrackets")}</p>}
            </div>
          )}
          {result.more && (
            <details className="group rounded-xl border border-gr-line bg-white">
              <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-gr-accent-strong [&::-webkit-details-marker]:hidden">
                <ChevronDown size={14} className="transition-transform group-open:rotate-180" aria-hidden /> {t("goDeeper")}
              </summary>
              <p className="whitespace-pre-line px-3 pb-3 text-sm leading-relaxed text-slate-800">{result.more}</p>
            </details>
          )}
          {result.rows && result.rows.length > 0 && <RowList rows={result.rows} onGo={onGo} />}
          {result.askWeb && <div className="px-1">{tryWeb}</div>}
          {result.href && (
            <button type="button" onClick={() => onGo(result.href!)} className="px-1 text-xs font-medium text-gr-accent-strong hover:underline">
              {t("openTrip")} →
            </button>
          )}
        </div>
      )}

      {result.kind === "confirm" && <ConfirmCard result={result} onDone={(next) => onChange(next)} onCancel={onCancel} />}

      {result.kind === "done" && (
        <div className="rounded-xl bg-emerald-50 px-3 py-2.5 text-sm text-emerald-900">
          <p className="flex items-center gap-1.5"><Check size={14} aria-hidden /> {result.text}</p>
          {result.href && (
            <button type="button" onClick={() => onGo(result.href!)} className="mt-1 text-xs font-medium underline">
              {t("openRecord")} →
            </button>
          )}
        </div>
      )}

      {result.kind === "mail" && <MailCard mail={result.mail} onChange={onChange} onCancel={onCancel} />}

      {result.kind === "web" && <ZefiroWeb result={result} onChange={onChange} />}

      {result.kind === "searches" && <RecentSearches full onPick={(q) => onChange({ kind: "web", q })} />}

      {result.kind === "file" && (
        <div className="rounded-xl border border-gr-line bg-white p-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-gr-primary"><FileDown size={14} className="shrink-0 text-gr-accent-strong" aria-hidden /> {result.label}</p>
          <p className="mt-1 text-xs text-slate-600">{t("fileStarted")} {result.note}</p>
          <button type="button" onClick={() => onGo(result.href)} className="mt-2 text-xs font-medium text-gr-accent-strong hover:underline">{t("fileAgain")}</button>
        </div>
      )}

      {result.kind === "copy" && (
        <div className="rounded-xl border border-gr-line bg-white p-3">
          <p className="text-sm font-semibold text-gr-primary">{result.label}</p>
          <p className="mt-1 break-all text-xs text-slate-600">{result.path}</p>
          {result.note && <p className="mt-1.5 text-xs text-amber-700">{result.note}</p>}
          <div className="mt-2">
            <CopyButton value={result.path} />
          </div>
        </div>
      )}

      {result.kind === "none" && (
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
          {(result.reason === "noMatch" || result.reason === "noTrip") && tryWeb}
        </div>
      )}
    </>
  );
}
