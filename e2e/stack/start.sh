#!/bin/bash
# Accende la copia di prova: un PostgreSQL usa e getta con tutte le migrazioni e dati inventati, PostgREST (lo stesso
# programma che usa Supabase per leggere e scrivere le tabelle) e un piccolo ponte che imita accesso e file di Supabase.
# Non tocca mai il database vero. Si spegne con e2e/stack/stop.sh
set -eo pipefail
cd "$(dirname "$0")/../.."
source e2e/stack/env.sh
bash e2e/stack/stop.sh
mkdir -p "$E2E_DIR"; chmod 777 "$E2E_DIR"
rm -rf "${E2E_DIR:?}/pg" # il database della prova precedente

# --- PostgreSQL (il programma deve essere installato: su Ubuntu è in /usr/lib/postgresql)
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$PGBIN/initdb" ] || { echo "Manca PostgreSQL (initdb non trovato)."; exit 1; }
as_pg() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; } # PostgreSQL non parte come root
as_pg "$PGBIN/initdb" -D "$E2E_DIR/pg" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >"$E2E_DIR/initdb.log"
as_pg "$PGBIN/pg_ctl" -D "$E2E_DIR/pg" -w -l "$E2E_DIR/pg/server.log" \
  -o "-p $E2E_PG_PORT -k $E2E_DIR -c listen_addresses=127.0.0.1 -c fsync=off -c synchronous_commit=off -c full_page_writes=off" start >/dev/null
psql -q "postgres://postgres@127.0.0.1:$E2E_PG_PORT/postgres" -c "create database gr"
run_sql() { psql -q -v ON_ERROR_STOP=1 "$E2E_DB_URL" -f "$1" >"$E2E_DIR/sql.log" 2>&1 || { echo "Errore in $1"; tail -5 "$E2E_DIR/sql.log"; exit 1; }; }
run_sql supabase/tests/supabase_stub.sql
for f in supabase/migrations/*.sql; do run_sql "$f"; done
run_sql supabase/tests/seed_mfa.sql
run_sql e2e/stack/seed.sql

# --- PostgREST, versione fissa e controllata
VERSION=v14.3 SHA=3d619a36f0532c736857a5d6ead168b2864e2a383ab167d67acdd3d38e97508e
CACHE="${E2E_CACHE:-$HOME/.cache/gr-e2e}"; ARCHIVE="$CACHE/postgrest-$VERSION.tar.xz"
if ! echo "$SHA  $ARCHIVE" | sha256sum -c --status 2>/dev/null; then
  mkdir -p "$CACHE"
  curl -fsSL --retry 3 -o "$ARCHIVE" "https://github.com/PostgREST/postgrest/releases/download/$VERSION/postgrest-$VERSION-linux-static-x86-64.tar.xz"
  echo "$SHA  $ARCHIVE" | sha256sum -c --status || { echo "PostgREST scaricato non corrisponde alla versione attesa."; exit 1; }
fi
tar -xJf "$ARCHIVE" -C "$E2E_DIR"
cat >"$E2E_DIR/postgrest.conf" <<CONF
db-uri = "postgres://authenticator@127.0.0.1:$E2E_PG_PORT/gr"
db-schemas = "public"
db-anon-role = "anon"
db-extra-search-path = "public, extensions"
jwt-secret = "$E2E_JWT_SECRET"
server-host = "127.0.0.1"
server-port = $E2E_REST_PORT
CONF
nohup "$E2E_DIR/postgrest" "$E2E_DIR/postgrest.conf" >"$E2E_DIR/postgrest.log" 2>&1 & echo $! >"$E2E_DIR/postgrest.pid"
nohup node e2e/stack/gateway.cjs >"$E2E_DIR/gateway.log" 2>&1 & echo $! >"$E2E_DIR/gateway.pid"
for _ in $(seq 50); do
  # si chiede direttamente a PostgREST: passando dal ponte, l'attesa finirebbe nell'elenco degli errori
  curl -fs "http://127.0.0.1:$E2E_REST_PORT/" -o /dev/null && curl -fs "$NEXT_PUBLIC_SUPABASE_URL/__errors" -o /dev/null && { echo "Copia di prova accesa."; exit 0; }
  sleep 0.2
done
echo "La copia di prova non risponde."; tail -5 "$E2E_DIR/postgrest.log" "$E2E_DIR/gateway.log"; exit 1
