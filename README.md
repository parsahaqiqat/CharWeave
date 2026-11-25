# CharWeave

CharWeave is Chartaab’s self-hosted workspace for organizing projects and tracking issues. This first implementation runs locally with Docker Compose and uses Chartaab’s bundled design tokens.

## Run locally

From the repository checkout, with Docker Engine or Docker Desktop and Compose installed:

```sh
docker compose up --build -d --wait
docker compose exec api charweave admin create --username admin --email admin@example.org
```

Enter and confirm a unique password of at least 12 characters at the hidden prompts. Open [CharWeave](http://localhost:8080) and sign in. Create a workspace, then create its first project and issue. Choose **Administration** to create local users. Add those users under **Workspace members**, then grant access from the project’s **Access** dialog.

The Compose gateway binds to loopback. Set `CHARWEAVE_PORT` in `.env` to change the port and keep using `http://localhost:<port>`. The source build downloads its pinned dependencies and base images. CharWeave uses the bundled Chartaab theme.

## Included in this slice

- Host CLI for first administrator enrollment, listing administrators and checking database readiness.
- Local accounts with temporary passwords, opaque sessions, password rotation and sign-out. Account creation, workspace changes and project grants are audited.
- Private workspaces and projects with explicit project-admin, contributor and viewer grants. Workspace membership is required for a project grant. Installation administrators see only projects to which they have been granted access.
- Board and list views over the same issue records. Create and edit issues, move them by dragging or with the issue’s status control, filter or search the project, and load additional issues. Issue creation supports idempotency keys. Version checks reject conflicting edits.
- Persistent PostgreSQL and credentials, separate migration and runtime database roles, a maintenance worker, and a same-origin Caddy gateway. Only the gateway exposes a host port.

This is a loopback development build. The broader specification includes MFA, teams, custom permissions and workflows, attachments, sprint planning, production TLS, and backup and recovery tooling. The current workspace, project, member, account, and audit listings show the first 100 records. Issue lists support cursor pagination. The application license remains undecided.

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
