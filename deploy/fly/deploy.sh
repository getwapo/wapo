#!/bin/sh
# Deploy Wapo to Fly.io: server app (API + worker process groups), Managed
# Postgres or an external DATABASE_URL, and an optional console app.
#
# Idempotent: existing apps, clusters and secrets are kept. ENCRYPTION_KEY and
# the admin credentials are generated only when the app does not have them yet.
#
#   deploy/fly/deploy.sh --app my-wapo --org my-org --admin-email me@example.com --dry-run
#   deploy/fly/deploy.sh --app my-wapo --org my-org --admin-email me@example.com
#
# Run `deploy/fly/deploy.sh --help` for every option.
set -eu

ROOT=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
# shellcheck source=../lib/secrets.sh
. "$ROOT/deploy/lib/secrets.sh"

APP=${FLY_APP:-}
ORG=${FLY_ORG:-}
REGION=${FLY_REGION:-iad}
VERSION=${WAPO_VERSION:-latest}
ADMIN_EMAIL_ARG=${ADMIN_EMAIL:-}
EXTERNAL_DATABASE_URL=${DATABASE_URL:-}
MPG_PLAN=${FLY_MPG_PLAN:-basic}
MPG_CLUSTER=${FLY_MPG_CLUSTER:-}
PUBLIC_URL_ARG=
WEB_ORIGIN_ARG=
CONSOLE=1
FROM_SOURCE=0
DRY_RUN=0

usage() {
  cat <<'EOF'
Usage: deploy/fly/deploy.sh --app NAME [options]

  --app NAME            Server app name (FLY_APP). The console is NAME-console.
  --org ORG             Fly organization (FLY_ORG). Required for new apps/clusters.
  --region CODE         Primary region (default iad, FLY_REGION).
  --admin-email EMAIL   First administrator (ADMIN_EMAIL). Required on first deploy.
  --version TAG         Image tag of ghcr.io/getwapo/wapo-{server,console} (default latest).
  --database-url URL    Use an external PostgreSQL (Neon, Supabase, RDS...) instead
                        of Fly Managed Postgres. Sets DB_TLS_MODE=require.
  --mpg-plan PLAN       Managed Postgres plan when creating one (default basic).
  --mpg-cluster ID      Attach this existing Managed Postgres cluster.
  --public-url URL      Override PUBLIC_URL (e.g. a custom domain). Default https://NAME.fly.dev
  --web-origin URL      Override WEB_ORIGIN. Default https://NAME-console.fly.dev
  --no-console          Deploy only the API and worker.
  --from-source         Build images from this checkout instead of pulling GHCR.
  --dry-run             Print the commands without running anything.
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --app) APP=$2; shift 2 ;;
    --org) ORG=$2; shift 2 ;;
    --region) REGION=$2; shift 2 ;;
    --admin-email) ADMIN_EMAIL_ARG=$2; shift 2 ;;
    --version) VERSION=$2; shift 2 ;;
    --database-url) EXTERNAL_DATABASE_URL=$2; shift 2 ;;
    --mpg-plan) MPG_PLAN=$2; shift 2 ;;
    --mpg-cluster) MPG_CLUSTER=$2; shift 2 ;;
    --public-url) PUBLIC_URL_ARG=$2; shift 2 ;;
    --web-origin) WEB_ORIGIN_ARG=$2; shift 2 ;;
    --no-console) CONSOLE=0; shift ;;
    --from-source) FROM_SOURCE=1; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h | --help) usage; exit 0 ;;
    *) echo "unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

[ -n "$APP" ] || { echo "error: --app is required" >&2; usage >&2; exit 2; }

