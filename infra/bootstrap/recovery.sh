#!/bin/sh
set -eu

fail() {
  printf '%s\n' "$1" >&2
  exit 1
}

action="${1:-}"
set -- db_data db_root_secret migration_secret app_db_secret app_security
cd /volumes

check_installation() {
  [ -s db_data/PG_VERSION ] || fail "The PostgreSQL data volume is missing or uninitialized."
  [ ! -e db_data/postmaster.pid ] || fail "Stop PostgreSQL cleanly before backing up or restoring these volumes."
  for file in db_root_secret/password db_root_secret/installation migration_secret/password app_db_secret/password app_security/mfa.key; do
    [ -s "$file" ] || fail "A required credential file is missing."
  done
}

case "$action" in
  backup)
    check_installation
    exec tar --numeric-owner -czf - "$@"
    ;;
  restore)
    for volume do
      [ -z "$(find "$volume" -mindepth 1 -print -quit)" ] ||
        fail "Restore requires a new Compose project with empty volumes."
    done
    tar --numeric-owner --same-owner --same-permissions --keep-old-files -xzf - "$@"
    check_installation
    printf '%s\n' "CharWeave volumes restored. Start the matching release and verify readiness." >&2
    ;;
  *)
    fail "Choose backup or restore."
    ;;
esac
