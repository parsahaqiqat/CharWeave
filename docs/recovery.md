# Back up and restore CharWeave

Use this procedure to back up an installation during a maintenance window. The archive contains the PostgreSQL volume and the credentials needed to read it, including the MFA encryption key. Write it to a restricted, encrypted location outside the repository and retain the matching CharWeave release. Caddy certificates are separate and can be issued again when the server hostname is configured.

## Back up

Run these commands from the checkout used by the installation. Include its usual Compose project name and profiles. For the HTTPS profile, keep the server environment and add `-f compose.server.yaml` after `-f compose.yaml` in the commands.

```sh
docker compose stop gateway api worker db
```

Choose a new archive path on the encrypted storage. Keep the installation stopped until the archive has finished writing.

```sh
umask 077
set -C
backup=/encrypted-backups/charweave-2026-11-25.tar.gz
docker compose -f compose.yaml -f compose.recovery.yaml run --rm -T --no-deps recovery backup > "$backup" &&
  gzip -t "$backup" &&
  openssl dgst -sha256 < "$backup" > "$backup.sha256"
set +C
```

If any command fails, discard the incomplete archive and investigate before relying on a new backup. Retain the checksum, release commit, and deployment settings with the backup. Restart with the installation's usual `docker compose up -d --wait` command.

## Restore to a separate project

Use a backup you created and trust. Restore with the same CharWeave release and PostgreSQL major version. Use a new Compose project name, so the restore cannot replace the live installation's volumes. Check the archive before transferring it to the new project.

```sh
openssl dgst -sha256 < "$backup" | cmp - "$backup.sha256" &&
  gzip -t "$backup" &&
  docker compose -p charweave-recovered -f compose.yaml -f compose.recovery.yaml \
    run --rm -T --no-deps recovery restore < "$backup"
```

If restore fails, use a new empty Compose project for the next attempt. After a successful restore, start just the database first and clear sessions that were active when the backup was taken.

```sh
docker compose -p charweave-recovered up --build -d --wait db &&
  docker compose -p charweave-recovered exec -T db gosu postgres psql \
    --no-psqlrc --dbname=charweave --set ON_ERROR_STOP=1 \
    --command='TRUNCATE cw.sessions'
```

For the first check, choose a free loopback port and start the recovered project.

```sh
CHARWEAVE_PORT=18091 docker compose -p charweave-recovered up --build -d --wait
```

Open `http://localhost:18091`, sign in with an existing account, and verify workspaces, grants, and issues. Review changes to accounts and permissions since the backup date before making the recovered installation available to users. When switching to the HTTPS profile, supply the server's hostname and environment and run the server startup command from the README with the recovered project's name.