CONSOLE_APP="$APP-console"
DB_NAME="$APP-db"
API_URL=${PUBLIC_URL_ARG:-https://$APP.fly.dev}
CONSOLE_URL=${WEB_ORIGIN_ARG:-https://$CONSOLE_APP.fly.dev}
SERVER_IMAGE="ghcr.io/getwapo/wapo-server:$VERSION"
CONSOLE_IMAGE="ghcr.io/getwapo/wapo-console:$VERSION"
ORG_FLAG=
[ -z "$ORG" ] || ORG_FLAG="--org $ORG"

# run prints the command and executes it unless --dry-run.
run() {
  echo "+ $*"
  [ "$DRY_RUN" -eq 1 ] || "$@"
}

# json_get <expression> reads JSON on stdin; expression is jq syntax.
json_get() {
  if command -v jq >/dev/null 2>&1; then
    jq -r "$1"
  else
    require_cmd node
    node -e '
      let s = ""; process.stdin.on("data", (d) => (s += d)).on("end", () => {
        const data = JSON.parse(s || "null"), expr = process.argv[1];
        const m = expr.match(/^\.\[\] \| select\(\.name == "(.*)"\) \| \.id$/);
        if (m) { for (const c of data || []) if (c.name === m[1]) console.log(c.id); return; }
        if (expr === ".id") { console.log(data.id); return; }
        if (expr === ".[].name") { for (const x of data || []) console.log(x.name ?? x.Name); return; }
        process.exit(3);
      });' "$1"
  fi
}

app_exists() {
  [ "$DRY_RUN" -eq 0 ] && fly status --app "$1" >/dev/null 2>&1
}

ensure_app() {
  if app_exists "$1"; then
    echo "app $1 exists"
  else
    [ -n "$ORG" ] || [ "$DRY_RUN" -eq 1 ] || { echo "error: --org is required to create $1" >&2; exit 2; }
    # shellcheck disable=SC2086
    run fly apps create "$1" $ORG_FLAG --yes
  fi
}

# Staged secrets are collected here and sent through stdin, never argv.
STAGED=
STAGED_NAMES=
EXISTING_SECRETS=

has_secret() {
  printf '%s\n' "$EXISTING_SECRETS" | grep -qx "$1"
}

# put <service> <NAME> <value>: stage a server secret or a console env var.
put() {
  case "$1" in
    server)
      STAGED="$STAGED$2=$3
"
      STAGED_NAMES="$STAGED_NAMES $2"
      ;;
    console) CONSOLE_ENV="${CONSOLE_ENV:-} --env $2=$3" ;;
  esac
}

# put_missing <NAME> <value>: stage only when the app does not have it yet.
put_missing() {
  if has_secret "$1"; then
    echo "secret $1 already set; keeping it"
  else
    put server "$1" "$2"
  fi
}

GENERATED=

generate_missing() {
  if has_secret "$1"; then
    echo "secret $1 already set; keeping it"
  else
    _value=$(gen_secret "$2")
    put server "$1" "$_value"
    GENERATED="$GENERATED$1=$_value
"
  fi
}

# --- preflight --------------------------------------------------------------
if [ "$DRY_RUN" -eq 1 ]; then
  echo "# dry run: nothing is created; existing apps, clusters and secrets are assumed absent"
  command -v fly >/dev/null 2>&1 || echo "# warning: fly CLI not found (https://fly.io/docs/flyctl/install/)"
else
  require_cmd fly
  require_cmd openssl
  require_cmd curl
  fly auth whoami >/dev/null 2>&1 || { echo "error: run 'fly auth login' first" >&2; exit 1; }
fi
require_cmd openssl

cd "$ROOT"

# --- server app -------------------------------------------------------------
ensure_app "$APP"

if [ "$DRY_RUN" -eq 0 ]; then
  EXISTING_SECRETS=$(fly secrets list --app "$APP" --json | json_get '.[].name' || true)
fi

# --- database ---------------------------------------------------------------
if [ -n "$EXTERNAL_DATABASE_URL" ]; then
  echo "using external PostgreSQL"
  put_missing DATABASE_URL "$EXTERNAL_DATABASE_URL"
  put_missing DB_TLS_MODE require
elif has_secret DATABASE_URL; then
  echo "secret DATABASE_URL already set; keeping it"
else
  if [ -z "$MPG_CLUSTER" ] && [ "$DRY_RUN" -eq 0 ]; then
    [ -n "$ORG" ] || { echo "error: --org is required to find or create Managed Postgres" >&2; exit 2; }
    MPG_CLUSTER=$(fly mpg list --org "$ORG" --json | json_get ".[] | select(.name == \"$DB_NAME\") | .id" || true)
  fi
  if [ -z "$MPG_CLUSTER" ]; then
    echo "+ fly mpg create --name $DB_NAME --org ${ORG:-<org>} --region $REGION --plan $MPG_PLAN --pg-major-version 17 --json"
    if [ "$DRY_RUN" -eq 0 ]; then
      MPG_CLUSTER=$(fly mpg create --name "$DB_NAME" --org "$ORG" --region "$REGION" --plan "$MPG_PLAN" --pg-major-version 17 --json | json_get '.id')
    else
      MPG_CLUSTER="<cluster-id>"
    fi
  fi
  # Sets DATABASE_URL (pooled connection string) on the app.
  run fly mpg attach "$MPG_CLUSTER" --app "$APP"
  # The cluster is reached over Fly's WireGuard-encrypted private network.
  put_missing DB_TLS_MODE off
