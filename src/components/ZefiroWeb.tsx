"use client";

import { useEffect, useState } from "react";
import { Archive, Check, ExternalLink, Globe, MapPin, RotateCw, Sparkles } from "lucide-react";
import { keepHotel } from "@/lib/actions/webFinds";
import { googleHref, type WebShown } from "@/lib/webAsk";
import type { CommandResult } from "@/lib/zefiroTypes";
import { useI18n, useTexts } from "./I18nProvider";
import { ZCMD_TEXTS } from "./zefiroCommand.texts";

// Una ricerca su internet: parte da sola quando la risposta appare. Le richieste in corso stanno fuori dal componente, perché il
// riquadro si può chiudere e riaprire e una ricerca già pagata non deve ripartire.
type Failed = { why: string; message?: string };
const running = new Map<string, Promise<WebShown | Failed>>();
function search(q: string, again: boolean) {
  const key = `${again}:${q}`;
  const known = running.get(key);
  if (known) return known;
  const work = fetch("/dashboard/cerca", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q, again }) })
    .then(async (answer): Promise<WebShown | Failed> => (answer.redirected ? { why: "signedOut" } : await answer.json()))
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

export default function ZefiroWeb({ result, onChange }: { result: Extract<CommandResult, { kind: "web" }>; onChange: (next: CommandResult) => void }) {
  const t = useTexts(ZCMD_TEXTS);
  const { locale } = useI18n();
  const { q, again = false, found, failed } = result;
  const waiting = !found && !failed;
  useEffect(() => {
    if (!waiting) return;
    let here = true;
    void search(q, again).then((answer) => {
      if (here) onChange("items" in answer ? { kind: "web", q, found: answer } : { kind: "web", q, failed: answer });
    });
    return () => {
      here = false;
    };
    // onChange cambia a ogni disegno: la ricerca dipende solo dalla domanda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, q, again]);

  const google = <a href={googleHref(q)} target="_blank" rel="noreferrer" className={link}><ExternalLink size={12} aria-hidden /> {t("webGoogle")}</a>;
  if (waiting)
    return (
      <p role="status" className="flex items-start gap-1.5 px-1 text-sm text-slate-600">
        <Globe size={14} className="mt-0.5 shrink-0 animate-pulse text-gr-accent-strong" aria-hidden /> {t("webLooking")}
      </p>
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
        <span className="inline-flex items-center gap-1 rounded-full bg-gr-accent/15 px-2 py-0.5 text-[10px] font-semibold text-gr-accent-strong">{found.free ? <Globe size={11} aria-hidden /> : <Sparkles size={11} aria-hidden />} {t(found.free ? "webBadgeFree" : "webBadge")}</span>
        {found.free && t("webFree", { date: new Date(`${found.on}T12:00:00`).toLocaleDateString(locale, { day: "numeric", month: "long" }) })}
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
      <div className="flex flex-wrap gap-1.5 px-1">
        {google}
        {found.free && <button type="button" onClick={() => onChange({ kind: "web", q, again: true })} className={link}><RotateCw size={12} aria-hidden /> {t("webAgain")}</button>}
      </div>
    </div>
  );
}
