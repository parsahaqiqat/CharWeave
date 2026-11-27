FROM node:24-bookworm-slim@sha256:dc26ae92c9fb15cf6b1d63e20f0944b2efe0f115b20e00be48fb23fceb061c54 AS base
FROM base AS dependencies
WORKDIR /app
RUN npm install --global pnpm@11.25.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/db/package.json ./packages/db/

FROM dependencies AS build
RUN pnpm install --frozen-lockfile
COPY tsconfig*.json ./
COPY apps ./apps
COPY packages ./packages
RUN pnpm build

FROM dependencies AS production
RUN pnpm --filter @charweave/api... install --prod --frozen-lockfile

FROM base AS app
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production /app /app
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/packages/contracts/dist ./packages/contracts/dist
COPY --from=build /app/packages/db/dist ./packages/db/dist
COPY --from=build /app/packages/db/migrations ./packages/db/migrations
COPY --chmod=755 infra/docker/charweave /usr/local/bin/charweave
COPY LICENSE NOTICE /usr/share/doc/charweave/
USER 10001:10001
CMD ["node", "apps/api/dist/main.js"]

FROM caddy:2.10-alpine@sha256:4c6e91c6ed0e2fa03efd5b44747b625fec79bc9cd06ac5235a779726618e530d AS gateway
RUN setcap -r /usr/bin/caddy && install -d -m 0700 -o 10001 -g 10001 /data/caddy
COPY --from=build /app/apps/web/dist /srv/web
COPY LICENSE NOTICE packages/ui/tokens/OFL-*.txt /srv/web/licenses/
COPY infra/caddy/Caddyfile infra/caddy/Caddyfile.server infra/caddy/routes.caddy /etc/caddy/
USER 10001:10001
