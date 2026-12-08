# Shared helpers for deploy scripts. POSIX sh; source it, do not execute it.
# Generator names match deploy/env.schema.json.

# gen_secret <generator> prints one random value.
gen_secret() {
  case "$1" in
    random-hex-64) openssl rand -hex 32 ;;
    random-alnum-48) _alnum 48 ;;
    random-alnum-32) _alnum 32 ;;
    random-alnum-24) _alnum 24 ;;
    *)
      echo "unknown generator: $1" >&2
      return 1
      ;;
  esac
}

_alnum() {
  # base64 of 4n random bytes leaves far more than n alphanumeric characters.
  openssl rand -base64 "$(($1 * 4))" | LC_ALL=C tr -dc 'A-Za-z0-9' | cut -c1-"$1"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "error: '$1' is required but was not found in PATH" >&2
    exit 1
  }
}

# wait_ready <url> [attempts]: polls until the URL answers 2xx.
wait_ready() {
  _url=$1
  _tries=${2:-60}
  _i=0
  while [ "$_i" -lt "$_tries" ]; do
    if curl -fsS --max-time 5 "$_url" >/dev/null 2>&1; then
      echo "ready: $_url"
      return 0
    fi
    _i=$((_i + 1))
    sleep 5
  done
  echo "error: $_url did not become ready" >&2
  return 1
}
