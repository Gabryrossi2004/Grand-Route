import type { Metadata } from "next";

// Le due app installabili di Grand Route (dal browser oggi, dagli store domani):
// PROFESSIONISTI (manifest.ts, icona color sabbia) e CLIENTI (manifest-viaggi.webmanifest, icona blu).
// Le pagine dell'area clienti usano questi metadati: chi installa l'app da lì ottiene l'app dei clienti.
export const CLIENT_MANIFEST = "/manifest-viaggi.webmanifest";

export const clientAppMetadata: Metadata = {
  manifest: CLIENT_MANIFEST,
  appleWebApp: { capable: true, title: "Grand Route", statusBarStyle: "default" },
  icons: { apple: "/icons/client-apple-180.png" },
};
