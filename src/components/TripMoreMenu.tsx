"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { AutoImportResult } from "@/lib/actions/opsSheet";
import Link from "next/link";
import { BookmarkPlus, CalendarDays, Copy, FileCheck2, FileDown, FileText, Globe2, Languages, ListChecks, Mail, MoreHorizontal } from "lucide-react";
import SaveAsProposalDialog from "@/components/SaveAsProposalDialog";
import TripCountriesDialog from "@/components/TripCountriesDialog";
import SubmitButton from "@/components/SubmitButton";
import { TranslateTripDialog } from "@/components/TranslateTripButton";
import { ASSISTANT_NAME } from "@/lib/assistant";
import { ZEFIRO_ACTION_EVENT } from "@/components/ZefiroFloating";
import { useTexts } from "@/components/I18nProvider";
import { tripEmailHref, tripWordHref } from "@/lib/office/links";
import { MORE_MENU_TEXTS } from "./TripMoreMenu.texts";

// Menu "Altro" della scheda viaggio: le azioni usate di rado, raccolte in un
// solo pulsante per tenere pulita la barra principale.
export default function TripMoreMenu({
  tripId,
  isFinal,
  stageAction,
  duplicateAction,
  modeAction,
  mode,
  hasContent,
  countries,
  autoCountries,
  tripTitle,
  destination,
}: {
  tripId: string;
  isFinal: boolean;
  stageAction: () => Promise<{ stage: string; ops: AutoImportResult | null }>;
  duplicateAction: () => void | Promise<void>;
  modeAction: () => void | Promise<void>;
  mode: "activities" | "days";
  hasContent: boolean;
  countries?: string[] | null; // undefined = funzione non ancora attiva (manca SQL 0045)
  autoCountries?: string[] | null;
  tripTitle: string;
  destination: string | null;
}) {
  const t = useTexts(MORE_MENU_TEXTS);
  const [open, setOpen] = useState(false);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [countriesOpen, setCountriesOpen] = useState(false);
  const [proposalOpen, setProposalOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [stagePending, startStage] = useTransition();
  const [stageNote, setStageNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [opsHint, setOpsHint] = useState(false);

  // Segna come finale/preliminare e dice cosa è successo nell'Operativo
  const toggleStage = () =>
    startStage(async () => {
      const res = await stageAction();
      setOpen(false);
      const o = res.ops;
      if (!o) return setStageNote({ ok: true, text: t("markedPreliminary") });
      // importazione spenta: la prima volta spieghiamo come attivarla, poi non lo diciamo più
      if (o.status === "import_off" || o.status === "off") {
        if (o.status === "import_off") {
          let seen = false;
          try {
            seen = window.localStorage.getItem("gr-ops-hint") === "1";
            window.localStorage.setItem("gr-ops-hint", "1");
          } catch {
            // senza memoria del browser lo mostriamo ogni volta: va bene lo stesso
          }
          if (!seen) setOpsHint(true);
        }
        return;
      }
      const msg: Record<AutoImportResult["status"], { ok: boolean; text: string }> = {
        added: { ok: true, text: t(o.status === "added" && o.count === 1 ? "addedOne" : "addedMany", { n: o.status === "added" ? o.count : 0 }) },
        none: { ok: true, text: t("addedNone") },
        off: { ok: true, text: "" },
        import_off: { ok: true, text: "" },
        no_dates: { ok: false, text: t("noDates") },
        error: { ok: false, text: t("importError") },
      };
      setStageNote(msg[o.status]);
    });

  // Zefiro (il personaggio) può aprire la traduzione
  useEffect(() => {
    const onAction = (event: Event) => {
      if ((event as CustomEvent).detail === "trip-translate") setTranslateOpen(true);
    };
    window.addEventListener(ZEFIRO_ACTION_EVENT, onAction);
    return () => window.removeEventListener(ZEFIRO_ACTION_EVENT, onAction);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const item =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-gr-sand-2 disabled:opacity-60";
  const hint = "px-3 pb-1 text-xs text-slate-500";

  return (
    <div ref={wrapRef} className="relative">
      {opsHint && (
        <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-gr-primary-dark/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t("opsDialog")}>
          <div className="modal-card w-full max-w-md rounded-2xl border border-gr-line bg-gr-paper-2 p-6 text-center shadow-2xl">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gr-primary text-gr-accent">
              <FileCheck2 size={22} aria-hidden />
            </span>
            <h3 className="mt-3 font-[family-name:var(--font-display)] text-xl font-semibold text-gr-primary">{t("finalTitle")}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t("opsHintA")}<strong>{t("opsHintB")}</strong>{t("opsHintC")}
              <strong>{t("opsHintD")}</strong>{t("opsHintE")}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => setOpsHint(false)} className="rounded-full border border-[#cbbfa6] px-4 py-2 text-sm font-medium text-slate-600 hover:bg-white">
                {t("notNow")}
              </button>
              <Link href="/dashboard/settings#operativo" onClick={() => setOpsHint(false)} className="rounded-full bg-gr-primary px-4 py-2 text-sm font-semibold text-white hover:bg-gr-primary-dark">
                {t("goToSettings")}
              </Link>
            </div>
          </div>
        </div>
      )}
      {stageNote && (
        <div
          role="status"
          className={`absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border px-4 py-3 text-sm shadow-lg ${stageNote.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-300 bg-amber-50 text-amber-900"}`}
        >
          <p>{stageNote.text}</p>
          <div className="mt-2 flex items-center justify-end gap-3">
            <Link href="/dashboard/operativo" className="text-xs font-semibold underline">{t("openOps")}</Link>
            <button type="button" onClick={() => setStageNote(null)} className="text-xs font-semibold">OK</button>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
      >
        <MoreHorizontal size={16} />
        {t("more")}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-gr-line bg-gr-cream p-1.5 shadow-lg"
        >
          <Link href={`/trips/${tripId}/preview?pdf=1`} target="_blank" role="menuitem" className={item}>
            <FileDown size={16} /> {t("savePdf")}
          </Link>
          <a href={tripWordHref(tripId)} role="menuitem" className={item} onClick={() => setOpen(false)}>
            <FileText size={16} /> {t("saveWord")}
          </a>
          <p className={hint}>{t("saveWordHint")}</p>
          <a href={tripEmailHref(tripId)} role="menuitem" className={item} onClick={() => setOpen(false)}>
            <Mail size={16} /> {t("emailOutlook")}
          </a>
          <p className={hint}>{t("emailOutlookHint")}</p>

          <button type="button" role="menuitem" className={item} onClick={toggleStage} disabled={stagePending}>
            <FileCheck2 size={16} /> {stagePending ? t("oneMoment") : isFinal ? t("markPreliminary") : t("markFinal")}
          </button>
          <p className={hint}>{t("stageHint")}</p>

          {!hasContent && (
            <>
              <form action={modeAction}>
                <button type="submit" role="menuitem" className={item}>
                  {mode === "days" ? <ListChecks size={16} /> : <CalendarDays size={16} />}
                  {mode === "days" ? t("byActivity") : t("byDay")}
                </button>
              </form>
              <p className={hint}>
                {mode === "days"
                  ? t("byDayHint")
                  : t("byActivityHint")}
              </p>
            </>
          )}

          <form action={duplicateAction}>
            <SubmitButton pendingLabel={t("creatingVariant")} className={item}>
              <Copy size={16} /> {t("createVariant")}
            </SubmitButton>
          </form>

          {hasContent && (
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                setOpen(false);
                setProposalOpen(true);
              }}
            >
              <BookmarkPlus size={16} /> {t("saveProposal")}
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              setTranslateOpen(true);
            }}
          >
            <Languages size={16} /> {t("translateWith", { name: ASSISTANT_NAME })}
          </button>

          {countries !== undefined && (
            <>
              <button
                type="button"
                role="menuitem"
                className={item}
                onClick={() => {
                  setOpen(false);
                  setCountriesOpen(true);
                }}
              >
                <Globe2 size={16} /> {t("countries")}
              </button>
              <p className={hint}>{t("countriesHint")}</p>
            </>
          )}
        </div>
      )}

      {translateOpen && <TranslateTripDialog tripId={tripId} onClose={() => setTranslateOpen(false)} />}
      {proposalOpen && (
        <SaveAsProposalDialog
          tripId={tripId}
          tripTitle={tripTitle}
          destination={destination}
          countries={[...new Set([...(countries ?? []), ...(autoCountries ?? [])])]}
          onClose={() => setProposalOpen(false)}
        />
      )}
      {countriesOpen && <TripCountriesDialog tripId={tripId} manual={countries ?? []} auto={autoCountries ?? null} onClose={() => setCountriesOpen(false)} />}
    </div>
  );
}
