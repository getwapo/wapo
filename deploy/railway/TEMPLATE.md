# Creating the Wapo template on Railway

Railway templates are created in the dashboard; nothing here publishes one.
Follow these steps once the GHCR images for a release exist and are public
(see `deploy/unbroker/SUBMIT.md`, Prerequisites 1-2).

## Config as code status

`deploy/railway/railway.json` describes the server when it is built **from this
repository** (Dockerfile builder, `all` start command, `/readyz` healthcheck).
Railway has deprecated Config as Code: new services cannot opt into it, and
existing ones stop reading it on 2027-01-01
([docs](https://docs.railway.com/config-as-code)). Its replacement,
Infrastructure as Code (`.railway/railway.ts`), cannot express template
secrets or public-domain references yet. The template below therefore uses
**Docker image** sources and dashboard settings; keep `railway.json` only for
existing repo-built services.

## 1. Create the template

Workspace settings → **Templates** → **New Template**
([docs](https://docs.railway.com/templates/create)). Add three services with
the exact names below; the variable references depend on them.

### Postgres

**Add New → Database → PostgreSQL**. Keep the name `Postgres`. It exposes
`DATABASE_URL` for the private network.

### server

**Add New → Docker Image** → `ghcr.io/getwapo/wapo-server:<version>` (pin the
release; do not use `latest`). Name it `server`. Settings:

| Setting                 | Value                                     |
| ----------------------- | ----------------------------------------- |
| Custom start command    | `/usr/local/bin/docker-entrypoint.sh all` |
| Healthcheck path        | `/readyz`                                 |
| Public networking       | HTTP, target port `8080`                  |
| Restart policy          | On failure, 10 retries                    |
| Resources (recommended) | 0.5 vCPU, 512 MB                          |

The start command overrides the image `ENTRYPOINT`, so it calls the entrypoint
explicitly: it migrates the database, then runs the API and workers in one process.

Variables (Raw Editor):

<!-- env:server -->

| Variable            | Value                                        | Notes                                                    |
| ------------------- | -------------------------------------------- | -------------------------------------------------------- |
| `DATABASE_URL`      | `${{Postgres.DATABASE_URL}}`                 | Private network                                          |
| `DB_TLS_MODE`       | `off`                                        | Private network is encrypted by Railway; no Postgres TLS |
| `ENCRYPTION_KEY`    | `${{secret(64, "abcdef0123456789")}}`        | 64 hex characters, generated once per deploy             |
| `BOOTSTRAP_API_KEY` | `${{secret(48)}}`                            | Project API key for project `default`                    |
| `ADMIN_EMAIL`       | _(empty, required)_                          | Description: "Email of the first administrator"          |
| `ADMIN_PASSWORD`    | `${{secret(24)}}`                            | Read it from the Variables tab after deploy              |
| `PUBLIC_URL`        | `https://${{RAILWAY_PUBLIC_DOMAIN}}`         | This service's public domain                             |
| `WEB_ORIGIN`        | `https://${{console.RAILWAY_PUBLIC_DOMAIN}}` | Remove when deploying without the console                |
| `PORT`              | `8080`                                       | Matches the public networking target port                |
| `DB_MAX_CONNS`      | `20`                                         |                                                          |
| `DB_MIN_CONNS`      | `2`                                          |                                                          |

<!-- /env:server -->

```env
DATABASE_URL=${{Postgres.DATABASE_URL}}
DB_TLS_MODE=off
ENCRYPTION_KEY=${{secret(64, "abcdef0123456789")}}
BOOTSTRAP_API_KEY=${{secret(48)}}
ADMIN_EMAIL=
ADMIN_PASSWORD=${{secret(24)}}
PUBLIC_URL=https://${{RAILWAY_PUBLIC_DOMAIN}}
WEB_ORIGIN=https://${{console.RAILWAY_PUBLIC_DOMAIN}}
PORT=8080
DB_MAX_CONNS=20
DB_MIN_CONNS=2
```

Mark `ADMIN_EMAIL` as required in the template's variable settings so the
deploy form asks for it.

### console (optional)

**Add New → Docker Image** → `ghcr.io/getwapo/wapo-console:<version>`. Name it
`console`. Public networking HTTP, target port `8080`; healthcheck path `/healthz`;
256 MB is enough.

<!-- env:console -->

| Variable       | Value                                       | Notes         |
| -------------- | ------------------------------------------- | ------------- |
| `WAPO_API_URL` | `https://${{server.RAILWAY_PUBLIC_DOMAIN}}` | The API's URL |
| `PORT`         | `8080`                                      |               |

<!-- /env:console -->

```env
WAPO_API_URL=https://${{server.RAILWAY_PUBLIC_DOMAIN}}
PORT=8080
```

## 2. Publish and test

1. **Create Template**, then deploy it once into a scratch project.
2. Check `https://<server-domain>/readyz`, sign in on the console with
   `ADMIN_EMAIL` and the generated `ADMIN_PASSWORD`, and redeploy `server` to
   confirm data survives. A community report says `RAILWAY_PUBLIC_DOMAIN` can be
   empty on the first template deploy
   ([thread](https://station.railway.com/questions/railway-public-domain-is-always-empty-wh-ae6fd3af));
   if `PUBLIC_URL` is `https://`, the server refuses to start: generate the
   domain under Networking and redeploy.
3. Publish the template and copy its code from the template URL
   (`https://railway.com/deploy/<template-code>`).

## 3. README button

Add this under the README's deploy section, replacing `<template-code>`:

```markdown
[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/<template-code>)
```

## Upgrading

Change both image tags to the new release in each deployed project (service →
Settings → Source) and redeploy `server` first; it migrates on start. Update the
template's tags as well so new deploys get the release.
