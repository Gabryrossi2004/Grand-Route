"use client";

import { useState, useTransition } from "react";
import { CalendarPlus, Check, Copy, Loader2, RefreshCw } from "lucide-react";
import { getCalendarToken } from "@/lib/actions/agenda";

type Device = "iphone" | "android" | "outlook";

// «Calendario sul telefono»: un indirizzo segreto a cui il calendario del telefono (Google, Apple, Outlook) si iscrive
// e da cui rilegge i servizi da solo, ogni ora circa. L'indirizzo si crea solo quando serve.
export default function CalendarSync() {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [device, setDevice] = useState<Device>("iphone");
  const [confirmRenew, setConfirmRenew] = useState(false);
  const [pending, start] = useTransition();

  const load = (renew: boolean) =>
    start(async () => {
      setError(null);
      const r = await getCalendarToken(renew);
      if (!r.ok) return setError(r.error);
      setUrl(`${window.location.origin}/api/calendario/${r.token}.ics`);
      setConfirmRenew(false);
      setCopied(false);
    });

  const webcal = url ? url.replace(/^https?:\/\//, "webcal://") : null;
  const tab = (d: Device, label: string) => (
    <button
      key={d}
      type="button"
      onClick={() => setDevice(d)}
      aria-pressed={device === d}
      className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition ${device === d ? "bg-[#233c5e] text-white" : "border border-[#e6d7bb] bg-white text-[#233c5e] hover:bg-[#faf3e6]"}`}
    >
      {label}
    </button>
  );

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // se il telefono non lo permette, si può selezionare il testo a mano
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  return (
    <section className="mt-8 rounded-2xl border border-[#e6d7bb] bg-white p-4 print:hidden">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (!open && !url) load(false);
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-3 text-left"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#faf3e6] text-[#233c5e]"><CalendarPlus size={20} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-[#233c5e]">Calendario sul telefono</span>
          <span className="block text-sm text-slate-600">Vedi i tuoi servizi nel calendario del telefono, sempre aggiornati.</span>
        </span>
        <span className="text-sm font-semibold text-[#756548]">{open ? "Chiudi" : "Apri"}</span>
      </button>

      {open && (
        <div className="mt-4 space-y-4 text-sm text-slate-700">
          {pending && !url && <p className="flex items-center gap-2 text-slate-500"><Loader2 size={16} className="animate-spin" /> Preparo il tuo indirizzo…</p>}
          {error && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{error}</p>}
          {url && (
            <>
              <p>
                Aggiungi questo indirizzo al calendario <strong>una volta sola</strong>: da quel momento i servizi nuovi, spostati o annullati compaiono da soli (di solito entro un&apos;ora; Google può metterci fino a qualche ora).
              </p>
              <div className="flex flex-wrap gap-2">{tab("iphone", "iPhone / Mac")}{tab("android", "Android / Google")}{tab("outlook", "Outlook")}</div>

              {device === "iphone" && (
                <div className="space-y-2">
                  <a href={webcal ?? "#"} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#233c5e] px-4 font-semibold text-white active:scale-[0.97]">
                    <CalendarPlus size={17} aria-hidden /> Aggiungi al calendario
                  </a>
                  <p className="text-slate-600">Tocca il tasto e conferma «Iscriviti». Se non succede nulla: Impostazioni → Calendario → Account → Aggiungi account → Altro → Aggiungi calendario con iscrizione, e incolla l&apos;indirizzo qui sotto.</p>
                </div>
              )}
              {device === "android" && (
                <ol className="list-decimal space-y-1 pl-5 text-slate-600">
                  <li>Copia l&apos;indirizzo qui sotto.</li>
                  <li>Apri <strong>calendar.google.com</strong> dal computer (dal telefono non si può) e accedi con il tuo account Google.</li>
                  <li>A sinistra, accanto a «Altri calendari», premi <strong>+</strong> → <strong>Da URL</strong>, incolla l&apos;indirizzo e conferma.</li>
                  <li>Sul telefono, nell&apos;app Calendar, controlla che il calendario «Grand Route» sia spuntato.</li>
                </ol>
              )}
              {device === "outlook" && (
                <ol className="list-decimal space-y-1 pl-5 text-slate-600">
                  <li>Copia l&apos;indirizzo qui sotto.</li>
                  <li>In Outlook (web): Aggiungi calendario → <strong>Iscriviti dal web</strong>.</li>
                  <li>Incolla l&apos;indirizzo, dai un nome («Grand Route») e conferma.</li>
                </ol>
              )}

              <div>
                <label htmlFor="cal-url" className="mb-1 block text-xs font-semibold uppercase text-[#a08a5e]">Il tuo indirizzo segreto</label>
                <div className="flex gap-2">
                  <input
                    id="cal-url"
                    readOnly
                    value={url}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 text-xs text-slate-700"
                  />
                  <button type="button" onClick={copy} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-[#e6d7bb] bg-white px-3 font-semibold text-[#233c5e] hover:bg-[#faf3e6] active:scale-[0.97]">
                    {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {copied ? "Copiato" : "Copia"}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-slate-500">Chi ha questo indirizzo vede i tuoi servizi (clienti, orari, telefoni): non condividerlo.</p>
              </div>

              <div className="border-t border-[#f2e2c4] pt-3">
                {!confirmRenew ? (
                  <button type="button" onClick={() => setConfirmRenew(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 underline underline-offset-2">
                    <RefreshCw size={14} aria-hidden /> Genera un nuovo indirizzo
                  </button>
                ) : (
                  <div className="rounded-xl bg-amber-50 p-3">
                    <p className="text-amber-900">Il vecchio indirizzo smetterà di funzionare e dovrai iscrivere di nuovo il calendario. Usalo se pensi che qualcuno l&apos;abbia ricevuto per errore.</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" disabled={pending} onClick={() => load(true)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-[#233c5e] px-3 font-semibold text-white disabled:opacity-60">
                        {pending && <Loader2 size={14} className="animate-spin" aria-hidden />} Sì, genera
                      </button>
                      <button type="button" onClick={() => setConfirmRenew(false)} className="min-h-10 rounded-lg border border-[#e6d7bb] bg-white px-3 font-semibold text-[#233c5e]">Annulla</button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