fi

# --- secrets ----------------------------------------------------------------
generate_missing ENCRYPTION_KEY random-hex-64
generate_missing ADMIN_PASSWORD random-alnum-24
generate_missing BOOTSTRAP_API_KEY random-alnum-48
if ! has_secret ADMIN_EMAIL; then
  [ -n "$ADMIN_EMAIL_ARG" ] || [ "$DRY_RUN" -eq 1 ] || { echo "error: --admin-email is required on the first deploy" >&2; exit 2; }
  put server ADMIN_EMAIL "${ADMIN_EMAIL_ARG:-admin@example.com}"
fi
if [ -n "$PUBLIC_URL_ARG" ]; then put server PUBLIC_URL "$API_URL"; else put_missing PUBLIC_URL "$API_URL"; fi
if [ "$CONSOLE" -eq 1 ] || [ -n "$WEB_ORIGIN_ARG" ]; then
  if [ -n "$WEB_ORIGIN_ARG" ]; then put server WEB_ORIGIN "$CONSOLE_URL"; else put_missing WEB_ORIGIN "$CONSOLE_URL"; fi
fi

if [ -n "$STAGED_NAMES" ]; then
  echo "+ fly secrets import --stage --app $APP   # stdin:$STAGED_NAMES"
  [ "$DRY_RUN" -eq 1 ] || printf '%s' "$STAGED" | fly secrets import --stage --app "$APP"
fi

# --- deploy server ----------------------------------------------------------
if [ "$FROM_SOURCE" -eq 1 ]; then
  run fly deploy . --config deploy/fly/fly.toml --app "$APP" --dockerfile apps/server/Dockerfile --remote-only --ha=false --yes
else
  run fly deploy --config deploy/fly/fly.toml --app "$APP" --image "$SERVER_IMAGE" --ha=false --yes
fi

# --- console ----------------------------------------------------------------
if [ "$CONSOLE" -eq 1 ]; then
  ensure_app "$CONSOLE_APP"
  put console WAPO_API_URL "$API_URL"
  # shellcheck disable=SC2086
  if [ "$FROM_SOURCE" -eq 1 ]; then
    run fly deploy . --config deploy/fly/fly.console.toml --app "$CONSOLE_APP" --dockerfile apps/console/Dockerfile --remote-only --ha=false --yes $CONSOLE_ENV
  else
    run fly deploy --config deploy/fly/fly.console.toml --app "$CONSOLE_APP" --image "$CONSOLE_IMAGE" --ha=false --yes $CONSOLE_ENV
  fi
fi

# --- verify -----------------------------------------------------------------
echo "+ wait for $API_URL/readyz"
[ "$DRY_RUN" -eq 1 ] || wait_ready "https://$APP.fly.dev/readyz" 60
if [ "$CONSOLE" -eq 1 ]; then
  echo "+ wait for https://$CONSOLE_APP.fly.dev/healthz"
  [ "$DRY_RUN" -eq 1 ] || wait_ready "https://$CONSOLE_APP.fly.dev/healthz" 30
fi

echo
echo "API:     $API_URL   (Meta callback: $API_URL/hooks/meta)"
[ "$CONSOLE" -eq 0 ] || echo "Console: $CONSOLE_URL"
if [ -n "$GENERATED" ]; then
  echo
  if [ "$DRY_RUN" -eq 1 ]; then
    echo "Generated secrets would be printed here once (values hidden in dry run):"
    printf '%s' "$GENERATED" | sed 's/=.*/=<generated>/'
  else
    echo "Generated secrets. Store them in your password manager NOW; Fly cannot show them again."
    echo "Losing ENCRYPTION_KEY makes stored Meta credentials unreadable."
    printf '%s' "$GENERATED"
  fi
fi
