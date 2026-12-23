#!/bin/bash
# Prove del sito dall'inizio alla fine: accende la copia di prova, costruisce il sito, apre le pagine con un browser vero.
#   npm run prove                     tutto
#   npm run prove -- viaggi           solo le prove che hanno «viaggi» nel nome del file
#   SENZA_BUILD=1 npm run prove       riusa il sito già costruito (se è cambiato solo il codice delle prove)
set -eo pipefail
cd "$(dirname "$0")/.."
source e2e/stack/env.sh
trap 'bash e2e/stack/stop.sh' EXIT
bash e2e/stack/start.sh
[ -n "$SENZA_BUILD" ] || npx next build
curl -s "$E2E_SITE_URL" -o /dev/null && { echo "La porta $E2E_SITE_PORT è già occupata da un altro programma."; exit 1; }
nohup node node_modules/next/dist/bin/next start -p "$E2E_SITE_PORT" >"$E2E_DIR/site.log" 2>&1 & echo $! >"$E2E_DIR/site.pid"
for _ in $(seq 100); do curl -fs "$E2E_SITE_URL/login" -o /dev/null && break; sleep 0.2; done
npx playwright test --config e2e/playwright.config.ts --trace off "$@"
