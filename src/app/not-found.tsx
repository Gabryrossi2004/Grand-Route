import Image from "next/image";
import Link from "next/link";

// Pagina non trovata: indirizzo sbagliato, viaggio non più pubblicato o link scaduto.
// Resta una pagina fissa (nessun dato, nessun cookie), perciò il testo è in italiano e in inglese insieme.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-gr-cream via-gr-bg-mid to-gr-bg-end px-6 py-16 text-center">
      <Image src="/grand-route-logo.jpg" alt="Grand Route" width={64} height={64} className="rounded-xl shadow-sm" />
      <h1 className="mt-6 text-3xl font-medium text-gr-primary">Questa pagina non c&apos;è</h1>
      <p className="mt-3 max-w-sm text-balance text-sm text-slate-600">
        L&apos;indirizzo potrebbe essere sbagliato, oppure il viaggio non è più pubblicato. Se il link te l&apos;ha mandato la tua agenzia, chiedile quello aggiornato.
      </p>
      <p lang="en" className="mt-3 max-w-sm text-balance text-xs text-slate-500">
        This page doesn&apos;t exist, or the trip is no longer published. If your travel agent sent you the link, ask for an updated one.
      </p>
      <Link href="/" className="mt-7 rounded-lg bg-gr-primary px-6 py-3 text-sm font-semibold text-gr-cream shadow-sm hover:bg-gr-primary-dark">
        Torna all&apos;inizio · Home
      </Link>
    </main>
  );
}
