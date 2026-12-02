import type { MetadataRoute } from "next";

// App dei PROFESSIONISTI (icona nella schermata Home, schermo intero): agenzie, tour operator e fornitori.
// Si apre dalla porta dei professionisti: chi ha già fatto l'accesso entra direttamente nella propria area.
// Quella dei clienti è in src/app/manifest-viaggi.webmanifest (con icona blu); le pagine dei clienti la usano.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/professionisti",
    name: "Grand Route Pro",
    short_name: "GR Pro",
    description: "Il gestionale e la rete dei professionisti del turismo.",
    lang: "it",
    start_url: "/professionisti",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#faf3e6",
    theme_color: "#233c5e",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
