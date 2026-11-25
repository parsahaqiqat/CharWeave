# CharWeave

CharWeave is Chartaab’s self-hosted workspace for organizing projects and tracking issues. This implementation runs with Docker Compose, supports an HTTPS server profile, and uses Chartaab’s bundled design tokens.

## Run locally

From the repository checkout, with Docker Engine or Docker Desktop and Compose installed:

```sh
docker compose up --build -d --wait
docker compose exec api charweave admin create --username admin --email admin@example.org
```

Enter and confirm a unique password of at least 12 characters at the hidden prompts. Open [CharWeave](http://localhost:8080) and sign in. Create a workspace, then create its first project and issue. Choose **Administration** to create local users. Add those users under **Workspace members**, then grant access from the project’s **Access** dialog.

The Compose gateway binds to loopback. Set `CHARWEAVE_PORT` in `.env` to change the port and keep using `http://localhost:<port>`. The source build downloads its pinned dependencies and base images. CharWeave uses the bundled Chartaab theme.

The `db` service runs PostgreSQL inside Compose and stores its data in the `db_data` volume. The `gateway` service serves the built frontend and forwards API requests. Run `docker compose ps -a` to check their health. If port 8080 is already in use, copy `.env.example` to `.env`, change `CHARWEAVE_PORT` to a free port, and run `docker compose up --build -d --wait` again. Open the matching localhost address. For access from another computer, use the HTTPS server profile below.

## Run on a server

Use Docker Compose 2.24.4 or later. Point your hostname at the server and allow inbound TCP ports 80 and 443 for Caddy’s public certificate validation and HTTPS traffic. Only the gateway publishes host ports.

```sh
export CHARWEAVE_DOMAIN=work.example.org
docker compose -f compose.yaml -f compose.server.yaml up --build -d --wait
docker compose -f compose.yaml -f compose.server.yaml exec api charweave admin create --username admin --email admin@example.org
```

Open the HTTPS address in your browser. It must present a trusted certificate for your hostname. Sign in and enroll a time-based authenticator before opening the administration screens. Save the one-time recovery codes offline. The certificate and MFA encryption key persist in named volumes.

To recover the installation administrator from a trusted server terminal, run the following command. It replaces the password, clears the authenticator and recovery codes, and revokes existing sessions. The HTTPS profile requires enrollment again.

```sh
docker compose -f compose.yaml -f compose.server.yaml exec api charweave admin recover --username admin --reason "Lost administrator authenticator" --confirm
```

When upgrading the earlier build, keep the existing Compose project and its volumes. Stop the old gateway, API and worker before starting the upgraded services, using the same Compose files, hostname and port configuration for that installation. The migration preserves existing accounts, workspaces, projects and issues and marks existing accounts active. Server startup will stop if the MFA key differs from the one already associated with the database.

Before an upgrade, make a [backup of the database and its credentials](docs/recovery.md). The recovery guide explains how to restore to a separate Compose project and verify the recovered installation.

## Manage users and access

1. Go to **Administration → Accounts → New account**. Set a temporary password and choose whether to allow sign-in immediately. Accounts created without that option wait for activation.
2. To activate or edit an account, select its name. The access panel shows the grants you can administer. Add the user under **Workspace members**, then choose a project role in that project’s **Access** dialog.
3. Active users must change their temporary password before accessing work. A viewer can read their assigned projects. A contributor can work on issues, and a project administrator can manage the project’s grants.
4. Deactivation blocks sign-in and revokes every session while retaining grant assignments and history. Reactivation requires a new sign-in and restores only the grants still assigned. Assign another active project administrator before deactivating a sole project administrator.
5. Account actions include resetting a temporary password, revoking sessions, resetting a regular user’s authenticator, and archiving an inactive account. Review changes and reasons in the audit log.

## Included in this slice

- Host CLI for first administrator enrollment, listing administrators and checking database readiness.
- Local account creation, editing, activation, deactivation, reactivation, password and MFA resets, session revocation, and archive. Account changes, workspace membership changes and project grants are audited.
- Time-based authentication and single-use recovery codes, required for installation administrators on the HTTPS server profile.
- Private workspaces and projects with explicit project-admin, contributor and viewer grants. Workspace membership is required for a project grant. Installation administrators see only projects to which they have been granted access.
- Board and list views over the same issue records. Project administrators can add and rename workflow columns such as Planning or Complete, while assigning each column a to-do, in-progress, or done category. Contributors can create and move issues through project columns; viewers can read them. Create and edit issues, move them by dragging or with the issue’s status control, filter or search the project, and load additional issues. Issue creation supports idempotency keys. Version checks reject conflicting edits.
- Persistent PostgreSQL and credentials, separate migration and runtime database roles, a maintenance worker, and a same-origin Caddy gateway. Only the gateway exposes a host port.

For release scope, see the [implementation status](docs/implementation-status.md). Account search returns up to 100 matches, and issue lists support cursor pagination. The application license remains undecided.

## Development checks

Use Node.js 24 and pnpm 11.25.0 for source checks.

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm design:validate
pnpm build
```

Run the integration and browser checks against a disposable stack.

```sh
export CHARWEAVE_PORT=18089
export CW_TEST_ORIGIN=http://localhost:18089
export CW_TEST_COMPOSE_PROJECT=charweave-test
export CW_TEST_ADMIN_PASSWORD="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("base64url"))')"
docker compose -p "$CW_TEST_COMPOSE_PROJECT" up --build -d --wait
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:integration
docker compose -p "$CW_TEST_COMPOSE_PROJECT" down --volumes
unset CW_TEST_ADMIN_PASSWORD
```

Set `CW_TEST_BROWSER_CHANNEL=chrome` to use an installed Google Chrome. The cleanup command applies to the disposable project above and deletes its test data.

## Repository guide

| Location                                 | Responsibility                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| [apps/api](apps/api)                     | NestJS/Fastify API, account and project policy, host CLI, maintenance worker |
| [apps/web](apps/web)                     | React, TanStack Router and Query, Chartaab-themed browser UI                 |
| [packages/contracts](packages/contracts) | Shared request validation and response types                                 |
| [packages/db](packages/db)               | PostgreSQL access and checksummed SQL migrations                             |
| [packages/ui/tokens](packages/ui/tokens) | Versioned Chartaab CSS snapshot, font files and font licenses                |
| [infra](infra)                           | Credential bootstrap, container builds and Caddy configuration               |
| [tests](tests)                           | Shared schema, API integration, browser and design checks                    |

`docker compose down` preserves PostgreSQL data and credentials. Check startup with `docker compose ps -a` and `docker compose logs bootstrap db migrate api worker gateway`. If a persistent database and its credential volumes disagree, startup fails. Preserve the volumes for diagnosis and recovery.

See the [product architecture and implementation specification](CharWeave_Product_Architecture_and_Implementation.md) for the complete milestone plan.
