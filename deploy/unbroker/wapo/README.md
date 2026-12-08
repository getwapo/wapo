# Wapo

Open-source messaging infrastructure: a public REST API for WhatsApp (Meta Cloud
API), durable signed webhooks, hosted customer onboarding with Embedded Signup,
and a multi-tenant management console. Go and PostgreSQL.

## What gets deployed

| Service          | Image                          | Notes                                                                                       |
| ---------------- | ------------------------------ | ------------------------------------------------------------------------------------------- |
| **Wapo API**     | `ghcr.io/getwapo/wapo-server`  | Public. API, Meta callback and background workers in one container. Migrates on every start |
| **Wapo Console** | `ghcr.io/getwapo/wapo-console` | Public. Management console, talks to the API URL                                            |
| **db**           | PostgreSQL 16                  | Internal. The only state Wapo keeps                                                         |

`ENCRYPTION_KEY` and a bootstrap project API key are generated for you.
**Never change `ENCRYPTION_KEY`**: it encrypts Meta access tokens, PINs and
webhook secrets, and a new value makes them unreadable. Copy it from the API
service's variables into your password manager right after deploy, because a
database backup is useless without it.

## After deploy

1. Open the **Wapo Console** URL and sign in with `ADMIN_EMAIL` and
   `ADMIN_PASSWORD`. The administrator is created once; change the password
   later from the console, not from the variable.
2. Check the API: `https://<api-url>/readyz` returns `{"status":"ready"}`, and the API reference is at `https://<api-url>/docs`.
3. Create a project and an API key in the console, or use the generated
   `BOOTSTRAP_API_KEY` (project `default`).
4. To connect WhatsApp, add `META_APP_ID`, `META_APP_SECRET`,
   `META_VERIFY_TOKEN` and `META_EMBEDDED_SIGNUP_CONFIG_ID` to the API service,
   then set the Meta app's callback URL to `https://<api-url>/hooks/meta`. The
   console's Configuration → WhatsApp page lists every value and where to find it.
5. For invitations, email verification and notifications, add `SMTP_HOST`,
   `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` and `SMTP_FROM_ADDRESS`
   (Amazon SES SMTP works).

## Custom domains

When you move the API or console to your own domain, update `PUBLIC_URL` on the
API to the new API URL, `WEB_ORIGIN` on the API to the new console URL, and
`WAPO_API_URL` on the console, then redeploy both. Update the Meta callback URL too.

## Caveats

- **PostgreSQL 16.** The managed preset runs PostgreSQL 16; Wapo is developed
  and tested on 17. Wapo uses no 17-only features, but moving to another host
  later means a `pg_dump`/`pg_restore`, not a file copy.
- **Single container.** The API and workers share one 512 MiB container. For
  heavy traffic, run a second service from the same image with start command
  `exec /usr/local/bin/docker-entrypoint.sh worker` and change the API's start
  command to `exec /usr/local/bin/docker-entrypoint.sh`.
- **Rate limiting.** Put an edge rate limiter in front of the API for public
  high-volume traffic; the built-in limiter only covers console sign-in by default.
- **Backups.** Schedule `pg_dump` backups of `db` and keep `ENCRYPTION_KEY` with them.
