import type { MetadataRoute } from "next";

// Permette di installare Grand Route come app (icona nella schermata Home, schermo intero).
// Si apre dalla porta dei professionisti: chi ha già fatto l'accesso entra direttamente nella propria area.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Grand Route",
    short_name: "Grand Route",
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
