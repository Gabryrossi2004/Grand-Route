#!/bin/bash
# Confronta ciò che vede ogni utente prima (grold, migrazioni fino alla 0094) e dopo (grnew, tutte):
# le regole riscritte dalla 0095 (itinerari più veloci) non devono cambiare chi vede cosa.
: "${PGHOST:=localhost}" "${PGUSER:=postgres}"; export PGHOST PGUSER
A=aaaaaaaa-0000-0000-0000-000000000001; C=cccccccc-0000-0000-0000-000000000001; D=dddddddd-0000-0000-0000-000000000001; E=eeeeeeee-0000-0000-0000-000000000001
fail=0
q(){ psql -d $1 -At -c "select tbl||' '||n from ttest.visible('$2','$3')"; }
cl(){ echo "{\"sub\":\"$1\",\"role\":\"authenticated\",\"aal\":\"$2\"}"; }
check_same(){ # desc role claims
  if diff <(q grold "$2" "$3") <(q grnew "$2" "$3") >/tmp/d.txt; then echo "PASS  $1: tutto come prima ($(q grnew "$2" "$3" | awk '$2!="0"&&$2!="ERR"' | wc -l) tabelle con dati visibili)"; else echo "FAIL  $1"; cat /tmp/d.txt; fail=1; fi; }
check_same "Agenzia (amministratore)" authenticated "$(cl $A aal2)"
check_same "Agenzia senza secondo passaggio" authenticated "$(cl $E aal1)"
check_same "Cliente con il suo viaggio" authenticated "$(cl $C aal2)"
check_same "Viaggiatore" authenticated "$(cl $D aal1)"
check_same "Visitatore non collegato" anon '{"role":"anon"}'
check_same "Server con chiave di servizio" service_role '{"role":"service_role"}'
exit $fail
