#!/bin/sh
set -eu
export PGCONNECT_TIMEOUT=3
export PGPASSWORD
PGPASSWORD="$(cat /run/charweave/app-db/password)"
actual="$(psql --no-psqlrc -h 127.0.0.1 -U cw_app -d charweave -tA -c 'SELECT id FROM provisioning.installation')"
test "$actual" = "$(cat /run/charweave/db-root/installation)"
