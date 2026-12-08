# Submitting the Wapo template to Unbroker Cloud

The template lives in `deploy/unbroker/wapo/` (`template.yaml`, `README.md`,
`logo.svg`). It is not published yet. Submit it only after the images exist.

## Prerequisites

1. A `wapo-v<version>` release has run `.github/workflows/publish-images.yml`,
   so `ghcr.io/getwapo/wapo-server:<version>` and `ghcr.io/getwapo/wapo-console:<version>`
   exist for linux/amd64 and linux/arm64.
2. Both GHCR packages are **public** (GitHub → getwapo → Packages → each package →
   Package settings → Change visibility). Unbroker pulls without credentials.
3. Replace `0.1.0` in both `image:` lines of `template.yaml` with that version.
   Unbroker rejects `:latest`.

## Validate and run locally

```bash
git clone https://github.com/unbroker-app/unbroker-cloud-templates /tmp/ub
cp -R deploy/unbroker/wapo /tmp/ub/templates/wapo
cd /tmp/ub
npm install
npm run validate
npm run try -- wapo --set ADMIN_EMAIL=admin@example.com --set ADMIN_PASSWORD="$(openssl rand -base64 24)"
# Open the console URL it prints, sign in, create a project, restart, sign in again.
npm run try -- wapo --down
```

`try` applies the platform's constraints (uid 10001, read-only image, `HOME=/tmp`,
memory/CPU limits, 180 s health window). Optionally add `scripts/e2e/wapo.mjs`
(see `scripts/e2e/miniflux.mjs`) that signs in through `POST /auth/v1/login` and
checks `/v1/me` with the bootstrap key, so their CI covers more than the healthcheck.

## Open the pull request

```bash
cd /tmp/ub
git checkout -b add-wapo
git add templates/wapo
git commit -m "Add Wapo template"
gh repo fork --remote
git push -u origin add-wapo
gh pr create --repo unbroker-app/unbroker-cloud-templates \
  --title "Add Wapo template" \
  --body "Wapo: open-source WhatsApp messaging API (Go + PostgreSQL) with a console. Validated with npm run validate and npm run try."
```

Leave `official` unset (community template). After merge, the template appears
in the **Deploy a Template** gallery within minutes.

## Keeping it current

On every Wapo release, bump both image tags in the upstream template (one-line
PR). Keep `deploy/unbroker/wapo/` in this repository identical to the upstream
copy; `node scripts/check-deploy-env.mjs` checks its variables against
`deploy/env.schema.json`.
