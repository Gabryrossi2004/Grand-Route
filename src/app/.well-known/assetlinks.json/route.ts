// Android App Links: dice ad Android che le app di Grand Route possono aprire i link di questo sito
// (oggi l'app «Grand Route» apre i viaggi condivisi, viaggi.grandroute.it/t/…).
// Le «impronte» (SHA-256) dei certificati si mettono su Vercel, separate da virgole:
//   ANDROID_SHA256_VIAGGI  → Play Console → app «Grand Route» → Test e rilascio → Configurazione → Integrità dell'app →
//                            «Certificato della chiave di firma dell'app» (e, se si vuole, quello della chiave di caricamento)
//   ANDROID_SHA256_PRO     → lo stesso per «Grand Route Pro» (per ora non apre link, si può lasciare vuoto)
// Senza variabili la risposta è un elenco vuoto: i link si aprono nel browser come oggi.
const APPS: { pkg: string; env: string | undefined }[] = [
  { pkg: "it.grandroute.viaggi", env: process.env.ANDROID_SHA256_VIAGGI },
  { pkg: "it.grandroute.pro", env: process.env.ANDROID_SHA256_PRO },
];

const fingerprints = (v: string | undefined) =>
  (v ?? "")
    .split(/[,\s]+/)
    .map((f) => f.trim().toUpperCase())
    .filter((f) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(f));

export function GET() {
  const body = APPS.map(({ pkg, env }) => ({ pkg, prints: fingerprints(env) }))
    .filter((a) => a.prints.length > 0)
    .map((a) => ({
      relation: ["delegate_permission/common.handle_all_urls"],
      target: { namespace: "android_app", package_name: a.pkg, sha256_cert_fingerprints: a.prints },
    }));
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
