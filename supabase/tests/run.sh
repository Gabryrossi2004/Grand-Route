#!/bin/bash
# Test delle regole del database: itinerari più veloci (0095), pulizia dei file (0096), verifica in due passaggi (0097).
# Serve un PostgreSQL locale (16 o più) raggiungibile con psql: variabili PGHOST, PGUSER, PGPASSWORD come al solito.
# Crea due database usa e getta: grold (migrazioni fino alla 0094) e grnew (tutte), con gli stessi dati di prova,
# e controlla che:
#   - chi ha il secondo passaggio attivo ma ha scritto solo la password non veda né cambi nessun dato;
#   - dopo il codice, e per chi non ha il secondo passaggio, si veda esattamente quello che si vedeva prima
#     (vale anche per le regole riscritte dalla 0095);
#   - la pulizia dei file tolga solo i file che non servono più a nessuno.
# La misura dei tempi degli itinerari con tanti dati è a parte: supabase/tests/perf_itinerary.sh
# Uso: supabase/tests/run.sh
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
  psql -d "$1" -q -f seed_mfa.sql >/tmp/gr-seed.log 2>&1 || { echo "Dati di prova falliti su $1"; tail -5 /tmp/gr-seed.log; exit 1; }
}
echo "Preparo i database di prova…"
build grold 0094_zzz
build grnew 9999
echo "== Prima e dopo, tabella per tabella"
bash compare_before_after.sh
echo "== Controlli puntuali (0097)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f mfa_aal2_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Pagina pubblica del viaggio (0098)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f public_trip_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Pulizia dei file (0096)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f storage_cleanup_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$\|skipping'
echo "== Archivio delle foto (0101)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f photo_library_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Dati interni del viaggio nascosti al cliente (0102)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f client_trip_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Note della scheda cliente e profili dei professionisti (0103)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f private_data_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
psql -d grnew -q -v ON_ERROR_STOP=1 -f client_agency_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
psql -d grnew -q -v ON_ERROR_STOP=1 -f account_guard_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
psql -d grnew -q -v ON_ERROR_STOP=1 -f claim_client_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Fasi di vendita dei preventivi (0108)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f trip_sales_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Lingua dei dispositivi per le notifiche (0109)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f push_langs_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Database più veloce, stessi permessi (0110)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f database_speed_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Lingua dell'email «Password dimenticata» (0111)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f mail_lang_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
echo "== Riconferme e risposte dei fornitori (0112)"
psql -d grnew -q -v ON_ERROR_STOP=1 -f reconfirm_checks.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //' | grep -v '^$'
psql -qc "drop database grold" -c "drop database grnew" >/dev/null
echo "Fatto: tutti i test superati."
