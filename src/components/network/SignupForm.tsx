"use client";

import { areaHref, CLIENT_LOGIN } from "@/lib/areas";
import { useState, useTransition } from "react";
import Link from "next/link";
import { Briefcase, Building2, Camera, Car, Compass, Hotel, MapPinned, Mountain, Palette, Shapes, Ship, User, Users, Wine } from "lucide-react";
import AuthBrandHeader from "@/components/AuthBrandHeader";
import AuthShell from "@/components/AuthShell";
import BusinessFields from "@/components/network/BusinessFields";
import { signup } from "@/app/signup/actions";
import { KIND_GROUPS, KIND_INFO, SELECTABLE_KINDS, isTradeKind, type BusinessKind } from "@/lib/network/kinds";

const ICONS = { briefcase: Briefcase, building: Building2, map: MapPinned, compass: Compass, car: Car, hotel: Hotel, mountain: Mountain, shapes: Shapes, ship: Ship, wine: Wine, palette: Palette, camera: Camera };
const input = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-gr-accent focus:ring-2 focus:ring-gr-sand";

export default function SignupForm({ initialKind, referral, inviteCode, inviteEmail }: { initialKind?: string; referral?: string | null; inviteCode?: string; inviteEmail?: string }) {
  const [state, setState] = useState<Awaited<ReturnType<typeof signup>>>();
  const [pending, start] = useTransition();
  // Invio manuale: con l'azione automatica il modulo si svuota dopo un errore e si perderebbe tutto quello che hai scritto
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => setState(await signup(undefined, fd)));
  };
  const [kind, setKind] = useState<BusinessKind>(SELECTABLE_KINDS.includes(initialKind as BusinessKind) ? (initialKind as BusinessKind) : "agenzia");
  const trade = isTradeKind(kind);
  // Account individuale (si lavora da soli) o aziendale (si possono invitare i colleghi): solo per agenzie, TO e DMC
  const [mode, setMode] = useState<"individuale" | "azienda">("individuale");
  const errors = state?.errors ?? {};

  if (state?.success) {
    return (
      <AuthShell>
        <div className="text-center">
          <AuthBrandHeader />
          <h1 className="mb-2 text-xl font-semibold text-slate-900">Controlla la tua email</h1>
          <p className="text-sm text-slate-500">Ti abbiamo mandato un link di conferma. Clicca sul link e poi torna qui per accedere.</p>
          {!trade && (
            <p className="mt-3 text-sm text-slate-500">
              Dopo il primo accesso il tuo profilo viene controllato dal nostro team: appena è verificato compari nell&apos;elenco dei Partner.
            </p>
          )}
          <Link href="/professionisti" className="mt-6 inline-block text-sm font-medium text-gr-primary hover:underline">
            Vai al login
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell wide>
      <AuthBrandHeader />
      <h1 className="mb-1 text-xl font-semibold text-slate-900">Crea il tuo account</h1>
      <p className="mb-6 text-sm text-slate-500">Per chi lavora nel turismo: agenzie e tour operator, ma anche trasporti, barche, cibo e vino, natura e sport, cultura e artigianato, guide, strutture e altri servizi.</p>
      {referral && (
        <p className="-mt-3 mb-6 rounded-xl border border-gr-accent bg-[#fdf6e6] px-4 py-3 text-sm text-gr-primary">
          <strong>Sei stato invitato da un collega!</strong> Quando il tuo profilo sarà verificato e avrai iniziato a lavorare su Grand Route avrai uno sconto di benvenuto.
        </p>
      )}

      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="accountMode" value={trade ? mode : "individuale"} />
        {referral && <input type="hidden" name="referral" value={referral} />}
        {inviteCode && <input type="hidden" name="signup_invite" value={inviteCode} />}

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">1. Che attività svolgi?</h2>
          <div className="flex flex-col gap-4">
            {KIND_GROUPS.map((g) => (
              <div key={g.title}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gr-muted">{g.title}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {g.kinds.map((k) => {
                    const Icon = ICONS[KIND_INFO[k].icon];
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        aria-pressed={kind === k}
                        className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                          kind === k ? "border-gr-primary bg-gr-primary/5 ring-2 ring-gr-primary/20" : "border-gr-line bg-white hover:border-gr-accent-strong"
                        }`}
                      >
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${kind === k ? "bg-gr-primary text-white" : "bg-gr-cream text-gr-primary"}`}>
                          <Icon size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-slate-900">{KIND_INFO[k].label}</span>
                          <span className="block text-xs text-slate-500">{KIND_INFO[k].short}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {trade ? "Con questo account usi il gestionale e la sezione Partner." : "Con questo account usi la sezione Partner: profilo, elenco, richieste e valutazioni."}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">2. Il tuo account</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">Nome e cognome</label>
              <input id="fullName" name="fullName" type="text" required className={input} />
            </div>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input id="email" name="email" type="email" required className={`${input} ${inviteEmail ? "bg-slate-50 text-slate-600" : ""}`} defaultValue={inviteEmail} readOnly={!!inviteEmail} />
              {inviteEmail && <p className="mt-1 text-xs text-slate-500">L&apos;invito è personale: vale solo per questa email.</p>}
            </div>
            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <input id="password" name="password" type="password" required minLength={8} className={input} />
            </div>
          </div>
          {trade && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-slate-700">Come lavori?</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    { id: "individuale", Icon: User, label: "Individuale", text: "Lavori da solo: un account, una persona." },
                    { id: "azienda", Icon: Users, label: "Azienda / team", text: "Puoi invitare i colleghi, ognuno con la sua email e il suo ruolo." },
                  ] as const
                ).map(({ id, Icon, label, text }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    aria-pressed={mode === id}
                    className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                      mode === id ? "border-gr-primary bg-gr-primary/5 ring-2 ring-gr-primary/20" : "border-gr-line bg-white hover:border-gr-accent-strong"
                    }`}
                  >
                    <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mode === id ? "bg-gr-primary text-white" : "bg-gr-cream text-gr-primary"}`}>
                      <Icon size={18} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{label}</span>
                      <span className="block text-xs text-slate-500">{text}</span>
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-500">Puoi passare all&apos;account aziendale anche dopo, dalle Impostazioni.</p>
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 text-base font-semibold text-slate-900">3. I dati dell&apos;attività</h2>
          {trade ? (
            <details className="rounded-xl border border-gr-line p-4">
              <summary className="cursor-pointer text-sm font-medium text-gr-primary">
                Facoltativo adesso: servono per comparire nell&apos;elenco dei Partner (puoi completarli dopo)
              </summary>
              <div className="mt-5">
                <BusinessFields key={kind} kind={kind} errors={errors} />
              </div>
            </details>
          ) : (
            <BusinessFields key={kind} kind={kind} errors={errors} />
          )}
          {trade && Object.keys(errors).length > 0 && <p className="mt-2 text-sm text-red-600">Apri «I dati dell&apos;attività»: ci sono campi da controllare.</p>}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold text-slate-900">4. Consensi</h2>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-gr-primary focus:ring-gr-accent" />
            <span>
              Ho letto e accetto i{" "}
              <Link href="/termini" target="_blank" className="font-medium text-gr-primary hover:underline">Termini di Servizio</Link> e l&apos;
              <Link href="/privacy" target="_blank" className="font-medium text-gr-primary hover:underline">Informativa sulla Privacy</Link>.
            </span>
          </label>
          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input type="checkbox" name="acceptTruth" className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-gr-primary focus:ring-gr-accent" />
            <span>
              Dichiaro che i dati dell&apos;attività sono veritieri e che esercito l&apos;attività indicata, con le licenze e le assicurazioni previste dalla legge. So che Grand Route non è parte dei contratti
              tra i professionisti né delle assicurazioni, e non le verifica. So che il profilo viene controllato prima di comparire
              nell&apos;elenco, e che le valutazioni nella Rete sono anonime (solo positivo o negativo) e non si danno a chi fa il mio stesso mestiere.
              {errors.acceptTruth && <span className="ml-1 font-medium text-[#c0392b]">{errors.acceptTruth}</span>}
            </span>
          </label>
          <p className="text-xs text-slate-500">
            L&apos;accesso alla Rete è gratuito durante la fase di prova. In seguito è previsto un abbonamento di pochi euro al mese: ti avvisiamo prima.
          </p>
        </section>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-gr-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-gr-line transition hover:bg-gr-primary-dark disabled:opacity-60"
        >
          {pending ? "Creazione account…" : "Registrati"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Hai già un account?{" "}
        <Link href="/professionisti" className="font-medium text-gr-primary hover:underline">Accedi</Link>
      </p>
      <p className="mt-2 text-center text-xs text-slate-500">
        Sei un cliente o un viaggiatore?{" "}
        <a href={areaHref("client", CLIENT_LOGIN)} className="font-medium hover:underline">Area clienti</a>
      </p>
    </AuthShell>
  );
}
