<p align="center">
  <img src="apps/console/public/favicon-512.png" alt="Wapo logo" width="96" height="96">
</p>

<h1 align="center">Wapo</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@nubea-ecomm/wapo-sdk"><img src="https://img.shields.io/npm/v/%40nubea-ecomm%2Fwapo-sdk?label=Wapo%20SDK&color=171717" alt="Wapo SDK version"></a>
</p>

Open source messaging infrastructure with a public API, customer onboarding and a
multi-tenant management console. A Go + PostgreSQL API with an optional React
console on TanStack Start, in a bun + Turborepo monorepo.

Developer preview. The repository is runnable and tested locally; it is not a
complete hosted messaging-platform replacement or a deployed public cloud service.

## Architecture at a glance

Wapo ships as independent deployables that share no runtime dependency:

| Piece       | Path            | Image / output                | Role                                                              |
| ----------- | --------------- | ----------------------------- | ----------------------------------------------------------------- |
| **API**     | `apps/server`   | `ghcr.io/getwapo/wapo-server` | Go API, Meta callback and background workers. Usable headless.    |
| **Console** | `apps/console`  | `ghcr.io/getwapo/wapo-console` | Optional management UI. Reads the API address (`WAPO_API_URL`) at runtime. |
| **Landing** | `apps/web`      | Static site                   | Public marketing and legal pages (Astro).                         |

PostgreSQL is the source of truth. The server binary runs as `wapo` (API),
`wapo worker` (webhook, email, template and health workers), `wapo all` (both in one
process) or `wapo migrate`. See [Architecture](docs/architecture.md).

## Features

- **WhatsApp** through Meta's Cloud API: dedicated numbers and Business App
  Coexistence, hosted onboarding links, sends, templates, media, interactive
  messages and an editable WhatsApp Business profile.
- **Conversations**: persistent history, contact identity per channel, assignment
  labels, close/reopen, quoted replies, reactions and per-user unread state.
- **Contacts**: typed contacts, custom properties, provider-synchronized marketing
  preferences, pre-send suppression and permanent local erasure.
- **APIs**: native `/v1`, operator `/admin/v1`, compatibility `/platform/v1` and
  `/meta/whatsapp`, with project isolation, request IDs and idempotency journals.
- **Delivery**: durable signed webhook outbox with retries, failed-delivery inspection
  and manual retry; project email alerts and summaries through SMTP or Amazon SES.
- **Accounts**: Authboss-backed signup, email verification, password recovery and
  self-service projects with scoped team roles (admin, member, viewer, billing).
- **Console**: eleven screens (overview, tenants, users, customers, contacts, chats,
  channels, API keys, webhooks, activity and configuration) in Spanish, Portuguese
  and English. See [Console](docs/console.md).
