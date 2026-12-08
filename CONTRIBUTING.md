# Contributing

Use English for identifiers, comments, API errors and all documentation.
User-facing console copy is translated into Spanish, Portuguese and English in
`apps/console/src/app/i18n.ts` and `apps/console/src/app/locales/`; add every new
string in all three. Keep API changes, OpenAPI and operational docs in the same
change.

Use Conventional Commits: `fix:` for patches, `feat:` for minor releases and a `!`
or `BREAKING CHANGE:` footer for major releases. Release Please versions the SDK and
the `wapo` server/console component; do not bump versions by hand. See
[Releases](docs/releases.md).

Keep modules focused: one screen/component, endpoint concern or protocol adapter
per file. Prefer files under roughly 200 lines; split by responsibility rather
than introducing generic utility folders. Do not spread a single rule into many
files merely to hit a line count. Add connectors behind `channel.Connector` and
keep provider payloads outside the core conversation model.

Run `bun run fix`, `bun run check`, `bun run typecheck`, `bun run build`, `bun run test`,
`make test-integration` and the relevant contract/browser checks. Use `make fmt-go`
for Go formatting and `go vet ./...` for Go diagnostics. CI repeats these checks.
[docs/tooling.md](docs/tooling.md) describes the Biome and oxlint setup.

Tests should cover behavior: tenant isolation, secret handling, idempotency,
provider failure boundaries, schema compatibility and critical user actions. Avoid
tests that merely duplicate implementation. Never call a real messaging provider
from an automated test; use fake Meta/upstream endpoints.

Do not commit `.env`, API keys, tokens, personal conversation content or browser
artifacts. Generated sample keys are test-only. The local console has no saved
password store. A production deployment needs its own HTTPS, edge rate limiter,
backups and provider approvals.

## Test environment

Set `REQUEST_LOG_SAMPLE_RATE=1` and `LOGIN_RATE_LIMIT_PER_MINUTE=100` for the
end-to-end suite: it verifies a specific successful request record and performs
several sign-in workflows from one runner. `bun run test:e2e` starts the console
dev server automatically. Set `WAPO_E2E_ENV_FILE` to use an isolated environment
file instead of `.env`. Browser tests mock the Meta SDK and clean up the users and
tenants they create, including on failures.

Playwright uses Chrome on macOS by default when available. On Linux/CI install
Chromium with `bunx playwright install --with-deps chromium`; set `CHROME_PATH` to
use another executable. Browser artifacts go in the ignored `artifacts/` and
`test-results/` directories.

`make test-go` skips database integration tests without `TEST_DATABASE_URL`. A
fresh test database is recommended for integration checks. Compose exposes
PostgreSQL only on 127.0.0.1:54329 and keeps it in a named volume; `make down` stops
services without deleting data.

The k6 workload mixes 80% lightweight authenticated reads with 20% message-history
queries. Point it at a disposable project; rate and duration are configurable:

```bash
BASE_URL=http://localhost:8080 API_KEY='<project-key>' \
  RATE=1000 DURATION=30s k6 run tests/load/public-api.js
```

## Migrations

Migrations live under `apps/server/migrations`. Add a new numbered SQL file for
schema changes. Migrations are transactional, checksum-checked and applied once;
never edit an applied migration. Test against PostgreSQL rather
than an in-memory substitute for database-specific behavior.
