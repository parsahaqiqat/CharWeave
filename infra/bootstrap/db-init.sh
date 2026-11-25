#!/bin/sh
set -eu
CW_MIGRATION_PASSWORD="$(cat /run/charweave/migration/password)"
CW_APP_PASSWORD="$(cat /run/charweave/app-db/password)"
CW_INSTALLATION="$(cat /run/charweave/db-root/installation)"
export CW_MIGRATION_PASSWORD CW_APP_PASSWORD CW_INSTALLATION

psql --no-psqlrc --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" --set ON_ERROR_STOP=1 <<'SQL'
\getenv migration_password CW_MIGRATION_PASSWORD
\getenv app_password CW_APP_PASSWORD
\getenv installation CW_INSTALLATION
BEGIN;
CREATE ROLE cw_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD :'migration_password';
CREATE ROLE cw_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD :'app_password';
REVOKE ALL ON DATABASE charweave FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE charweave TO cw_migrator, cw_app;
CREATE SCHEMA cw AUTHORIZATION cw_migrator;
GRANT USAGE ON SCHEMA cw TO cw_app;
ALTER ROLE cw_migrator IN DATABASE charweave SET search_path TO cw;
ALTER ROLE cw_app IN DATABASE charweave SET search_path TO cw;
CREATE SCHEMA provisioning;
CREATE TABLE provisioning.installation (id text PRIMARY KEY);
INSERT INTO provisioning.installation (id) VALUES (:'installation');
GRANT USAGE ON SCHEMA provisioning TO cw_app;
GRANT SELECT ON provisioning.installation TO cw_app;
COMMIT;
SQL
