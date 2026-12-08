# Build context: repository root.
#   docker build -f apps/console/Dockerfile .
FROM oven/bun:1.3.14-alpine AS build
WORKDIR /src
COPY package.json bun.lock bunfig.toml ./
COPY apps/console/package.json apps/console/package.json
COPY apps/server/package.json apps/server/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/sdk/package.json packages/sdk/package.json
COPY packages/tsconfig/package.json packages/tsconfig/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY scripts/copy-docs-assets.mjs scripts/copy-docs-assets.mjs
RUN bun install --frozen-lockfile
COPY packages/sdk packages/sdk
COPY packages/tsconfig packages/tsconfig
COPY packages/ui packages/ui
COPY apps/console apps/console
RUN bun run --filter @nubea-ecomm/wapo-sdk build \
  && bun run --filter @wapo/console build

# The Nitro node-server output is self-contained: no node_modules needed.
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0
WORKDIR /app
COPY --from=build --chown=0:0 /src/apps/console/dist ./dist
COPY --from=build --chown=0:0 /src/apps/console/scripts/start.mjs ./scripts/start.mjs
# Files stay root-owned and read-only for the runtime user; nothing is written
# at runtime, so the container also runs with --read-only (only /tmp writable).
USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT}/healthz" || exit 1
CMD ["node", "--max-old-space-size=128", "scripts/start.mjs"]
