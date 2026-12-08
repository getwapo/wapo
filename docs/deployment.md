# Deployment

Wapo is three pieces: the **server** image (`ghcr.io/getwapo/wapo-server`: API,
Meta callback and background workers), the optional **console** image
(`ghcr.io/getwapo/wapo-console`) and **PostgreSQL**, which holds all state.
Recipes for four platforms live in [`deploy/`](../deploy):

| Platform       | Recipe                                            | Database                     | What you run                        |
| -------------- | ------------------------------------------------- | ---------------------------- | ----------------------------------- |
| Fly.io         | [`deploy/fly/deploy.sh`](../deploy/fly)           | Fly Managed Postgres or any  | One script                          |
| Unbroker Cloud | [`deploy/unbroker/wapo`](../deploy/unbroker/wapo) | Managed preset (Postgres 16) | Deploy form in the template gallery |
| Railway        | [`deploy/railway/TEMPLATE.md`](../deploy/railway) | Railway Postgres             | Deploy button                       |
| VPS (Compose)  | [`deploy/compose/install.sh`](../deploy/compose)  | Bundled Postgres 17          | One script                          |

Agents (Claude Code, Codex and similar) can drive these recipes with the
[`deploy-wapo` skill](../skills/deploy-wapo/SKILL.md).

## How the images behave

- Both run as uid 10001 and tolerate a read-only root filesystem (only `/tmp`
  is written).
- The server entrypoint runs `wapo migrate` before `wapo` (API only), `wapo worker`
  and `wapo all` (API and workers in one process, used by the single-service
  recipes). Migrations are transactional and serialized with an advisory lock,
  so replicas can start together.
- The server listens on `HTTP_ADDR`, else `:$PORT`, else `:8080`. `GET /readyz`
  returns 200 once PostgreSQL answers; `GET /healthz` is process liveness only.
- The console listens on `PORT` (default 8080), serves `GET /healthz` and reads
  the API address from `WAPO_API_URL` at runtime, so one image works everywhere.
- Images are published for `linux/amd64` and `linux/arm64` by
  [`publish-images.yml`](../.github/workflows/publish-images.yml) on each
  `wapo-v<version>` release, tagged `<version>`, `<major>.<minor>`, `<major>` and
  `latest`, with SBOM and provenance attestations
  (`gh attestation verify oci://ghcr.io/getwapo/wapo-server:<version> --owner getwapo`).
  Pin a version in production.

## Variables

[`deploy/env.schema.json`](../deploy/env.schema.json) is the single list of
deployment variables (service, required, default, secret, generator).
`node scripts/check-deploy-env.mjs` fails when a recipe or `.env.example` uses a
variable the schema does not know, puts it on the wrong service, or misses a
required one. Every recipe sets at least:

| Variable                         | Value                                                                    |
| -------------------------------- | ------------------------------------------------------------------------ |
| `DATABASE_URL`                   | Platform database URL                                                    |
| `ENCRYPTION_KEY`                 | Generated once (64 hex, or an alphanumeric passphrase of 43+ characters) |
| `PUBLIC_URL`                     | The API's public `https://` URL                                          |
| `WEB_ORIGIN`                     | The console's origin (CORS and email links)                              |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | First administrator (password 12-72 bytes)                               |
| `BOOTSTRAP_API_KEY`              | Generated project API key for project `default`                          |
| `DB_TLS_MODE`                    | `off` on private networks, `require` for databases over the internet     |
| `WAPO_API_URL` (console)         | Same value as `PUBLIC_URL`                                               |

Add `META_*` (WhatsApp) and `SMTP_*` (invitations, verification,
notifications) after the first deploy; see the schema for every option.

## Secrets

- The scripts generate secrets locally with `openssl rand` and send them to the
  platform's secret store (`fly secrets import` reads stdin, so values never
  appear in process arguments) or to `deploy/compose/.env` (mode 600,
  git-ignored). Platform templates generate them server side
  (`${{secret(64)}}` on Unbroker, `${{secret(64, "abcdef0123456789")}}` on Railway).
