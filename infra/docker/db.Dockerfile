FROM postgres:17-alpine@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73
COPY infra/bootstrap/db-init.sh /docker-entrypoint-initdb.d/10-charweave.sh
COPY infra/bootstrap/db-ready.sh /usr/local/bin/charweave-db-ready
