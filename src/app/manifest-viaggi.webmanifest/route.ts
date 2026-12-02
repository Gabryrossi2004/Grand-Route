// App dei CLIENTI (clienti delle agenzie e viaggiatori fai-da-te): si apre dall'accesso clienti.
// Quella dei professionisti è in src/app/manifest.ts.
export const dynamic = "force-static";

export function GET() {
  const manifest = {
    id: "/clienti",
    name: "Grand Route – I miei viaggi",
    short_name: "Grand Route",
    description: "I tuoi viaggi: programma giorno per giorno, documenti, messaggi con l'agenzia e ricordi.",
    lang: "it",
    start_url: "/clienti",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#233c5e",
    theme_color: "#233c5e",
    icons: [
      { src: "/icons/client-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/client-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/client-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
