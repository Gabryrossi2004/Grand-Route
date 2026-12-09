"use client";

import { Fragment, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArrowLeft, Download, FileText, Forward, Hand, Inbox, Lock, LockOpen, Mail, MailOpen, Paperclip, Send, Sparkles, Star, UserPlus, Users, X } from "lucide-react";
import Composer from "@/components/mail/Composer";
import OrderCard from "@/components/orders/OrderCard";
import { addParticipant, assignDepartment, assignThread, attachmentUrl, forwardMessage, setThreadPrivate, setThreadState, summarizeWithZefiro } from "@/lib/actions/mail";
import { DEPARTMENTS, fileSize, initials, mailDateFull, type MailAttachment, type MailMessage } from "@/lib/mail/shared";
import type { OrderPartner, OrderRow } from "@/lib/orders/shared";
import type { MailSummary } from "@/lib/mailAi";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { fill } from "@/lib/i18n/texts";
import { MAIL_TEXTS } from "./mail.texts";

type Person = { id: string; name: string };

// Posta del team: chi segue la conversazione dentro l'agenzia (null = account senza colleghi)
export type ThreadTeam = {
  people: Person[];
  assigneeId: string | null;
  isPrivate: boolean;
  handoff: { by: string; note: string | null; at: string | null } | null;
  isTitolare: boolean;
  department: string | null; // se la conversazione sta in un reparto e nessuno l'ha presa in carico
};

// Testo del messaggio con i link cliccabili (niente HTML: solo testo e a capo)
function Body({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"]+)/g);
  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-slate-800">
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className="text-gr-primary underline">{p}</a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </p>
  );
}

function Attachments({ list, thumbs }: { list: MailAttachment[]; thumbs: Record<string, string> }) {
  const { locale } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  if (!list.length) return null;
  const open = async (a: MailAttachment) => {
    setBusy(a.id);
    const r = await attachmentUrl(a.path, a.name);
    setBusy(null);
    if (r.ok) window.open(r.url, "_blank", "noopener");
  };
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {list.map((a) =>
        thumbs[a.id] ? (
          <button key={a.id} type="button" onClick={() => open(a)} className="overflow-hidden rounded-xl border border-gr-line bg-white text-left" title={a.name}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={thumbs[a.id]} alt={a.name} className="h-28 w-40 object-cover" loading="lazy" />
            <span className="block max-w-40 truncate px-2 py-1 text-xs text-slate-600">{a.name}</span>
          </button>
        ) : (
          <button key={a.id} type="button" onClick={() => open(a)} className="flex max-w-full items-center gap-2 rounded-xl border border-gr-line bg-white px-3 py-2 text-left text-sm hover:border-gr-accent-strong">
            <FileText size={18} className="shrink-0 text-gr-accent-strong" />
            <span className="min-w-0">
              <span className="block max-w-[14rem] truncate font-medium text-slate-800">{a.name}</span>
              <span className="text-xs text-slate-500">{fileSize(a.size_bytes, locale)}</span>
            </span>
            <Download size={15} className={`shrink-0 ${busy === a.id ? "animate-pulse" : ""} text-slate-400`} />
          </button>
        ),
      )}
    </div>
  );
}

