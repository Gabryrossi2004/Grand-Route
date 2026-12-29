"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Mail, MailOpen, MessageCircle, Send, X } from "lucide-react";
import { getRiconferme, setOpsStatus } from "@/lib/actions/opsSheet";
import { getReconfirmInbox, markRepliesRead, sendReconfirmMail, type ReconfirmInbox } from "@/lib/actions/reconfirmMail";
import type { ReconfirmMail, SupplierReply } from "@/lib/reconfirm/inbox";
import { opsStatusInfo, opsTimeMinutes, parseIsoDate, riconfermaDays, whatsappNumber, type OpsRow, type OpsStatus } from "@/lib/opsSheet";
import { useI18n, useTexts } from "@/components/I18nProvider";
import { fill, type TFn } from "@/lib/i18n/texts";
import { OPS_TEXTS } from "./OpsSheet.texts";

type Supplier = { name: string; phone: string; email: string };
type MailReply = { mail: ReconfirmMail; reply: SupplierReply };
type Group = { key: string; name: string; rows: OpsRow[] };

const norm = (s: string) => s.trim().toLocaleLowerCase("it");
const dayShort = (iso: string, locale: string) => parseIsoDate(iso).toLocaleDateString(locale, { weekday: "long", day: "2-digit", month: "2-digit" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function daysLabel(days: string[], t: TFn<typeof OPS_TEXTS>, locale: string) {
  const names = days.map((d) => parseIsoDate(d).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" }));
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")}${t("and")}${names[names.length - 1]}`;
}

// Messaggio di riconferma al fornitore, nella lingua del gestionale (si può modificare prima di mandarlo)
function buildMessage(name: string, rows: OpsRow[], agencyName: string, t: TFn<typeof OPS_TEXTS>, locale: string) {
  const lines = rows.map((r) => {
    const head = [
      cap(dayShort(r.service_date, locale)),
      r.meeting_time ? fill(t("msgTime"), { time: r.meeting_time }) : "",
      r.client,
      r.pax ? fill(t("msgPax"), { n: r.pax }) : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const more = [
      r.service,
      r.meeting_point ? fill(t("msgMeeting"), { place: r.meeting_point }) : "",
      r.trip_code ? fill(t("msgRef"), { code: r.trip_code }) : "",
    ].filter(Boolean);
    return `• ${head}\n${more.map((m) => `   ${m}`).join("\n")}`;
  });
  return `${fill(t("msgHello"), { name })}\n${t("msgAsk")}\n\n${lines.join("\n\n")}\n\n${t("msgThanks")}${agencyName ? `,\n${agencyName}` : ""}`;
}

// Riconferme ai fornitori: i servizi del giorno dopo (il venerdì fino a lunedì), divisi per fornitore,
// con il messaggio già pronto da mandare su WhatsApp o per email.
export default function OpsRiconferme({
  today,
  agencyName,
  suppliers,
  onClose,
  onStatusChange,
  onRepliesRead,
}: {
  today: string;
  agencyName: string;
  suppliers: Supplier[];
  onClose: () => void;
  onStatusChange: (ids: string[], status: OpsStatus) => void;
  onRepliesRead: (n: number) => void;
}) {
  const t = useTexts(OPS_TEXTS);
  const { locale } = useI18n();
  const defaultDays = useMemo(() => riconfermaDays(today), [today]);
  const [days, setDays] = useState<string[]>(defaultDays);
  const [rows, setRows] = useState<OpsRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inbox, setInbox] = useState<ReconfirmInbox>({ left: null, mails: [] });

  useEffect(() => {
    let alive = true;
    getReconfirmInbox().then(
      (res) => alive && setInbox(res),
      () => {}, // senza risposte la pagina funziona come sempre
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    getRiconferme(days).then((res) => {
      if (!alive) return;
      if (res.ok) {
        setRows(res.rows);
        setError(null);
      } else setError(res.error);
    });
    return () => {
      alive = false;
    };
  }, [days]);

  const groups = useMemo<Group[]>(() => {
    const map = new Map<string, Group>();
    for (const r of rows ?? []) {
      const key = norm(r.supplier);
      const g = map.get(key) ?? { key, name: r.supplier.trim() || t("noSupplier"), rows: [] };
      g.rows.push(r);
      map.set(key, g);
    }
    const sortRow = (a: OpsRow, b: OpsRow) =>
      a.service_date.localeCompare(b.service_date) || (opsTimeMinutes(a.meeting_time) ?? 9999) - (opsTimeMinutes(b.meeting_time) ?? 9999);
    return [...map.values()]
      .map((g) => ({ ...g, rows: g.rows.sort(sortRow) }))
      .sort((a, b) => (a.key === "" ? 1 : b.key === "" ? -1 : a.name.localeCompare(b.name, "it")));
  }, [rows, t]);

  async function mark(ids: string[], status: OpsStatus) {
    setRows((prev) => prev?.map((r) => (ids.includes(r.id) ? { ...r, status } : r)) ?? prev);
    onStatusChange(ids, status);
    const res = await setOpsStatus(ids, status);
    if (!res.ok) setError(res.error);
  }

  async function read(ids: string[]) {
    setInbox((prev) => ({ ...prev, mails: prev.mails.map((m) => ({ ...m, replies: m.replies.map((r) => (ids.includes(r.id) ? { ...r, read: true } : r)) })) }));
    onRepliesRead(ids.length);
    const res = await markRepliesRead(ids);
    if (!res.ok) setError(res.error);
  }

  const toRead: MailReply[] = inbox.mails.flatMap((mail) => mail.replies.filter((r) => r.outcome === "da_leggere" && !r.read).map((reply) => ({ mail, reply })));
  const done = groups.filter((g) => g.key && g.rows.every((r) => r.status === "riconfermato")).length;
  const toDo = groups.filter((g) => g.key).length;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-black/40 p-3 sm:p-6" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl bg-[#fbf7ee] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-gr-line px-5 py-4">
          <div>
            <h2 className="text-2xl font-medium text-gr-primary">{t("reconfirmations")}</h2>
            <p className="text-sm text-slate-600">
              {t("servicesOf")}<strong>{daysLabel(days, t, locale)}</strong>
              {days.join() === defaultDays.join() && defaultDays.length > 1 && t("fridayHint")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <label className="text-slate-500">{t("otherDay")}</label>
              <input
                type="date"
                value={days.length === 1 ? days[0] : ""}
                onChange={(e) => e.target.value && setDays([e.target.value])}
                className="h-8 rounded-lg border border-gr-line bg-white px-2 text-sm"
              />
              {days.join() !== defaultDays.join() && (
                <button type="button" onClick={() => setDays(defaultDays)} className="text-gr-muted-3 hover:text-gr-primary">
                  {fill(t("backTo"), { what: defaultDays.length > 1 ? t("friToMon") : t("tomorrowLower") })}
                </button>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t("close")} className="rounded-lg p-1.5 text-slate-500 hover:bg-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
          {toRead.length > 0 && (
            <section aria-label={t("repliesTitle")} className="rounded-xl border border-amber-300 bg-amber-50 p-4">
              <h3 className="text-lg font-medium text-amber-900">{t("repliesTitle")}</h3>
              <p className="text-xs text-amber-900/80">{t("repliesHint")}</p>
              <ul className="mt-3 flex flex-col gap-3">
                {toRead.map(({ mail, reply }) => (
                  <li key={reply.id} className="rounded-lg border border-amber-200 bg-white p-3">
                    <p className="text-sm font-medium text-gr-primary">
                      {mail.supplier || reply.from}
                      <span className="font-normal text-slate-500"> · {fill(t("replyFor"), { days: mail.days.map((d) => dayShort(d, locale)).join(", ") })}</span>
                    </p>
                    <ReplyBody reply={reply} />
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          void mark(mail.rowIds, "riconfermato");
                          void read([reply.id]);
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-green-600 px-3 text-sm font-medium text-green-700 hover:bg-green-50"
                      >
                        <Check className="h-4 w-4" /> {t("confirmFromReply")}
                      </button>
                      <button type="button" onClick={() => void read([reply.id])} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gr-line px-3 text-sm text-gr-primary hover:bg-gr-cream">
                        <MailOpen className="h-4 w-4" /> {t("markRead")}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {rows === null && !error && <p className="text-sm text-slate-500">{t("searchingServices")}</p>}
          {rows !== null && groups.length === 0 && <p className="text-sm text-slate-500">{t("nothingToReconfirm")}</p>}
          {toDo > 0 && (
            <p className="text-sm text-gr-primary">
              {t("suppliersReconfirmed")}<strong>{done}</strong>
              {fill(t("ofN"), { n: toDo })}
            </p>
          )}
          {groups.map((g) => (
            <SupplierCard key={g.key || "_none"} group={g} supplier={suppliers.find((s) => norm(s.name) === g.key)} agencyName={agencyName} onMark={mark}
              left={inbox.left}
              onSent={(sentIds, left) => {
                setInbox((prev) => ({ ...prev, left }));
                setRows((prev) => prev?.map((r) => (sentIds.includes(r.id) ? { ...r, status: "riconferma_inviata" } : r)) ?? prev);
                onStatusChange(sentIds, "riconferma_inviata");
              }}
              replies={inbox.mails.filter((m) => m.rowIds.some((id) => g.rows.some((r) => r.id === id))).flatMap((mail) => mail.replies.map((reply) => ({ mail, reply })))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function ReplyBody({ reply }: { reply: SupplierReply }) {
  const t = useTexts(OPS_TEXTS);
  const { locale } = useI18n();
  return (
    <>
      <p className="mt-0.5 break-words text-xs text-slate-500">
        {fill(t("replyFrom"), { from: reply.from })} · {new Date(reply.at).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
      </p>
      <p className="mt-1 max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-800">{reply.body || t("replyEmpty")}</p>
    </>
  );
}

function SupplierCard({
  group,
  supplier,
  agencyName,
  onMark,
  left,
  onSent,
  replies,
}: {
  group: Group;
  supplier: Supplier | undefined;
  agencyName: string;
  onMark: (ids: string[], status: OpsStatus) => void;
  left: number | null;
  onSent: (ids: string[], left: number) => void;
  replies: MailReply[];
}) {
  const t = useTexts(OPS_TEXTS);
  const { locale } = useI18n();
  const ids = group.rows.map((r) => r.id);
  const contactPhone = group.rows.map((r) => r.supplier_contact).find((c) => whatsappNumber(c));
  const [phone, setPhone] = useState(supplier?.phone || contactPhone || "");
  const [email, setEmail] = useState(supplier?.email || "");
  const [text, setText] = useState(() => buildMessage(group.name, group.rows, agencyName, t, locale));
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const allDone = group.rows.every((r) => r.status === "riconfermato");
  const sent = group.rows.some((r) => r.status === "riconferma_inviata" || r.status === "riconfermato");
  const wa = whatsappNumber(phone);
  const subject = fill(t("subject"), { days: [...new Set(group.rows.map((r) => dayShort(r.service_date, locale)))].join(", ") });

  const markSent = () => {
    const pending = group.rows.filter((r) => r.status !== "riconfermato").map((r) => r.id);
    if (pending.length) onMark(pending, "riconferma_inviata");
  };

  // Dal sito finché oggi ci sono invii; altrimenti (o se la funzione è spenta) si apre il programma di posta
  const fromSite = left !== null && left > 0;
  const mailto = email ? `mailto:${email.trim()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : undefined;
  async function sendFromSite() {
    setSending(true);
    setNote(null);
    try {
      const res = await sendReconfirmMail({ rowIds: ids, supplier: group.name, to: email, subject, text });
      if (res.ok) {
        onSent(group.rows.filter((r) => r.status !== "riconfermato").map((r) => r.id), res.left);
        setNote({ ok: true, text: fill(t("emailSent"), { to: email.trim() }) });
      } else {
        if (res.limit) onSent([], 0);
        setNote({ ok: false, text: res.error });
      }
    } catch {
      setNote({ ok: false, text: t("sendFailed") });
    }
    setSending(false);
  }

  if (!group.key)
    return (
      <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-medium">
          {fill(t("withoutSupplier"), { n: group.rows.length, services: group.rows.length === 1 ? t("serviceOne") : t("serviceMany") })}
        </p>
        <ul className="mt-1 list-disc pl-5">
          {group.rows.map((r) => (
            <li key={r.id}>
              {cap(dayShort(r.service_date, locale))} {r.meeting_time} · {r.client} · {r.service || "—"}
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs">{t("writeSupplier")}</p>
      </section>
    );

  return (
    <section className={`rounded-xl border bg-white p-4 ${allDone ? "border-green-300" : "border-gr-line"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-medium text-gr-primary">{group.name}</h3>
        <span className="flex flex-wrap gap-1.5 text-xs">
          {Object.entries(
            group.rows.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.status || ""]: (acc[r.status || ""] ?? 0) + 1 }), {}),
          ).map(([st, n]) => {
            const info = opsStatusInfo(st);
            return (
              <span key={st} className="rounded-full px-2 py-0.5 font-medium" style={{ background: info?.bg ?? "#f1f5f9", color: info?.fg ?? "#475569" }}>
                {n} {info ? t(`st_${info.id}` as const).toLowerCase() : t("noStatusLower")}
              </span>
            );
          })}
        </span>
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-slate-500">
          {t("phone")}
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("phonePh")} className="mt-0.5 h-9 w-full rounded-lg border border-gr-line px-2 text-sm text-slate-800" />
        </label>
        <label className="text-xs text-slate-500">
          {t("email")}
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("emailPh")} className="mt-0.5 h-9 w-full rounded-lg border border-gr-line px-2 text-sm text-slate-800" />
        </label>
      </div>
      {!supplier && <p className="mt-1 text-xs text-slate-400">{t("notInDirectory")}</p>}

      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={Math.min(14, text.split("\n").length + 1)} className="mt-3 w-full rounded-lg border border-gr-line p-2.5 text-[13px] leading-relaxed text-slate-800" />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <a
          href={wa ? `https://wa.me/${wa}?text=${encodeURIComponent(text)}` : undefined}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => (wa ? markSent() : e.preventDefault())}
          aria-disabled={!wa}
          className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-white ${wa ? "bg-[#1f9d55] hover:bg-[#178246]" : "cursor-not-allowed bg-slate-300"}`}
          title={wa ? t("waHint") : t("waMissing")}
        >
          <MessageCircle className="h-4 w-4" /> WhatsApp
        </a>
        {fromSite ? (
          <button
            type="button"
            onClick={() => void sendFromSite()}
            disabled={!email.trim() || sending}
            title={email.trim() ? t("sendEmailHint") : t("emailMissing")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-gr-primary px-3 text-sm font-medium text-white hover:bg-gr-primary-strong disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <Mail className="h-4 w-4" /> {sending ? t("sending") : t("sendEmail")}
          </button>
        ) : (
          <a
            href={mailto}
            onClick={(e) => (email ? markSent() : e.preventDefault())}
            aria-disabled={!email}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium ${email ? "bg-gr-primary text-white hover:bg-gr-primary-strong" : "cursor-not-allowed bg-slate-200 text-slate-400"}`}
          >
            <Mail className="h-4 w-4" /> {t("email")}
          </a>
        )}
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gr-line px-3 text-sm text-gr-primary hover:bg-gr-cream"
        >
          <Copy className="h-4 w-4" /> {copied ? t("copied") : t("copyText")}
        </button>
        {!sent && (
          <button type="button" onClick={markSent} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-slate-500 hover:text-gr-primary">
            <Send className="h-4 w-4" /> {t("markSent")}
          </button>
        )}
        <button
          type="button"
          onClick={() => onMark(ids, "riconfermato")}
          disabled={allDone}
          className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg border border-green-600 px-3 text-sm font-medium text-green-700 hover:bg-green-50 disabled:border-green-300 disabled:bg-green-50 disabled:text-green-600"
        >
          <Check className="h-4 w-4" /> {allDone ? t("st_riconfermato") : t("hasReconfirmed")}
        </button>
      </div>
      {left !== null && (
        <p className="mt-2 text-xs text-slate-500">
          {fromSite ? t("sendEmailHint") : t("limitReached")}
          {fromSite && mailto && (
            <>
              {" "}
              <a href={mailto} onClick={markSent} className="font-medium text-gr-primary underline">
                {t("ownMail")}
              </a>
            </>
          )}
        </p>
      )}
      {note && (
        <p role="status" className={`mt-2 rounded-lg px-3 py-2 text-sm ${note.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
          {note.text}
        </p>
      )}
      {replies.length > 0 && (
        <ul className="mt-3 flex flex-col gap-2">
          {replies.map(({ reply }) => (
            <li key={reply.id} className="rounded-lg bg-gr-cream/60 p-3">
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${reply.outcome === "confermato" ? "bg-green-100 text-green-800" : reply.outcome === "automatica" || reply.read ? "bg-slate-200 text-slate-700" : "bg-amber-100 text-amber-900"}`}
              >
                {t(reply.outcome === "confermato" ? "replyConfirmed" : reply.outcome === "automatica" ? "replyAuto" : reply.read ? "replyRead" : "replyToRead")}
              </span>
              <ReplyBody reply={reply} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

