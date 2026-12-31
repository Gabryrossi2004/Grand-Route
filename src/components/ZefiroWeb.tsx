"use client";

import { useEffect, useState } from "react";
import { Archive, Check, ExternalLink, Globe, MapPin, Pencil, RotateCw, Sparkles, X } from "lucide-react";
import { confirmAnswer, keepAnswer, keepHotel } from "@/lib/actions/webFinds";
import { googleHref, type WebNews, type WebShown } from "@/lib/webAsk";
import type { CommandResult } from "@/lib/zefiroTypes";
import { useI18n, useTexts } from "./I18nProvider";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";

// Una ricerca su internet: parte da sola quando la risposta appare. Le richieste in corso stanno fuori dal componente, perché il
// riquadro si può chiudere e riaprire e una ricerca già pagata non deve ripartire.
type Failed = { why: string; message?: string };
type Near = { near: string };
const running = new Map<string, Promise<WebShown | Failed | Near>>();
function search(q: string, again: boolean, exact: boolean) {
  const key = `${again}:${exact}:${q}`;
  const known = running.get(key);
  if (known) return known;
  const work = fetch("/dashboard/cerca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, again, exact }) })
    .then(async (answer): Promise<WebShown | Failed | Near> => (answer.redirected ? { why: "signedOut" } : await answer.json()))
    .catch((): Failed => ({ why: "error" }))
    .finally(() => setTimeout(() => running.delete(key), 1000));
  running.set(key, work);
  return work;
}

const link = "inline-flex items-center gap-1 rounded-md border border-gr-line px-2 py-1 text-xs font-medium text-gr-primary hover:bg-gr-cream";
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

function Photo({ src, name }: { src: string | null; name: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return null;
  // foto già piccola e servita dal nostro sito: niente ottimizzazione di Next
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} width={640} height={400} loading="lazy" onError={() => setBroken(true)} className="aspect-[16/10] w-full bg-gr-cream object-cover" />;
}

function Keep({ item, place }: { item: WebShown["items"][number]; place: string }) {
  const t = useTexts(ZCMD_TEXTS);
  const [state, setState] = useState<"" | "saving" | "kept" | "failed">("");
  if (state === "kept") return <span role="status" className="inline-flex items-center gap-1 px-1 py-1 text-xs font-medium text-emerald-800"><Check size={12} aria-hidden /> {t("webKept")}</span>;
  return (
    <button
      type="button"
      disabled={state === "saving"}
      title={t("webKeepHint")}
      onClick={() => {
        setState("saving");
        void keepHotel({ name: item.name, area: item.area, why: item.why, rating: item.score, place, bookingUrl: item.booking }).then((ok) => setState(ok ? "kept" : "failed"), () => setState("failed"));
      }}
      className={`${link} disabled:opacity-50`}
    >
      <Archive size={12} aria-hidden /> {t(state === "failed" ? "webKeepFailed" : "webKeep")}
    </button>
  );
}

/** Approvata, la risposta resta nella memoria di Zefiro per sempre; prima la si può correggere (Gabriele, 31/12/2026). */
function Approve({ q, found, onDone }: { q: string; found: WebShown; onDone: (now: WebShown) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const [draft, setDraft] = useState<{ answer: string; without: string[] } | null>(null);
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const save = async () => {
    setState("saving");
    const change = { answer: draft && found.answer !== draft.answer.trim() ? draft.answer.trim() : undefined, without: draft?.without ?? [] };
    const ok = await keepAnswer({ q, from: found.approved ? "kept" : "found", ...change }).catch(() => false);
    setState(ok ? "" : "failed");
    if (!ok) return;
    setDraft(null);
    onDone({ ...found, answer: change.answer ?? found.answer, items: found.items.filter((i) => !change.without.includes(i.name)), approved: new Date().toISOString().slice(0, 10) });
  };
  const main = "inline-flex items-center gap-1 rounded-md bg-gr-primary px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50";
  const left = draft ? found.items.filter((i) => !draft.without.includes(i.name)) : [];
  return (
    <section aria-label={t("webApprove")} className="rounded-xl border border-gr-accent/40 bg-white p-3">
      {found.approved ? (
        <p role="status" className="flex items-start gap-1.5 text-xs font-medium text-emerald-800">
          <Check size={13} className="mt-px shrink-0" aria-hidden /> {t("webApproved", { date: new Date(`${found.approved}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) })}
        </p>
      ) : (
        !draft && <p className="text-xs text-slate-600">{t("webApproveAsk")}</p>
      )}
      {draft && (
        <div className="space-y-2">
          <textarea value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} aria-label={t("webFixLabel")} rows={5} maxLength={3000} className="w-full rounded-lg border border-gr-line bg-white px-2.5 py-2 text-sm text-slate-800 outline-none focus:border-gr-accent-strong" />
          {left.length > 0 && (
            <ul className="space-y-1">
              {left.map((i) => (
                <li key={i.name} className="flex items-center gap-2 text-sm text-slate-700">
                  <span className="min-w-0 flex-1 truncate">{i.name}</span>
                  <button type="button" onClick={() => setDraft({ ...draft, without: [...draft.without, i.name] })} aria-label={t("webFixDrop", { name: i.name })} className="rounded p-1 text-slate-500 hover:text-red-700"><X size={13} aria-hidden /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(draft || !found.approved) && (
          <button type="button" disabled={state === "saving" || Boolean(draft && !draft.answer.trim() && !left.length)} onClick={() => void save()} className={main}>
            <Check size={12} aria-hidden /> {t(draft ? "webFixSave" : "webApprove")}
          </button>
        )}
        {draft ? (
          <button type="button" onClick={() => setDraft(null)} className={link}>{t("webFixCancel")}</button>
        ) : (
          <button type="button" onClick={() => setDraft({ answer: found.answer, without: [] })} className={link}><Pencil size={12} aria-hidden /> {t("webFix")}</button>
        )}
      </div>
      {state === "failed" && <p role="alert" className="mt-1.5 text-xs text-red-700">{t("webApproveFailed")}</p>}
    </section>
  );
}

/** Il ricontrollo di una risposta con più di 30 giorni: parte da solo, mentre quella che c'è si legge già. */
type Checked = { check: "no" | "same" } | { check: "news"; news: WebNews };
const checking = new Map<string, Promise<Checked>>();
function check(q: string) {
  const known = checking.get(q);
  if (known) return known;
  // resta fino al ricaricamento della pagina: se non riesce, non si riprova a ogni apertura
  const work = fetch("/dashboard/cerca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, check: true }) })
    .then(async (answer): Promise<Checked> => (answer.ok && !answer.redirected ? ((await answer.json()) as Checked) : { check: "no" }))
    .catch((): Checked => ({ check: "no" }));
  checking.set(q, work);
  return work;
}
function Recheck({ q, found, onDone }: { q: string; found: WebShown; onDone: (now: WebShown) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const [state, setState] = useState<"checking" | "no" | "same">(found.due ? "checking" : "no");
  useEffect(() => {
    if (!found.due) return;
    let here = true;
    void check(q).then((done) => {
      if (!here) return;
      if (done.check === "news") onDone({ ...found, stale: false, due: false, news: done.news });
      else setState(done.check === "same" ? "same" : "no");
    });
    return () => {
      here = false;
    };
    // onDone cambia a ogni disegno
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const date = new Date(`${found.on}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
  return (
    <p role="status" className="flex items-start gap-1.5 px-1 text-xs text-slate-600">
      {state === "same" ? <Check size={13} className="mt-px shrink-0 text-emerald-700" aria-hidden /> : <RotateCw size={13} className={`mt-px shrink-0 text-gr-accent-strong ${state === "checking" ? "animate-pulse" : ""}`} aria-hidden />}
      {t(state === "same" ? "webCheckSame" : state === "no" ? "webCheckNo" : "webChecking", { date })}
    </p>
  );
}
/** Qualcosa è cambiato: la risposta approvata resta finché l'agente non sceglie. */
function News({ q, found, onDone }: { q: string; found: WebShown; onDone: (now: WebShown | null) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const [state, setState] = useState<"" | "saving" | "failed">("");
  const news = found.news!;
  const choose = async (work: () => Promise<boolean>, now: WebShown | null) => {
    setState("saving");
    const ok = await work().catch(() => false);
    if (!ok) return setState("failed");
    running.clear(); // la risposta di un attimo fa è quella vecchia
    onDone(now);
  };
  return (
    <section aria-label={t("webNews")} className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-slate-800">
      <h3 className="font-semibold text-gr-primary">{t("webNews")}</h3>
      {news.what && <p className="mt-1">{news.what}</p>}
      <p className="mt-2 text-xs font-medium text-slate-600">{t("webNewsNow")}</p>
      {news.answer && <p className="mt-0.5 whitespace-pre-line leading-relaxed">{news.answer}</p>}
      {news.names.length > 0 && <p className="mt-1">{news.names.join(" · ")}</p>}
      {news.sources.length > 0 && (
        <p className="mt-1.5 text-[11px] text-slate-600">
          {t("webSources")}{" "}
          {news.sources.map((s, i) => (
            <span key={s.url}>{i > 0 && ", "}<a href={s.url} title={s.title} target="_blank" rel="noreferrer" className="underline hover:text-gr-primary">{host(s.url)}</a></span>
          ))}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        <button type="button" disabled={state === "saving"} onClick={() => void choose(() => keepAnswer({ q, from: "news" }), null)} className="inline-flex items-center gap-1 rounded-md bg-gr-primary px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50"><Check size={12} aria-hidden /> {t("webNewsTake")}</button>
        <button type="button" disabled={state === "saving"} onClick={() => void choose(() => confirmAnswer(q), { ...found, news: undefined, on: new Date().toISOString().slice(0, 10) })} className={`${link} bg-white disabled:opacity-50`}>{t("webNewsMine")}</button>
      </div>
      {state === "failed" && <p role="alert" className="mt-1.5 text-xs text-red-700">{t("webApproveFailed")}</p>}
    </section>
  );
}

export default function ZefiroWeb({ result, onChange }: { result: Extract<CommandResult, { kind: "web" }>; onChange: (next: CommandResult) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const { q, again = false, exact = false, near, found, failed } = result;
  const waiting = !found && !failed && !near;
  useEffect(() => {
    if (!waiting) return;
    let here = true;
    void search(q, again, exact).then((answer) => {
      if (here) onChange("near" in answer ? { kind: "web", q, near: answer.near } : "items" in answer ? { kind: "web", q, found: answer } : { kind: "web", q, failed: answer });
    });
    return () => {
      here = false;
    };
    // onChange cambia a ogni disegno: la ricerca dipende solo dalla domanda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, q, again, exact]);

  const google = <a href={googleHref(q)} target="_blank" rel="noreferrer" className={link}><ExternalLink size={12} aria-hidden /> {t("webGoogle")}</a>;
  if (waiting)
    return (
      <p role="status" className="flex items-start gap-1.5 px-1 text-sm text-slate-600">
        <Globe size={14} className="mt-0.5 shrink-0 animate-pulse text-gr-accent-strong" aria-hidden /> {t("webLooking")}
      </p>
    );
  if (near)
    return (
      <div className="space-y-2 rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">
        <p>{t("webNear")}</p>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onChange({ kind: "web", q: near })} className={`${link} bg-white text-left`}><Check size={12} className="shrink-0" aria-hidden /> {near}</button>
          <button type="button" onClick={() => onChange({ kind: "web", q, exact: true })} className={link}><Sparkles size={12} aria-hidden /> {t("webNearNo")}</button>
        </div>
      </div>
    );
  if (failed || !found)
    return (
      <div className="space-y-2 rounded-xl bg-gr-cream px-3 py-2.5 text-sm text-slate-700">
        <p>{failed?.why === "limit" ? (failed.message ?? t("aiLimit")) : failed?.why === "off" ? t("aiOff") : failed?.why === "signedOut" ? t("signedOut") : t(failed?.why === "nothing" ? "webNothing" : "webError")}</p>
        {google}
      </div>
    );
  return (
    <div className="@container space-y-2.5">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-full bg-gr-accent/15 px-2 py-0.5 text-[10px] font-semibold text-gr-accent-strong">{found.free ? <Globe size={11} aria-hidden /> : <Sparkles size={11} aria-hidden />} {t(found.approved && found.free ? "webBadgeKept" : found.free ? "webBadgeFree" : "webBadge")}</span>
        {found.free && t("webFree", { date: new Date(`${found.on}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long", year: found.approved || found.lasting ? "numeric" : undefined }) })}
      </p>
      {found.kept.length > 0 && (
        <section aria-label={t("webMine")} className="rounded-xl border border-gr-accent/40 bg-white p-3">
          <h3 className="text-xs font-semibold text-gr-primary">{t("webMine")}</h3>
          <ul className="mt-1 divide-y divide-gr-line/70">
            {found.kept.map((h) => (
              <li key={h.name} className="flex items-center gap-2 py-1.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-900">{h.name}</span>
                  <span className="block text-[11px] text-slate-500">{[h.area, h.score].filter(Boolean).join(" · ")}</span>
                </span>
                <a href={h.booking ?? googleHref(`${h.name} ${h.area}`)} target="_blank" rel="noreferrer" aria-label={`${h.booking ? "Booking" : "Google"}: ${h.name}`} className={link}>{h.booking ? "Booking" : "Google"}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {found.answer && <p className="whitespace-pre-line rounded-xl bg-gr-cream px-3 py-2.5 text-sm leading-relaxed text-slate-800">{found.answer}</p>}
      <ol className="grid gap-2.5 @lg:grid-cols-2">
        {found.items.map((item) => (
          <li key={item.name} className="overflow-hidden rounded-xl border border-gr-line bg-white">
            <Photo src={item.photo} name={item.name} />
            <div className="p-3">
              <h3 className="text-sm font-semibold text-gr-primary">{item.name}</h3>
              {item.area && <p className="mt-0.5 flex items-start gap-1 text-[11px] text-slate-500"><MapPin size={11} className="mt-0.5 shrink-0" aria-hidden /> {item.area}</p>}
              {item.score && <p className="mt-0.5 text-[11px] font-medium text-slate-700">{item.score}</p>}
              {item.why && <p className="mt-1.5 text-sm leading-snug text-slate-700">{item.why}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <a href={item.site ?? googleHref(`${item.name} ${item.area.split(",").pop() ?? ""}`)} target="_blank" rel="noreferrer" aria-label={`${t(item.site ? "webSite" : "webFindSite")}: ${item.name}`} className={link}>
                  <ExternalLink size={12} aria-hidden /> {t(item.site ? "webSite" : "webFindSite")}
                </a>
                {item.booking && <a href={item.booking} target="_blank" rel="noreferrer" aria-label={`Booking: ${item.name}`} className={link}>Booking</a>}
                {found.hotels && found.place && <Keep item={item} place={found.place} />}
              </div>
            </div>
          </li>
        ))}
      </ol>
      {found.sources.length > 0 && (
        <p className="px-1 text-[11px] leading-relaxed text-slate-500">
          {t("webSources")}{" "}
          {found.sources.map((s, i) => (
            <span key={s.url}>{i > 0 && ", "}<a href={s.url} title={s.title} target="_blank" rel="noreferrer" className="underline hover:text-gr-primary">{host(s.url)}</a></span>
          ))}
        </p>
      )}
      <p className="px-1 text-[11px] leading-snug text-slate-500">{t(found.items.length ? "webCheckItems" : "webCheck")}</p>
      {found.stale && <Recheck key={q} q={q} found={found} onDone={(now) => onChange({ kind: "web", q, found: now })} />}
      {found.news && <News q={q} found={found} onDone={(now) => onChange(now ? { kind: "web", q, found: now } : { kind: "web", q })} />}
      {!found.news && <Approve key={`${q}:${found.on}:${found.free}`} q={q} found={found} onDone={(now) => onChange({ kind: "web", q, found: now })} />}
      <div className="flex flex-wrap gap-1.5 px-1">
        {google}
        {found.free && <button type="button" onClick={() => onChange({ kind: "web", q, again: true })} className={link}><RotateCw size={12} aria-hidden /> {t("webAgain")}</button>}
      </div>
    </div>
  );
}