- Re-running a recipe never replaces an existing secret.
- **`ENCRYPTION_KEY` cannot be changed by editing it**: stored Meta tokens,
  PINs and webhook secrets become unreadable. Copy it to a password manager on
  day one and keep it with your database backups. Rotate only with
  `rotate-encryption-key` ([operations](operations.md#credential-encryption-key-rotation)).
- `ADMIN_PASSWORD` only seeds the first account. Change the password from the
  console afterwards.

## Fly.io

```bash
deploy/fly/deploy.sh --app my-wapo --org my-org --admin-email me@example.com --version <version> --dry-run
deploy/fly/deploy.sh --app my-wapo --org my-org --admin-email me@example.com --version <version>
```

The script checks `fly` and your login, creates `my-wapo` (server) and
`my-wapo-console` if missing, creates a Fly Managed Postgres cluster
`my-wapo-db` (PostgreSQL 17, `--mpg-plan`, default Basic) and attaches it as
`DATABASE_URL`, stages the secrets, deploys the published images, and polls
`/readyz` and the console's `/healthz`. Generated secrets are printed once at
the end.

[`fly.toml`](../deploy/fly/fly.toml) runs two process groups from one image:
`app` (API, `shared-cpu-1x`/512 MB, always on, `/readyz` check) and `worker`
(`shared-cpu-1x`/256 MB, no public service, never auto-stopped).
[`fly.console.toml`](../deploy/fly/fly.console.toml) runs the console with
auto-stop. Options:

- `--database-url URL`: use Neon, Supabase, RDS or another external database
  instead of Managed Postgres. Include `sslmode=verify-full`; the script sets
  `DB_TLS_MODE=require`.
- `--from-source`: build both images from the checkout on Fly's remote builder.
- `--no-console`, `--region`, `--mpg-cluster ID`, `--public-url`, `--web-origin`.

Custom domain: `fly certs add api.example.com -a my-wapo`, then re-run with
`--public-url https://api.example.com` (and `--web-origin` for the console).

## Unbroker Cloud

Deploy **Wapo** from the template gallery (once published; see
[`deploy/unbroker/SUBMIT.md`](../deploy/unbroker/SUBMIT.md)). The form asks
for `ADMIN_EMAIL` and `ADMIN_PASSWORD`; everything else is wired by the
template: a `postgres` preset with database `wapo`, the server running `all`
(512 MiB, 0.5 CPU) and the console (384 MiB). The preset is plaintext on the
private network, so the template sets `DB_TLS_MODE=off`. The preset runs
PostgreSQL 16 while Wapo is developed on 17; Wapo does not depend on 17-only
features.

## Railway

Use the **Deploy on Railway** button in the README (once published; see
[`deploy/railway/TEMPLATE.md`](../deploy/railway/TEMPLATE.md)). It creates
Postgres, `server` (start command `/usr/local/bin/docker-entrypoint.sh all`,
healthcheck `/readyz`) and `console`, generates the secrets and asks for
`ADMIN_EMAIL`. The admin password is generated: read `ADMIN_PASSWORD` from the
server's Variables tab.

## VPS with Docker Compose

On a host with Docker, ports 80/443 open and DNS for both hostnames pointing at it:

```bash
git clone https://github.com/getwapo/wapo && cd wapo/deploy/compose
./install.sh --api-domain api.example.com --console-domain console.example.com \
  --admin-email me@example.com --version <version>
```

`install.sh` creates `.env` from `.env.example`, generates
`POSTGRES_PASSWORD`, `ENCRYPTION_KEY`, `BOOTSTRAP_API_KEY` and `ADMIN_PASSWORD`
when empty, pulls the images and starts
[`compose.prod.yaml`](../deploy/compose/compose.prod.yaml): PostgreSQL 17 with a
volume, the server running `all`, the console, and Caddy with automatic HTTPS
for both hostnames. Only Caddy publishes ports. Use `--dry-run` to see the plan
or `--no-start` to only prepare `.env`.

## After deploying

1. **Health**: `curl -fsS https://<api>/readyz` returns `{"status":"ready"}`.
2. **First login**: open the console and sign in with `ADMIN_EMAIL` and
   `ADMIN_PASSWORD`. Create projects, users and API keys from there.
3. **Meta (WhatsApp)**: set `META_APP_ID`, `META_APP_SECRET`,
   `META_VERIFY_TOKEN` and `META_EMBEDDED_SIGNUP_CONFIG_ID` on the server, then
   use **`<PUBLIC_URL>/hooks/meta`** as the Meta app's webhook callback URL
   with the same verify token. Console → Configuration → WhatsApp shows the
   exact URL and which values are present. See [Meta activation](meta-activation.md).
   (`/meta/whatsapp/...` is the compatibility API, not the webhook.)
4. **Email**: set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`
   and `SMTP_FROM_ADDRESS` to enable invitations, verification and
   notifications ([email notifications](email-notifications.md)).
5. **Post-quantum TLS**: with OpenSSL 3.5+,

   ```bash
   openssl s_client -connect <api-host>:443 -groups X25519MLKEM768 </dev/null 2>&1 | grep -i "negotiated\|group"
   ```

   A handshake that succeeds reports `X25519MLKEM768`. Caddy 2.10+ and Cloudflare negotiate it; platform edges (Fly.io, Railway,
   Unbroker) decide for themselves, so run this check rather than assuming. See [transport security](operations.md#transport-security).

6. **Backups**: schedule `pg_dump` backups (or the platform's snapshots) and
   store `ENCRYPTION_KEY` with them ([operations](operations.md#backup-and-restore)).

## Upgrading

Releases are forward-only migrations applied automatically on start.

- **Fly.io**: `deploy/fly/deploy.sh --app my-wapo --version <new>` (secrets are kept).
- **Unbroker / Railway**: change the image tag of both services to `<new>` and
  redeploy the server first.
- **Compose**: `./install.sh --version <new>` (keeps `.env`, pulls and recreates).

Read the release notes before skipping several versions, and take a backup first.

## Rollback

Roll back the application image, not the database:

- **Fly.io**: `fly releases -a my-wapo`, then
  `fly deploy -c deploy/fly/fly.toml -a my-wapo --image ghcr.io/getwapo/wapo-server:<previous>`.
- **Unbroker / Railway**: set the previous image tag (Railway can also redeploy a
  previous deployment from its history).
- **Compose**: `./install.sh --version <previous>`.

A previous image keeps working against a newer schema only when the release
notes say the migration is backward compatible. Restore PostgreSQL from a backup
only for disaster recovery ([operations](operations.md#release-and-rollback)).
