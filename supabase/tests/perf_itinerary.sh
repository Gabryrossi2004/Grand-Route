#!/bin/bash
# Misura quanto ci vuole ad aprire un itinerario (giorni + attività + foto, come loadTripDays) con tanti dati:
# 30 agenzie, 1.200 viaggi, 72.000 attività, 24.000 foto. Confronta prima (fino alla 0095) e dopo (con la 0096).
# Serve un PostgreSQL locale come per run.sh. Ci mette qualche minuto (la versione vecchia è lenta).
set -eo pipefail
cd "$(dirname "$0")"
: "${PGHOST:=localhost}" "${PGUSER:=postgres}"; export PGHOST PGUSER
MIG=../migrations
build() { # nome, ultima migrazione inclusa
  psql -qc "drop database if exists $1" -c "create database $1" >/dev/null
  psql -d "$1" -q -v ON_ERROR_STOP=1 -f supabase_stub.sql >/dev/null 2>&1
  for f in $MIG/*.sql; do
    [[ "$(basename "$f")" > "$2" ]] && continue
    psql -d "$1" -q -v ON_ERROR_STOP=1 -f "$f" >/tmp/gr-mig.log 2>&1 || { echo "Migrazione fallita: $f"; tail -5 /tmp/gr-mig.log; exit 1; }
  done
  psql -d "$1" -q -f seed_mfa.sql >/dev/null 2>&1
  psql -d "$1" -q -v ON_ERROR_STOP=1 -f perf_bigdata.sql >/dev/null
}
bench() { # database
  read -r OWNER TRIP <<<"$(psql -d "$1" -At -F' ' -c "select t.owner_id, t.id from trips t join clients c on c.id=t.client_id where c.full_name='Cliente 5-3'")"
  PUB=$(psql -d "$1" -At -c "select id from trips where public_slug='big-7-9'")
  psql -d "$1" -qc "update clients set user_id='cccccccc-0000-0000-0000-000000000001' where full_name='Cliente 5-3'"
  local Q="select d.*, (select json_agg(a2) from (select a.*, (select json_agg(p) from public.activity_photos p where p.activity_id=a.id) photos from public.activities a where a.trip_day_id=d.id) a2) from public.trip_days d where d.trip_id = 'TRIP' order by day_order"
  run() {
    psql -d "$1" -At <<SQL 2>&1 | grep -E "Planning|Execution" | tr '\n' ' ' | sed "s/^/  $2: /"; echo
begin; set local role $3; select set_config('request.jwt.claims','$4',true) \g /dev/null
explain (analyze, summary) ${Q//TRIP/$5};
rollback;
SQL
  }
  run "$1" "agenzia proprietaria" authenticated "{\"sub\":\"$OWNER\",\"role\":\"authenticated\"}" "$TRIP"
  run "$1" "cliente del viaggio " authenticated '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}' "$TRIP"
  run "$1" "pagina pubblica     " anon '{"role":"anon"}' "$PUB"
}
echo "Preparo i database (qualche minuto)…"
build grperf_old 0095_zzz
build grperf_new 9999
echo "== Prima (fino alla 0095)"; bench grperf_old
echo "== Dopo (con la 0096)"; bench grperf_new
psql -qc "drop database grperf_old" -c "drop database grperf_new" >/dev/null
