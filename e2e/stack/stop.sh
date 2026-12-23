#!/bin/bash
# Spegne solo i programmi accesi da start.sh (dai loro numeri di processo, svuotati dopo averli usati).
cd "$(dirname "$0")/../.."
source e2e/stack/env.sh
for p in site gateway postgrest; do
  if [ -s "$E2E_DIR/$p.pid" ]; then kill "$(cat "$E2E_DIR/$p.pid")" 2>/dev/null; : >"$E2E_DIR/$p.pid"; fi
done
if [ -f "$E2E_DIR/pg/postmaster.pid" ]; then kill -INT "$(head -1 "$E2E_DIR/pg/postmaster.pid")" 2>/dev/null; sleep 1; fi
exit 0
