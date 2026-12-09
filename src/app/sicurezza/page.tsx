import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";
import { MFA_PATH, needsSecondStep } from "@/lib/mfa";
import { isTradeKind } from "@/lib/network/kinds";
import MfaManager from "./MfaManager";
import DeleteAccount from "./DeleteAccount";
import { getMyAccountDeletion } from "@/lib/actions/account";

export const metadata = { title: "Sicurezza e accesso" };

// Sicurezza dell'account: verifica in due passaggi con un'app di autenticazione. Uguale per tutte le aree.
export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ obbligatoria?: string }> }) {
  const { obbligatoria } = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const claims = auth?.claims;
  if (!claims?.sub) redirect(PRO_LOGIN + "?next=/sicurezza");
  const meta = (claims.user_metadata ?? {}) as { account_kind?: string; business_kind?: string };
  const isPro = meta.account_kind !== "traveler" && Boolean(meta.business_kind);

  const { data: sess } = await supabase.auth.getSession();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(sess.session?.access_token);
  if (needsSecondStep(aal)) redirect(`${MFA_PATH}?porta=${isPro ? "pro" : "client"}&next=${encodeURIComponent("/sicurezza")}`);

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const list = (factors?.totp ?? []).map((f) => ({ id: f.id, name: f.friendly_name ?? "Dispositivo", createdAt: f.created_at }));

  // dove tornare
  const home = meta.account_kind === "traveler" ? "/viaggiatore" : isPro ? (isTradeKind(meta.business_kind) ? "/dashboard" : "/rete/home") : "/client";
  const signInUrl = isPro ? PRO_LOGIN : CLIENT_LOGIN;
  const deletion = await getMyAccountDeletion();

  return (
    <div className="relative min-h-screen overflow-hidden bg-gr-cream px-4 py-8">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 right-[-8%] h-96 w-96 rounded-full bg-gr-accent/20 blur-3xl" />
        <div className="absolute bottom-[-15%] left-[-8%] h-96 w-96 rounded-full bg-gr-primary/10 blur-3xl" />
      </div>
      <div className="relative z-10 mx-auto w-full max-w-lg">
        <Link href={home} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-gr-primary">
          <ArrowLeft size={14} aria-hidden /> Torna a Grand Route
        </Link>
        <div className="overflow-hidden rounded-2xl border border-gr-line bg-white shadow-lg shadow-gr-line/40">
          <div className="h-1.5 bg-gradient-to-r from-gr-accent via-gr-accent-pale to-gr-accent" />
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gr-muted">Sicurezza e accesso</p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-medium text-gr-primary">Verifica in due passaggi</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Oltre alla password, per entrare serve un codice di 6 cifre generato da un&apos;app sul tuo telefono. Anche se qualcuno scoprisse la tua password, senza il tuo telefono non può entrare.
            </p>
            {obbligatoria && list.length === 0 && (
              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                Per proteggere i dati dei clienti, la verifica in due passaggi è <strong>obbligatoria</strong> per il tuo account. Attivala qui sotto: ci vuole un minuto.
              </p>
            )}
            <MfaManager initial={list} home={home} signInUrl={signInUrl} forced={Boolean(obbligatoria)} />
          </div>
        </div>
        {deletion && (
          <section id="elimina" className="mt-6 scroll-mt-6 rounded-2xl border border-gr-line bg-white p-6 shadow-sm sm:p-8" aria-labelledby="elimina-titolo">
            <h2 id="elimina-titolo" className="font-[family-name:var(--font-display)] text-xl font-medium text-gr-primary">Elimina l&apos;account</h2>
            <p className="mb-4 mt-1 text-sm text-slate-600">Puoi chiudere il tuo account Grand Route quando vuoi.</p>
            <DeleteAccount initial={deletion} exitUrl={signInUrl} />
          </section>
        )}
      </div>
    </div>
  );
}