- **Security**: AES-256-GCM encrypted provider credentials, 256-bit bearer secrets
  stored as SHA-256 hashes, bcrypt passwords and hybrid post-quantum TLS on
  outbound connections. See [Operations](docs/operations.md#transport-security).
- **Developer tools**: a TypeScript SDK, an OpenAPI reference served at `/docs` and
  an optional project-scoped upstream bridge.

WhatsApp is the only enabled channel. A webchat connector exists only for connector
tests; a public visitor widget, AI workflows, campaigns and team-level routing are
future work.

## Start locally

Requirements: Docker Compose, Bun 1.3.14+ and Node.js 22.12+ (repository scripts).
Go 1.26 is optional when using the container commands.

```bash
cp .env.example .env
make secrets
# Copy the generated bootstrap/encryption values into .env.
# Generate a password and set it as ADMIN_PASSWORD (12–72 bytes):
openssl rand -base64 24
# ADMIN_EMAIL defaults to admin@wapo.local. ADMIN_API_KEY is optional technical access.
bun install
make up        # PostgreSQL, migrations, API and worker
bun run dev    # console dev server
```

- Console: http://localhost:5173
- API: http://localhost:8080
- API reference: http://localhost:8080/docs
- OpenAPI: http://localhost:8080/openapi.json
- Readiness: http://localhost:8080/readyz

Sign in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Select a project to manage its
customers, channels, conversations, API keys, webhooks and events. To run the
production console image instead of the dev server, use
`docker compose --profile dashboard up --build -d` (same port 5173).

No credentials are committed; the local `.env` is ignored by Git.

## Deploy

The API deploys on its own; the console is an optional add-on pointed at it with
`WAPO_API_URL`. Ready-to-use recipes live in [`deploy/`](deploy):

- **Fly.io**: `deploy/fly/deploy.sh` (try `--dry-run` first).
- **Unbroker Cloud**: one-click template in `deploy/unbroker/wapo`.
- **Railway**: template definition in `deploy/railway/TEMPLATE.md`.
- **VPS (Docker Compose + Caddy)**: `deploy/compose/install.sh`.

[Deployment](docs/deployment.md) covers images, environment variables and each
platform. Coding agents (Claude Code, Codex and similar) can follow
[`skills/deploy-wapo`](skills/deploy-wapo/SKILL.md). A production deployment needs
HTTPS at the edge, backups, an edge rate limiter and Meta approvals; see
[Operations](docs/operations.md).

## Public API

```bash
export WAPO_URL=http://localhost:8080
export WAPO_API_KEY='<your-project-key>'
curl "$WAPO_URL/v1/customers" \
  -H "X-API-Key: $WAPO_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Example store","external_customer_id":"store-123"}'
```

Project API keys are created in the console's API keys screen. The native API is
independent of channel providers. An operator can scope native requests with
`ADMIN_API_KEY` plus `X-Tenant-ID`; never put the operator key in an application
integration or a browser build.

### SDK

```bash
npm install @nubea-ecomm/wapo-sdk   # or pnpm, yarn or bun
```

```ts
import { WapoClient } from '@nubea-ecomm/wapo-sdk'

const wapo = new WapoClient({
  baseUrl: 'https://api.example.com',
  apiKey: process.env.WAPO_API_KEY!,
})
```

Requires Node.js 18+ or a modern browser with `fetch` and `AbortSignal.timeout`.
See the [SDK guide](packages/sdk/README.md). Never expose a project or operator API
key in browser code.

### Compatibility and Meta setup

- [Compatibility status](docs/api-compatibility.md): the
  [operation inventory](docs/api-compatibility.json) tracks all 195 operations of the
  reference API; full parity is not implemented.
- [Upstream compatibility](docs/upstream-compatibility.md): the optional bridge,
  which serves operations through an existing upstream account without migrating
  its resources.
- [Meta activation checklist](docs/meta-activation.md): Tech Provider enrollment,
  App Review and real-account validation.
- [WhatsApp onboarding](docs/whatsapp-onboarding.md): own Meta app requirements and
  Coexistence. Carrier provisioning and shared Meta billing are unsupported.

## Repository

```text
apps/server/          Go API, workers, migrations and backend tests
apps/console/         Management console (TanStack Start on a Nitro Node server)
apps/web/             Public landing and legal pages (Astro, static)
packages/ui/          @wapo/ui: shared shadcn/Radix primitives, theme and styles
packages/tsconfig/    @wapo/tsconfig: shared TypeScript presets
packages/sdk/         TypeScript SDK (published to npm)
packages/openapi/     Public API contract
deploy/               Fly.io, Unbroker, Railway and Compose (VPS) recipes
skills/deploy-wapo/   Deploy runbook for coding agents
scripts/              Contract, deploy-env and specification validation
tests/                Browser end-to-end and load tests
docs/                 Guides listed below
```

## Development

```bash
bun run check            # Biome (Ultracite) + oxlint; `bun run fix` applies safe fixes
bun run typecheck
bun run build
bun run test
make lint-go             # Go formatting and whitespace checks
make test-go             # Go unit tests
make test-integration    # Requires the local Compose PostgreSQL service
bun run test:contract    # Requires the built wapo-api image and local PostgreSQL
bun run test:e2e         # Requires the running API and a local .env
```

[Contributing](CONTRIBUTING.md) covers conventions, end-to-end and load test
setup, and migrations. [Tooling](docs/tooling.md) describes the lint and format
setup; [Releases](docs/releases.md) describes versioning and publishing.

## Documentation

| Guide                                                         | Covers                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------- |
| [Architecture](docs/architecture.md)                          | Components, storage, delivery guarantees, process modes |
| [Operations](docs/operations.md)                              | Transport security, backups, key rotation, releases     |
| [Deployment](docs/deployment.md)                              | Images, environment and platform recipes                |
| [Console](docs/console.md)                                    | Sessions, roles, setup links, monitoring, interface     |
| [Account management](docs/authentication.md)                  | Signup, verification, recovery and team roles           |
| [Email notifications](docs/email-notifications.md)            | SMTP, invitations, alerts and summaries                 |
| [WhatsApp onboarding](docs/whatsapp-onboarding.md)            | Hosted links, Coexistence and dedicated numbers         |
| [Meta activation](docs/meta-activation.md)                    | Meta app, Tech Provider and App Review                  |
| [WhatsApp Business profile](docs/whatsapp-business-profile.md) | Profile fields and API                                 |
| [Contacts and consent](docs/contacts-and-consent.md)          | Contact model, preferences and erasure                  |
| [Connection health](docs/connection-health.md)                | Diagnostics and messaging-health signals                |
| [Template lifecycle](docs/template-lifecycle.md)              | Template status and quality events                      |
| [API compatibility](docs/api-compatibility.md)                | Implemented and pending reference operations            |
| [Upstream compatibility](docs/upstream-compatibility.md)      | The optional upstream bridge                            |
| [Tooling](docs/tooling.md)                                    | Biome, Ultracite and oxlint                             |
| [Releases](docs/releases.md)                                  | Release Please, npm and image publishing                |

## License

Apache-2.0. External providers retain their own fees and requirements.
