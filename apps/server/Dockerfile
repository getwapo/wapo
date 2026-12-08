FROM oven/bun:1.3.14-alpine AS docs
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
FROM golang:1.26-alpine AS build
WORKDIR /src
COPY apps/server/go.mod apps/server/go.sum ./
RUN go mod download
COPY apps/server/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /wapo ./cmd/wapo
FROM alpine:3.23
RUN apk add --no-cache ca-certificates ffmpeg && adduser -D -u 10001 wapo
WORKDIR /app/apps/server
COPY --from=build /wapo /usr/local/bin/wapo
COPY apps/server/migrations ./migrations
COPY packages/openapi /app/packages/openapi
COPY --from=docs /src/packages/docs/vendor /app/packages/docs/vendor
COPY --chmod=755 apps/server/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
USER wapo
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