// «Lo segue»: chi segue la conversazione nell'agenzia, passaggio a un collega con nota, privata (titolari)
function TeamBar({
  team,
  mePerson,
  pending,
  passing,
  setPassing,
  passTo,
  setPassTo,
  passNote,
  setPassNote,
  onAssign,
  onDept,
  onPrivate,
}: {
  team: ThreadTeam;
  mePerson: string;
  pending: boolean;
  passing: boolean;
  setPassing: (v: boolean) => void;
  passTo: string | null;
  setPassTo: (v: string | null) => void;
  passNote: string;
  setPassNote: (v: string) => void;
  onAssign: (person: string | null, note: string) => void;
  onDept: (department: string, note: string) => void;
  onPrivate: (v: boolean) => void;
}) {
  const t = useTexts(MAIL_TEXTS);
  const deptName = (id: string) => (DEPARTMENTS.some((d) => d.id === id) ? t(`dept_${id as (typeof DEPARTMENTS)[number]["id"]}` as const) : id);
  const assignee = team.people.find((p) => p.id === team.assigneeId);
  const mineNow = team.assigneeId === mePerson;
  const colleagues = team.people.filter((p) => p.id !== mePerson);
  const btn = "inline-flex items-center gap-1.5 rounded-full border border-gr-line bg-white px-3 py-1 text-sm font-medium text-gr-primary hover:border-gr-accent-strong disabled:opacity-50";
  return (
    <div className="mt-3 space-y-2">
      {team.handoff && (
        <div className="rounded-xl border border-gr-accent bg-[#fff6e3] px-4 py-3 text-sm text-slate-800">
          <p className="flex items-center gap-2 font-semibold text-gr-accent-deep"><Hand size={15} /> {team.handoff.by} {team.department ? t("passedToDept") : t("passedToYou")}</p>
          {team.handoff.note && <p className="mt-1 whitespace-pre-wrap">«{team.handoff.note}»</p>}
          <p className="mt-1 text-xs text-slate-500">{t("noteInternal")}</p>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-gr-cream px-3 py-2 text-sm">
        <span className="flex items-center gap-1.5 text-slate-600">
          <Users size={15} className="text-gr-accent-deep" /> {t("followedBy")}
          <strong className="text-slate-900">
            {mineNow ? t("you") : assignee?.name ?? (team.department ? fill(t("deptLower"), { name: deptName(team.department) }) : t("nobodyGeneral"))}
          </strong>
          {team.isPrivate && <span className="rounded bg-gr-primary px-1.5 text-[11px] font-semibold uppercase text-white">{t("private")}</span>}
        </span>
        <span className="ml-auto flex flex-wrap gap-1.5">
          {!mineNow && (
            <button type="button" disabled={pending} onClick={() => onAssign(mePerson, "")} className={btn}>
              <Hand size={14} /> {t("takeOn")}
            </button>
          )}
          {colleagues.length > 0 && (
            <button type="button" disabled={pending} onClick={() => { setPassing(!passing); setPassTo(null); }} className={btn} aria-expanded={passing}>
              <Send size={14} /> {t("passToColleague")}
            </button>
          )}
          {team.isTitolare && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onPrivate(!team.isPrivate)}
              className={btn}
              title={team.isPrivate ? t("privateOffHint") : t("privateOnHint")}
            >
              {team.isPrivate ? <LockOpen size={14} /> : <Lock size={14} />} {team.isPrivate ? t("makePublic") : t("makePrivate")}
            </button>
          )}
        </span>
      </div>
      {passing && (
        <div className="space-y-2 rounded-xl border border-gr-line bg-white p-3 text-sm">
          <p className="font-medium text-slate-700">{t("passWhoPerson")}</p>
          <div className="flex flex-wrap gap-1.5">
            {colleagues.map((p) => (
              <button key={p.id} type="button" onClick={() => setPassTo(p.id)} aria-pressed={passTo === p.id} className={`rounded-full border px-3 py-1 ${passTo === p.id ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}>
                {p.name}
              </button>
            ))}
          </div>
          <p className="font-medium text-slate-700">{t("orDept")}</p>
          <div className="flex flex-wrap gap-1.5">
            {DEPARTMENTS.map((d) => (
              <button key={d.id} type="button" onClick={() => setPassTo(`dept:${d.id}`)} aria-pressed={passTo === `dept:${d.id}`} className={`rounded-full border px-3 py-1 ${passTo === `dept:${d.id}` ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}>
                {t(`dept_${d.id}` as const)}
              </button>
            ))}
          </div>
          <textarea value={passNote} onChange={(e) => setPassNote(e.target.value)} rows={2} maxLength={1000} placeholder={t("passNotePh")} className="w-full rounded-lg border border-slate-300 px-3 py-2" />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pending || !passTo} onClick={() => (passTo?.startsWith("dept:") ? onDept(passTo.slice(5), passNote) : onAssign(passTo, passNote))} className="rounded-full bg-gr-primary px-4 py-1.5 font-semibold text-white disabled:opacity-50">
              {t("passIt")}
            </button>
            {team.assigneeId && (
              <button type="button" disabled={pending} onClick={() => onAssign(null, "")} className="px-2 text-slate-600 underline">
                {t("backToGeneral")}
              </button>
            )}
            <button type="button" onClick={() => setPassing(false)} className="px-2 text-slate-600">{t("cancel")}</button>
          </div>
          {!team.isTitolare && <p className="text-xs text-slate-500">{t("afterPassing")}</p>}
        </div>
      )}
    </div>
  );
}

