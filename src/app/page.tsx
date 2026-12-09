import Image from "next/image";
import { Briefcase, Compass, Sparkles } from "lucide-react";
import { areaHref, CLIENT_LOGIN, PRO_LOGIN } from "@/lib/areas";

// Ingresso del sito: due porte separate. I professionisti del turismo da una parte, i clienti e i viaggiatori dall'altra.
// Quando le due aree diventeranno due siti, ognuno mostrerà direttamente la propria porta (vedi proxy.ts).
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-gr-cream">
      <header className="flex items-center justify-center gap-2.5 border-b border-gr-line bg-gr-cream px-4 py-5">
        <Image src="/grand-route-logo.jpg" alt="Grand Route" width={36} height={36} className="rounded-lg shadow-sm" />
        <span className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide text-gr-primary">
          Grand Route
        </span>
      </header>

      <main className="grid flex-1 grid-cols-1 bg-gradient-to-b from-gr-sand via-gr-accent to-gr-primary md:grid-cols-2 md:bg-gradient-to-r">
        {/* Professionisti */}
        <section className="flex flex-col items-center justify-center gap-5 px-6 py-14 text-center md:py-20">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gr-primary text-gr-line shadow-sm">
            <Briefcase size={24} />
          </span>
          <div>
            <h2 className="text-2xl font-semibold text-gr-primary">Sono un professionista</h2>
            <p className="mx-auto mt-2 max-w-xs text-balance text-sm text-[#3d3424]">
              Dall&apos;itinerario alla fattura del fornitore, in un posto solo. Per agenzie, tour operator, guide, autisti e strutture.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <a
              href={areaHref("pro", PRO_LOGIN)}
              className="rounded-lg bg-gr-primary px-7 py-3 text-sm font-semibold text-gr-cream shadow-sm transition hover:bg-gr-primary-dark hover:shadow-md"
            >
              Accedi
            </a>
            <a href={areaHref("pro", "/signup")} className="text-sm font-medium text-gr-primary hover:underline">
              Prima volta? Registra la tua attività
            </a>
          </div>
        </section>

        {/* Clienti e viaggiatori */}
        <section className="flex flex-col items-center justify-center gap-5 px-6 py-14 text-center md:py-20">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gr-cream text-gr-primary shadow-sm">
            <Compass size={24} />
          </span>
          <div>
            <h2 className="text-2xl font-semibold text-gr-cream">Sono un viaggiatore</h2>
            <p className="mx-auto mt-2 max-w-xs text-balance text-sm text-[#f2e9d8]">
              Il viaggio che ti ha preparato l&apos;agenzia, con programma giorno per giorno e documenti. Oppure organizzane uno tu.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2.5">
            <a
              href={areaHref("client", CLIENT_LOGIN)}
              className="rounded-lg bg-gr-cream px-7 py-3 text-sm font-semibold text-gr-primary shadow-sm transition hover:bg-white hover:shadow-md"
            >
              Accedi
            </a>
            <a href={areaHref("client", CLIENT_LOGIN)} className="text-sm font-medium text-gr-cream hover:underline">
              Prima volta? Crea l&apos;account
            </a>
          </div>
        </section>
      </main>

      <footer className="flex items-center justify-center gap-2 border-t border-gr-line bg-gr-cream px-4 py-4 text-xs font-medium text-gr-muted">
        <Sparkles size={13} className="text-gr-accent" />
        Per chi organizza viaggi e per chi li fa
      </footer>
    </div>
  );
}
