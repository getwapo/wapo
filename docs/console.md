# Console

The console (`apps/console`) is the optional management UI for Wapo. It is a
TanStack Start app rendered on the client (SSR off) and served by a small Nitro
Node server. The API works without it.

## Runtime configuration

The console server reads `WAPO_API_URL` at runtime (default `http://localhost:8080`)
and serves it to the browser as `/runtime-config.js`. Restart the server after
changing the value; no rebuild is needed. It also serves `GET /healthz`. Routes are
path-based; legacy `/#/…` links redirect to their path equivalents.

## Sign-in and sessions

The login asks only for email and password. Set the initial administrator with
`ADMIN_EMAIL` and `ADMIN_PASSWORD` in the server environment; the first
administrator is created once at startup, and later password changes happen in the
Users screen. Other administrators are created from inside the console.

Sessions survive refresh in the same browser tab until their 12-hour expiry or
logout. The tab stores the session token and selected tenant in `sessionStorage`,
or `localStorage` when “Keep me signed in” is checked; passwords and technical API keys
are never persisted. The server expires sessions after 12 hours and revokes them on
logout or password reset.

Login and signup initially follow the system theme and the first supported browser
language. Compact menus let visitors override either; Configuration → Preferences
exposes these controls after sign-in. New accounts retain their selected language.
Password fields include show/hide controls and local strength feedback for new
passwords, with validation matching the backend's 12–72 UTF-8 byte limit. Account
security lives in the Edit profile modal's Security tab.

## Users, roles and projects

Console users have admin, member, viewer or billing roles with access to all
projects or an explicit selection. An admin with all-project access manages
platform users and projects. Members manage operational resources but cannot create
API keys or edit project identity. Viewers can read without mutating resources or
managing keys. Billing users can read the project identity and overview;
billing/invoice management is not implemented. The API enforces these permissions on
every request. Existing sessions use current assignments.

Project teams use a searchable member table with invitation and role-editing
dialogs. Administrators can permanently delete users (revoking their sessions) and
tenants (removing local tenant resources, keys, events and deliveries in one
transaction). The final active administrator is protected. Deleted tenants are not
recreated by environment bootstrap; external provider numbers and accounts are
retained.

Project identity is configured under Configuration → Project. The console uses
“project” for the tenant isolation boundary; existing `/admin/v1/tenants` routes
remain unchanged. Name, PNG/JPEG logo, accent color and hosted-link theme are saved
in PostgreSQL through `/v1/project`. Existing setup links use current saved branding.

Each console user can edit their name and email, choose Spanish, Portuguese or
English, and regenerate their avatar from the account menu. These profile
preferences are stored in PostgreSQL and follow the user across browsers.

## WhatsApp setup

WhatsApp setup links offer both connection types by default, allowing the customer
to choose Coexistence or a dedicated connection on the hosted page. The console can
restrict a link to either type. Instance readiness is exposed by `/v1/me` without
disclosing configuration secrets.

Hosted setup links use two steps: connection type and Meta authorization. They show
only the modes allowed by the link, use the project logo, colors and theme, and
explain the requirements for Business App Coexistence and dedicated numbers. They
do not offer phone-number provisioning.

Configuration → WhatsApp shows credential presence, where to obtain each value, a
copyable server `.env` example, restart instructions and the global app callback at
`/hooks/meta`. Wapo resolves projects internally by WABA/phone ownership.
`/admin/v1/settings/whatsapp` returns presence booleans and the callback URL, never
secrets. The same Meta setup guide is published at `/docs#meta-setup`, with
environment sources, callback setup and a verification command.

## Monitoring

Customer details include scoped message metrics and daily charts for 7, 30 or 90
days. Connection diagnostics show provider access, token scopes, app subscription,
webhook verification and messaging-health signals. See
[connection health](connection-health.md).

Template status, category, scheduled category and quality changes produce signed
webhook events with previous/current snapshots. The worker reconciles pending
accounts and periodically checks approved templates. See
[template lifecycle](template-lifecycle.md).

Observability combines authenticated API request metadata, stored events and the
latest webhook delivery state. `/v1/logs` supports source, time window, search,
error and cursor filters. `/v1/logs/{id}` returns project-scoped detail with
secret-like payload fields redacted. API logs start at deployment; historical API
traffic, full request bodies and anonymous authentication failures are not
reconstructed. API errors are retained while successful requests are sampled at 1%
by default (`REQUEST_LOG_SAMPLE_RATE`). The time filter and API log retention both
cover up to 30 days.

Administrative operations have a separate durable audit trail containing actor,
normalized route, request ID, status and duration without request bodies or
secrets. The worker applies automatic retention: 30 days for API logs and completed
work, 90 days for audit records, unresolved journals, failed deliveries and orphaned
events. Expired sessions and stale onboarding claims are cleaned automatically.

## Interface

The console uses shadcn/ui (New York / neutral), Radix primitives and Tailwind CSS
v4. Shared primitives live in the `@wapo/ui` package (`packages/ui/src/components`)
and are imported as `@wapo/ui/<component>` (`cn` from `@wapo/ui/lib/utils`). Add one
with `bunx shadcn@latest add <component>` from `packages/ui`; if the CLI emits
`import { cn } from "cn"`, point it at `@wapo/ui/lib/utils`. Activity charts use
Recharts through the shadcn Chart component and load separately from the console.
Select fields use the shared shadcn-style Base UI Select, with keyboard navigation,
scrollable options, selected indicators and reduced-motion transitions.

The visual reference is [Mailcheap](https://github.com/marclou/mailcheap): white
surfaces, a light sidebar, Geist type, quiet borders and restrained tables. Wapo's
implementation is original; no Mailcheap application source is included.

Sidebar navigation groups the main screens, Integrations, Multitenant and Project in
one place. Sections collapse independently; `Cmd+K` / `Ctrl+K` opens screen search.
On mobile, navigation opens in a Sheet. The account menu in the top bar includes a
light/dark theme switch; the browser retains the theme preference independently of
the login session. Resource tables share compact headers, integrated search and
confirmation dialogs for destructive actions.

The console uses Motion for page entry, table rows, cards, login and the active
navigation indicator. Shared CSS handles button feedback and Radix collapsibles.
`MotionProvider` respects system reduced-motion preferences; keep animation timing
in these shared components rather than adding page-specific effects.

## API documentation site

The API serves documentation at `/docs`: server-rendered guides, a searchable
sidebar and a locally bundled interactive reference split into Messaging,
Administration and Compatibility APIs. OpenAPI is the source of truth; descriptions,
examples and security details must match server behavior. `bun install` copies the
pinned Scalar browser bundle into the ignored `packages/docs/vendor/`; Docker builds
include it automatically. No CDN, analytics or request proxy is required.

The documentation has its own light/dark toggle, defaults to the system theme and
stores the override in `wapo-docs-theme`. The setting applies to guides, search and
the Scalar reference without losing the selected API configuration. The console and
documentation use the same Wapo favicon.