export default function ThreadView({
  base,
  me,
  mePerson,
  thread,
  people,
  authors,
  team,
  messages,
  attachments,
  thumbs,
  order,
  partners,
  invoiceBase,
}: {
  base: string;
  me: string;
  mePerson: string;
  thread: { id: string; subject: string; starred: boolean; archived: boolean; kind: string };
  people: Person[];
  authors: Record<string, string>;
  team: ThreadTeam | null;
  messages: MailMessage[];
  attachments: MailAttachment[];
  thumbs: Record<string, string>;
  order: OrderRow | null;
  partners: OrderPartner[];
  invoiceBase: string;
}) {
  const t = useTexts(MAIL_TEXTS);
  const { locale } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [summary, setSummary] = useState<MailSummary | null>(null);
  const [forwarding, setForwarding] = useState<string | null>(null);
  const [fwTo, setFwTo] = useState<string[]>([]);
  const [fwNote, setFwNote] = useState("");
  const [adding, setAdding] = useState(false);

  const [passing, setPassing] = useState(false);
  const [passTo, setPassTo] = useState<string | null>(null);
  const [passNote, setPassNote] = useState("");

  // Chi ha scritto: «Tu», il collega per nome, oppure la persona e l'agenzia del partner
  const nameOf = (id: string | null, person?: string | null) => {
    if ((person ?? id) === mePerson) return t("youCap");
    if (person && authors[person]) return authors[person];
    return people.find((p) => p.id === id)?.name ?? "Grand Route";
  };
  const others = people.filter((p) => p.id !== me);
  const byMessage = (id: string) => attachments.filter((a) => a.message_id === id);
  const realMessages = messages.filter((m) => m.kind === "messaggio");
  const lastReal = realMessages[realMessages.length - 1]?.id;

  // Come in Outlook: il più recente in alto, sotto la risposta. Nelle conversazioni lunghe si vedono gli ultimi
  // messaggi e il primo (in fondo); quelli in mezzo si aprono con un tocco.
  const KEEP = 5;
  const newestFirst = [...messages].reverse();
  const hidden = !showAll && newestFirst.length > KEEP + 2 ? newestFirst.slice(KEEP, newestFirst.length - 1) : [];
  const visible = hidden.length ? [...newestFirst.slice(0, KEEP), newestFirst[newestFirst.length - 1]] : newestFirst;
  const openByDefault = (id: string, idx: number) => id === lastReal || idx < 3;

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? t("error"));
      else {
        after?.();
        router.refresh();
      }
    });

  const tool = "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-gr-cream disabled:opacity-50";

  return (
    <div>
      <Link href={base} className="mb-3 flex w-fit items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> {t("mail")}
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-semibold text-gr-primary sm:text-3xl">{thread.subject}</h1>
          <p className="mt-1 text-sm text-slate-600">{fill(t("with"), { names: others.map((p) => p.name).join(", ") || "—" })}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1 border-y border-gr-sand py-1.5">
        <button type="button" disabled={pending} onClick={() => act(() => setThreadState(thread.id, { starred: !thread.starred }))} className={tool}>
          <Star size={15} className={thread.starred ? "fill-gr-accent-strong text-gr-accent-strong" : ""} /> {thread.starred ? t("unstar") : t("star")}
        </button>
        <button type="button" disabled={pending} onClick={() => act(() => setThreadState(thread.id, { archived: !thread.archived }), () => !thread.archived && router.push(base))} className={tool}>
          {thread.archived ? <Inbox size={15} /> : <Archive size={15} />} {thread.archived ? t("backToInbox") : t("archive")}
        </button>
        <button type="button" disabled={pending} onClick={() => act(() => setThreadState(thread.id, { read: false }), () => router.push(base))} className={tool}>
          <Mail size={15} /> {t("markUnread")}
        </button>
        <button type="button" onClick={() => setAdding((v) => !v)} className={tool}><UserPlus size={15} /> {t("addPartner")}</button>
        <button type="button" disabled={pending} onClick={() => start(async () => { setError(null); const r = await summarizeWithZefiro(thread.id); if (r.ok) setSummary(r.summary); else setError(r.error); })} className={`${tool} text-gr-accent-deep`}>
          <Sparkles size={15} /> {t("summarize")}
        </button>
      </div>
      {adding && (
        <div className="mt-2 flex flex-wrap gap-1.5 rounded-xl bg-gr-cream p-3 text-sm">
          {partners.filter((p) => !people.some((x) => x.id === p.user_id)).map((p) => (
            <button key={p.user_id} type="button" disabled={pending} onClick={() => act(() => addParticipant(thread.id, p.user_id), () => setAdding(false))} className="rounded-full border border-gr-line bg-white px-3 py-1 text-gr-primary hover:border-gr-accent-strong">
              + {p.name}
            </button>
          ))}
          <span className="w-full text-xs text-slate-500">{t("addedSeesAll")}</span>
        </div>
      )}
      {team && (
        <TeamBar
          team={team}
          mePerson={mePerson}
          pending={pending}
          passing={passing}
          setPassing={setPassing}
          passTo={passTo}
          setPassTo={setPassTo}
          passNote={passNote}
          setPassNote={setPassNote}
          onAssign={(person, note) =>
            act(() => assignThread(thread.id, person, note), () => {
              setPassing(false);
              setPassNote("");
              // chi non è titolare, dopo averla passata, non la vede più
              if (person !== mePerson && !team.isTitolare) router.push(base);
            })
          }
          onDept={(dept, note) =>
            act(() => assignDepartment(thread.id, dept, note), () => {
              setPassing(false);
              setPassNote("");
              if (!team.isTitolare) router.push(base);
            })
          }
          onPrivate={(v) => act(() => setThreadPrivate(thread.id, v))}
        />
      )}
      {summary && (
        <div className="mt-3 rounded-2xl border border-gr-line bg-gr-paper-2 p-4 text-sm text-slate-700">
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-center gap-2 font-semibold text-gr-accent-deep"><Sparkles size={15} /> {t("summaryTitle")}</p>
            <button type="button" onClick={() => setSummary(null)} className="text-slate-400" aria-label={t("close")}><X size={16} /></button>
          </div>
          <p className="mt-1">{summary.summary}</p>
          {summary.agreed.length > 0 && (<><p className="mt-2 font-medium text-slate-800">{t("agreed")}</p><ul className="list-disc pl-5">{summary.agreed.map((a) => <li key={a}>{a}</li>)}</ul></>)}
          {summary.open.length > 0 && (<><p className="mt-2 font-medium text-slate-800">{t("open")}</p><ul className="list-disc pl-5">{summary.open.map((a) => <li key={a}>{a}</li>)}</ul></>)}
          <p className="mt-2 text-xs text-slate-400">{t("mayBeWrong")}</p>
        </div>
      )}
      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {order && (
        <div className="mt-4">
          <OrderCard order={order} me={me} invoiceBase={invoiceBase} defaultOpen={order.phase === "da_confermare"} inThread />
        </div>
      )}

      <div className="mt-4" id="rispondi">
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-gr-primary"><MailOpen size={16} /> {t("replyAll")}</p>
        <Composer threadId={thread.id} base={base} compact />
      </div>

      <p className="mt-6 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {realMessages.length === 1 ? t("convOne") : fill(t("convMany"), { n: realMessages.length })}
      </p>

      <div className="mt-2 space-y-3">
        {visible.map((m, idx) => (
          <Fragment key={m.id}>
            {hidden.length > 0 && idx === visible.length - 1 && (
              <button type="button" onClick={() => setShowAll(true)} className="w-full rounded-xl border border-dashed border-gr-line py-2 text-sm font-medium text-gr-primary hover:bg-gr-cream">
                {fill(t("showEarlier"), { n: hidden.length })}
              </button>
            )}
            {m.kind === "evento" ? (
              <p className="px-2 text-center text-xs text-slate-500">
                <span className="font-medium text-slate-600">{nameOf(m.author_id, m.author_person)}</span> · {m.body} · {mailDateFull(m.created_at, locale)}
              </p>
            ) : (
              <article className="rounded-2xl border border-gr-line bg-white p-4 shadow-sm">
                <button
                  type="button"
                  onClick={() => setExpanded((e) => ({ ...e, [m.id]: !(e[m.id] ?? openByDefault(m.id, idx)) }))}
                  className="-m-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-xl p-2 text-left"
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${m.author_id === me ? "bg-gr-primary text-white" : "bg-gr-sand text-gr-primary"}`}>
                    {initials(nameOf(m.author_id, m.author_person))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-semibold text-slate-900">{nameOf(m.author_id, m.author_person)}</span>
                      <span className="text-xs text-slate-500">{mailDateFull(m.created_at, locale)}</span>
                    </span>
                    {!(expanded[m.id] ?? openByDefault(m.id, idx)) && (
                      <span className="block truncate text-sm text-slate-500">
                        {m.body.replace(/\s+/g, " ").slice(0, 140)}
                        {byMessage(m.id).length > 0 && <Paperclip size={12} className="ml-1 inline" />}
                      </span>
                    )}
                  </span>
                </button>
                {(expanded[m.id] ?? openByDefault(m.id, idx)) && (
                  <div className="mt-3 pl-0 sm:pl-12">
                    <Body text={m.body} />
                    <Attachments list={byMessage(m.id)} thumbs={thumbs} />
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => { setForwarding(m.id); setFwTo([]); setFwNote(""); }} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-gr-primary">
                        <Forward size={14} /> {t("forward")}
                      </button>
                    </div>
                    {forwarding === m.id && (
                      <div className="mt-2 space-y-2 rounded-xl bg-gr-cream p-3 text-sm">
                        <p className="font-medium text-slate-700">{t("forwardTo")}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {partners.map((p) => (
                            <button key={p.user_id} type="button" onClick={() => setFwTo(fwTo.includes(p.user_id) ? fwTo.filter((x) => x !== p.user_id) : [...fwTo, p.user_id])} aria-pressed={fwTo.includes(p.user_id)} className={`rounded-full border px-3 py-1 ${fwTo.includes(p.user_id) ? "border-gr-primary bg-gr-primary text-white" : "border-gr-line bg-white text-gr-primary"}`}>
                              {p.name}
                            </button>
                          ))}
                        </div>
                        <textarea value={fwNote} onChange={(e) => setFwNote(e.target.value)} rows={2} placeholder={t("addNotePh")} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2" />
                        <div className="flex gap-2">
                          <button type="button" disabled={pending || fwTo.length === 0} onClick={() => start(async () => { setError(null); const r = await forwardMessage(m.id, fwTo, fwNote); if (!r.ok) setError(r.error); else router.push(`${base}/${r.threadId}`); })} className="rounded-full bg-gr-primary px-4 py-1.5 font-semibold text-white disabled:opacity-50">
                            {t("forwardWithFiles")}
                          </button>
                          <button type="button" onClick={() => setForwarding(null)} className="px-2 text-slate-600">{t("cancel")}</button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            )}
          </Fragment>
        ))}
      </div>

    </div>
  );
}
