# Indirizzi e chiavi FINTE della copia di prova: valgono solo su questo computer, non aprono nulla di vero.
export E2E_DIR="${E2E_DIR:-/tmp/gr-e2e}"
export E2E_PG_PORT="${E2E_PG_PORT:-5599}" E2E_REST_PORT="${E2E_REST_PORT:-3101}"
export E2E_GATEWAY_PORT="${E2E_GATEWAY_PORT:-54989}" E2E_SITE_PORT="${E2E_SITE_PORT:-3200}"
export E2E_JWT_SECRET="solo-per-le-prove-locali-0123456789abcdef"
export E2E_DB_URL="postgres://postgres@127.0.0.1:$E2E_PG_PORT/gr"
export E2E_SITE_URL="http://localhost:$E2E_SITE_PORT"
export NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:$E2E_GATEWAY_PORT" NEXT_PUBLIC_SUPABASE_ANON_KEY="chiave-finta"
export CLIENT_DATA_ENCRYPTION_KEY="solo-per-le-prove" CRON_SECRET="solo-per-le-prove"
export NEXT_TELEMETRY_DISABLED=1
# Riconferme ai fornitori: le email finiscono nel ponte (e2e/stack/gateway.cjs), non partono davvero
export RESEND_API_URL="http://127.0.0.1:$E2E_GATEWAY_PORT/resend" RESEND_API_KEY="chiave-finta"
export RECONFIRM_REPLY_DOMAIN="risposte.prova.example" RESEND_WEBHOOK_SECRET="whsec_c29sby1wZXItbGUtcHJvdmUtbG9jYWxp"
# Gmail: al posto di Google risponde il ponte
export GOOGLE_API_ORIGIN="http://127.0.0.1:$E2E_GATEWAY_PORT/google" GOOGLE_CLIENT_ID="finto" GOOGLE_CLIENT_SECRET="finto" GMAIL_APERTA=1
