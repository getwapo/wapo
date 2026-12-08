#!/bin/sh
# Prepare deploy/compose/.env and start Wapo with Docker Compose.
# Existing values in .env are never overwritten, so re-running is safe and keeps
# ENCRYPTION_KEY stable.
#
#   ./install.sh --api-domain api.example.com --console-domain console.example.com \
#     --admin-email me@example.com [--version 0.1.0] [--no-start] [--dry-run]
set -eu

DIR=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)
# shellcheck source=../lib/secrets.sh
. "$DIR/../lib/secrets.sh"

ENV_FILE="$DIR/.env"
COMPOSE="docker compose -f $DIR/compose.prod.yaml --env-file $ENV_FILE"
API_DOMAIN_ARG=
CONSOLE_DOMAIN_ARG=
ADMIN_EMAIL_ARG=
VERSION_ARG=
START=1
DRY_RUN=0

usage() {
  sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --api-domain) API_DOMAIN_ARG=$2; shift 2 ;;
    --console-domain) CONSOLE_DOMAIN_ARG=$2; shift 2 ;;
    --admin-email) ADMIN_EMAIL_ARG=$2; shift 2 ;;
    --version) VERSION_ARG=$2; shift 2 ;;
    --no-start) START=0; shift ;;
    --dry-run) DRY_RUN=1; shift ;;
    -h | --help) usage; exit 0 ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
done

require_cmd openssl

# current <KEY>: value in .env, empty when unset.
current() {
  [ -f "$ENV_FILE" ] || return 0
  sed -n "s/^$1=//p" "$ENV_FILE" | tail -n 1
}

# set_if_empty <KEY> <value>: write only when .env has no value for KEY.
set_if_empty() {
  if [ -n "$(current "$1")" ]; then
    echo "keep $1"
    return 0
  fi
  [ -n "$2" ] || return 0
  if [ "$DRY_RUN" -eq 1 ]; then
    echo "would set $1"
    return 0
  fi
  _tmp="$ENV_FILE.tmp.$$"
  if grep -q "^$1=" "$ENV_FILE"; then
    awk -v k="$1" -v v="$2" 'BEGIN { FS = OFS = "=" } $1 == k && !done { print k "=" v; done = 1; next } { print }' "$ENV_FILE" >"$_tmp"
  else
    cp "$ENV_FILE" "$_tmp"
    printf '%s=%s\n' "$1" "$2" >>"$_tmp"
  fi
  mv "$_tmp" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  echo "set $1"
}

ask() {
  # ask <KEY> <prompt> <arg>: use the argument, the existing value or a prompt.
  if [ -n "$3" ]; then
    set_if_empty "$1" "$3"
  elif [ -z "$(current "$1")" ]; then
    if [ -t 0 ] && [ "$DRY_RUN" -eq 0 ]; then
      printf '%s: ' "$2"
      read -r _answer
      set_if_empty "$1" "$_answer"
    else
      echo "would ask for $1 ($2)"
    fi
  fi
}

if [ ! -f "$ENV_FILE" ]; then
  if [ "$DRY_RUN" -eq 1 ]; then
    echo "would create $ENV_FILE from .env.example (mode 600)"
  else
    (umask 077 && cp "$DIR/.env.example" "$ENV_FILE")
    echo "created $ENV_FILE"
  fi
fi

ask API_DOMAIN "API hostname (e.g. api.example.com)" "$API_DOMAIN_ARG"
ask CONSOLE_DOMAIN "Console hostname (e.g. console.example.com)" "$CONSOLE_DOMAIN_ARG"
ask ADMIN_EMAIL "First administrator email" "$ADMIN_EMAIL_ARG"
[ -z "$VERSION_ARG" ] || {
  # The version is the one value an explicit flag may replace.
  if [ "$DRY_RUN" -eq 1 ]; then echo "would set WAPO_VERSION=$VERSION_ARG"; else
    awk -v v="$VERSION_ARG" '/^WAPO_VERSION=/ { print "WAPO_VERSION=" v; next } { print }' "$ENV_FILE" >"$ENV_FILE.tmp.$$" && mv "$ENV_FILE.tmp.$$" "$ENV_FILE" && chmod 600 "$ENV_FILE"
  fi
}

NEW_PASSWORD=
if [ -z "$(current ADMIN_PASSWORD)" ]; then NEW_PASSWORD=$(gen_secret random-alnum-24); fi
set_if_empty ADMIN_PASSWORD "$NEW_PASSWORD"
set_if_empty POSTGRES_PASSWORD "$(gen_secret random-alnum-32)"
set_if_empty ENCRYPTION_KEY "$(gen_secret random-hex-64)"
set_if_empty BOOTSTRAP_API_KEY "$(gen_secret random-alnum-48)"

if [ "$DRY_RUN" -eq 1 ]; then
  echo "+ $COMPOSE pull"
  [ "$START" -eq 0 ] || echo "+ $COMPOSE up -d"
  echo "+ wait for https://<API_DOMAIN>/readyz"
  exit 0
fi

for key in API_DOMAIN CONSOLE_DOMAIN ADMIN_EMAIL; do
  [ -n "$(current "$key")" ] || { echo "error: $key is empty in $ENV_FILE" >&2; exit 2; }
done

[ "$START" -eq 1 ] || { echo "Configuration ready in $ENV_FILE. Start with: $COMPOSE up -d"; exit 0; }

require_cmd docker
require_cmd curl
$COMPOSE pull
$COMPOSE up -d
wait_ready "https://$(current API_DOMAIN)/readyz" 60

echo
echo "API:     https://$(current API_DOMAIN)   (Meta callback: https://$(current API_DOMAIN)/hooks/meta)"
echo "Console: https://$(current CONSOLE_DOMAIN)"
[ -z "$NEW_PASSWORD" ] || echo "Admin:   $(current ADMIN_EMAIL) / password in $ENV_FILE (ADMIN_PASSWORD)"
echo "Back up $ENV_FILE (ENCRYPTION_KEY) somewhere other than this host."
