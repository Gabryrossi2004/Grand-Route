import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").host;
  } catch {
    return "*.supabase.co";
  }
})();
// Sempre https, tranne nella copia di prova su questo stesso computer (npm run prove)
const local = supabaseHost.startsWith("127.0.0.1:");
const supabaseHttp = `${local ? "http" : "https"}://${supabaseHost}`;
const supabaseWs = `${local ? "ws" : "wss"}://${supabaseHost}`;

const contentSecurityPolicy = [
  `default-src 'self'`,
  // 'wasm-unsafe-eval': il lettore di documenti (public/ocr) è un programma WebAssembly; non permette eval di JavaScript
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: ${supabaseHttp} https://gibs.earthdata.nasa.gov https://upload.wikimedia.org https://thumb.wikimedia.org https://images.unsplash.com https://images.pexels.com`,
  `font-src 'self' data:`,
  `connect-src 'self' ${supabaseHttp} ${supabaseWs} https://*.ingest.sentry.io https://*.ingest.us.sentry.io https://*.ingest.de.sentry.io`,
  `frame-ancestors 'none'`,
  `object-src 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  /* config options here */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      // foto delle attività prese da Wikimedia Commons (mostrate senza ottimizzazione: sono già nella misura giusta)
      { protocol: "https", hostname: "upload.wikimedia.org", pathname: "/wikipedia/commons/**" },
      { protocol: "https", hostname: "images.pexels.com", pathname: "/photos/**" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    // Tornando su una pagina già vista entro 30 secondi, il sito la mostra subito dalla memoria
    // del browser invece di rifare tutte le richieste (salvare o modificare qualcosa la aggiorna).
    staleTimes: { dynamic: 30, static: 180 },
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withSentryConfig(nextConfig, {
  org: "grand-route",
  project: "javascript-nextjs",
  silent: !process.env.CI,
  widenClientFileUpload: true,
});
