FROM oven/bun:1.3.14-alpine AS build
WORKDIR /src
COPY package.json bun.lock bunfig.toml ./
COPY apps/console/package.json apps/console/package.json
COPY apps/server/package.json apps/server/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/sdk/package.json packages/sdk/package.json
COPY scripts/copy-docs-assets.mjs scripts/copy-docs-assets.mjs
RUN bun install --frozen-lockfile
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL
COPY apps/console apps/console
COPY packages/sdk packages/sdk
RUN bun run --filter @nubea-ecomm/wapo-sdk build && bun run --filter @wapo/console build
FROM nginxinc/nginx-unprivileged:1.28-alpine
COPY apps/console/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/apps/console/dist /usr/share/nginx/html
EXPOSE 8080
