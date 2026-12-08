# Wapo development

Read README.md, CONTRIBUTING.md and relevant docs before modifying a domain.
Keep changes in this repository; external applications are compatibility references
unless the user explicitly requests modifying them. Do not read or copy other projects' secrets.

The repo is a bun + Turborepo monorepo: `apps/server` (Go API), `apps/console`
(TanStack Start), `apps/web` (Astro landing) and shared `packages/` (`@wapo/ui`,
`@wapo/tsconfig`, SDK, OpenAPI). Use bun, never npm/pnpm/yarn, for repo scripts.

Use Go for the backend and PostgreSQL as the source of truth. Keep frontend
screens/components, API endpoint concerns and connector code in focused files.
Update OpenAPI and compatibility documentation alongside API changes.

Run meaningful unit, PostgreSQL integration and UI checks for changes. Automated
tests must use fake external providers, never send real messages. Run `bun run check`
(Biome/Ultracite + oxlint), TypeScript, builds and Go vet before delivery. Preserve tenant isolation,
credential encryption, idempotency and durable event/outbox transactions.

The visual reference is Mailcheap's light monochrome dashboard. Implement the
style with original code; do not import its application source or branding.

To deploy, upgrade or roll back Wapo, follow `skills/deploy-wapo/SKILL.md`; it drives the
recipes in `deploy/` and never creates paid resources without explicit confirmation.
