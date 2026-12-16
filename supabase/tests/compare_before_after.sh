#!/bin/bash
# Confronta ciò che vede ogni utente prima (grold, migrazioni fino alla 0094) e dopo (grnew, tutte, con la 0097)
: "${PGHOST:=localhost}" "${PGUSER:=postgres}"; export PGHOST PGUSER
A=aaaaaaaa-0000-0000-0000-000000000001; C=cccccccc-0000-0000-0000-000000000001; D=dddddddd-0000-0000-0000-000000000001; E=eeeeeeee-0000-0000-0000-000000000001
fail=0
q(){ psql -d $1 -At -c "select tbl||' '||n from ttest.visible('$2','$3')"; }
cl(){ echo "{\"sub\":\"$1\",\"role\":\"authenticated\",\"aal\":\"$2\"}"; }
# 0098: chi non è l'agenzia né il cliente non legge più la riga dei viaggi pubblicati e il profilo intero dell'agenzia;
# per loro quelle due tabelle si controllano a parte (public_trip_checks.sql), qui si confronta il resto.
PUB='^public\.(trips|profiles|clients) '
check_same_pub(){ # desc role claims
  if diff <(q grold "$2" "$3" | grep -Ev "$PUB") <(q grnew "$2" "$3" | grep -Ev "$PUB") >/tmp/d.txt; then echo "PASS  $1: tutto come prima (viaggi e profili a parte)"; else echo "FAIL  $1"; cat /tmp/d.txt; fail=1; fi; }
check_same(){ # desc role claims
  if diff <(q grold "$2" "$3") <(q grnew "$2" "$3") >/tmp/d.txt; then echo "PASS  $1: tutto come prima ($(q grnew "$2" "$3" | awk '$2!="0"&&$2!="ERR"' | wc -l) tabelle con dati visibili)"; else echo "FAIL  $1"; cat /tmp/d.txt; fail=1; fi; }
check_none(){ # desc role claims
  local before=$(q grold "$2" "$3" | awk '$2!="0"&&$2!="ERR"' | wc -l)
  local leak=$(q grnew "$2" "$3" | awk '$2!="0"&&$2!="ERR"')
  if [ -z "$leak" ]; then echo "PASS  $1: nessun dato (prima ne vedeva in $before tabelle)"; else echo "FAIL  $1: vede ancora"; echo "$leak"; fail=1; fi; }
psql -d grnew -qc "update public.security_settings set mfa_required_pro=false"
echo "== Interruttore professionisti SPENTO"
check_none "Agenzia CON secondo passaggio, solo password (aal1)" authenticated "$(cl $A aal1)"
# 0103: degli altri professionisti l'agenzia legge solo nome e logo (private_data_checks.sql)
check_same_pub "Agenzia CON secondo passaggio, dopo il codice (aal2)" authenticated "$(cl $A aal2)"
check_none "Cliente CON secondo passaggio, solo password" authenticated "$(cl $C aal1)"
# 0102: il cliente legge i suoi viaggi con client_trips(), non dalla tabella (client_trip_checks.sql)
check_same_pub "Cliente CON secondo passaggio, dopo il codice" authenticated "$(cl $C aal2)"
check_same_pub "Agenzia SENZA secondo passaggio" authenticated "$(cl $E aal1)"
check_same_pub "Viaggiatore SENZA secondo passaggio" authenticated "$(cl $D aal1)"
check_same_pub "Visitatore non collegato" anon '{"role":"anon"}'
check_same "Server con chiave di servizio" service_role '{"role":"service_role"}'
echo "== Interruttore professionisti ACCESO"
psql -d grnew -qc "update public.security_settings set mfa_required_pro=true"
check_none "Agenzia SENZA secondo passaggio, obbligatorio" authenticated "$(cl $E aal1)"
check_same_pub "Viaggiatore SENZA secondo passaggio (non è un professionista)" authenticated "$(cl $D aal1)"
check_same_pub "Agenzia CON secondo passaggio, dopo il codice" authenticated "$(cl $A aal2)"
psql -d grnew -qc "update public.security_settings set mfa_required_pro=false"
exit $fail
